import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EventEmitter } from "node:events";
import { createPublicCache } from "../src/lib/supabase/public-cache.ts";
import { createSnapshotStore,contentNamespace } from "../src/lib/supabase/public-snapshot-store.ts";
import { CONTENT_POLICY } from "../src/lib/supabase/public-content-policy.ts";
import { contentHealth } from "../scripts/content-health.mjs";
const turn=()=>new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
test("C1 concurrent invalidations cannot acknowledge a discarded durable marker",async()=>{
 const directory=await mkdtemp(join(tmpdir(),"approval-c1-"));
 try{
  const disk=createSnapshotStore(directory,"test");let queue=Promise.resolve(),gates=[];
  const definition={key:"plans",domain:"plans",policy:CONTENT_POLICY.commercial,valid:Array.isArray,load:async()=>({data:[{price:100}]})};
  const seed=createPublicCache({report(){}});seed.register(definition);await seed.initialize(disk,"test");await seed.synchronize("plans");
  const store={...disk,write(envelope,current){const gate=deferred();gates.push(gate);const next=queue.then(async()=>{await gate.promise;return disk.write(envelope,current);});queue=next;return next;}};
  const cache=createPublicCache({report(){}});cache.register(definition);await cache.initialize(store,"test");
  const first=cache.beginMutation("plans"),second=cache.beginMutation("plans");await turn();
  gates[0].resolve();await first;
  const restart=createPublicCache({report(){}});restart.register(definition);await restart.initialize(createSnapshotStore(directory,"test"),"test");
  assert.equal(restart.read("plans",[]).unavailable,true,"must not restore price 100 after first dispatch");
  gates[1].resolve();await second;
 }finally{await rm(directory,{recursive:true,force:true});}
});
test("A1 rejects incomplete legacy health with ready=false",async()=>{
 const directory=await mkdtemp(join(tmpdir(),"approval-a1-"));
 try{const env={PUBLIC_CONTENT_DIR:directory,PUBLIC_CONTENT_ENV:"test",NEXT_PUBLIC_SUPABASE_URL:"http://fixture.invalid",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"fake"};const namespace=contentNamespace("test",env.NEXT_PUBLIC_SUPABASE_URL,"fake"),store=createSnapshotStore(directory,namespace),now=Date.now();
 await store.write({schema:1,namespace,domain:"plans",revision:"r",entries:{plans:{confirmedAt:now,data:[{price:100}]}}});
 await store.health({schema:1,namespace,checkedAt:now,persistenceHealthy:true,ready:false,revisions:{plans:"r"},resources:[{key:"plans",domain:"plans",critical:true,available:true,complete:true,count:1,maxAgeMs:86400000,confirmedAt:now}]});
 assert.equal((await contentHealth(env,true)).ready,false);
 }finally{await rm(directory,{recursive:true,force:true});}
});
test("A2 child exit during poll cannot be approved by an old ready file",async()=>{
 const source=await readFile("scripts/content-warmup.mjs","utf8");
 if(source.includes("export async function runContentWarmup")){
  const {runContentWarmup}=await import("../scripts/content-warmup.mjs");
  const child=new EventEmitter();Object.assign(child,{pid:123,exitCode:null,signalCode:null,kill(){throw Error("dead child");}});
  const result=await runContentWarmup({spawnImpl:()=>child,checkHealth:async()=>({ready:true}),sleep:async()=>{child.exitCode=1;child.emit("exit",1,null);},env:{},timeout:1000,report(){}});
  assert.equal(result.ready,false);return;
 }
 const child=new EventEmitter();Object.assign(child,{exitCode:null,signalCode:null});const processMock={env:{},execPath:process.execPath,exitCode:undefined};
 const body=source.replace(/^import .*;\r?\n/gm,"");
 await new (Object.getPrototypeOf(async function(){}).constructor)("spawn","contentHealth","once","process","console","setTimeout",body)(()=>child,async()=>({ready:true}),()=>Promise.resolve(),processMock,{log(){}},fn=>{child.exitCode=1;fn();});
 assert.equal(processMock.exitCode,1);
});

import { fork } from "node:child_process";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { approvalFixture } from "./helpers/public-approval-fixture.mjs";
import { PUBLIC_RESOURCE_KEYS } from "../src/lib/supabase/public-content-contract.mjs";
import { runContentWarmup } from "../scripts/content-warmup.mjs";
const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
async function seedPrice(directory) {
 const disk=createSnapshotStore(directory,"test");
 await disk.write({schema:1,namespace:"test",domain:"plans",revision:"initial",entries:{plans:{confirmedAt:Date.now(),data:[{price:100}]}}});
}
async function restoredPrice(directory) {
 const cache=createPublicCache({report(){}});
 cache.register({key:"plans",domain:"plans",policy:CONTENT_POLICY.commercial,valid:Array.isArray,load:async()=>({data:[]})});
 await cache.initialize(createSnapshotStore(directory,"test"),"test");
 return cache.read("plans",[]);
}
async function crashCase(mode,run){
 const directory=await mkdtemp(join(tmpdir(),"approval-crash-"));let child;
 try{
  await seedPrice(directory);
  const {writeFile}=await import("node:fs/promises");await writeFile(join(directory,"remote.json"),JSON.stringify({price:100}));
  child=fork(new URL("./helpers/public-snapshot-crash-worker.mjs",import.meta.url),[directory,mode],{execArgv:["--experimental-strip-types"],stdio:["ignore","ignore","pipe","ipc"]});
  let errors="";child.stderr.on("data",d=>errors+=d);const messages=[];child.on("message",m=>messages.push(m));
  const wait=async predicate=>{const until=Date.now()+5000;while(Date.now()<until){const result=messages.find(predicate);if(result)return result;if(child.exitCode!==null)throw Error(errors);await new Promise(r=>setTimeout(r,5));}throw Error("Missing child milestone: "+JSON.stringify(messages));};
  const kill=async()=>{if(child.exitCode===null&&child.signalCode===null){const ended=once(child,"exit");child.kill("SIGKILL");await ended;}};
  await run({directory,wait,release:id=>child.send({release:id}),kill});
 }finally{if(child?.exitCode===null&&child?.signalCode===null){const ended=once(child,"exit");child.kill("SIGKILL");await ended;}await rm(directory,{recursive:true,force:true});}
}
test("C1 real crash: concurrent confirmed price 300 cannot resurrect disk price 100",{timeout:15000},async()=>{
 await crashCase("concurrent",async({directory,wait,release,kill})=>{
  await wait(m=>m.queued===1);release(0);await wait(m=>m.confirmed===200);await wait(m=>m.queued===2);
  release(1);await wait(m=>m.confirmed===300);await wait(m=>m.queued===3);
  release(2);await wait(m=>m.completed===200);await kill();
  assert.equal(JSON.parse(await readFile(join(directory,"remote.json"),"utf8")).price,300);
  const restored=await restoredPrice(directory);assert.equal(restored.unavailable,true);assert.notEqual(restored.data[0]?.price,100);
 });
});
for(const mode of ["before-fence","before-remote","after-remote","uncertain","disk-fail"])
test("C1 process termination and recovery: "+mode,{timeout:15000},async()=>{
 await crashCase(mode,async({directory,wait,release,kill})=>{
  await wait(m=>m.queued===0);
  if(mode!=="before-fence")release(0);
  if(mode==="disk-fail")await wait(m=>m.failed===200);
  else if(mode==="before-remote")await wait(m=>m.beforeRemote===true);
  else if(mode==="after-remote"||mode==="uncertain"){await wait(m=>m.confirmed===200);await wait(m=>m.queued===1);if(mode==="uncertain"){release(1);const failed=await wait(m=>m.failed===200);assert.equal(failed.code,"APP_WRITE_UNCERTAIN");}}
  await kill();
  const restored=await restoredPrice(directory),remote=JSON.parse(await readFile(join(directory,"remote.json"),"utf8"));
  if(mode==="before-fence"||mode==="disk-fail"){assert.equal(remote.price,100);assert.equal(restored.data[0].price,100);}
  else {assert.equal(restored.unavailable,true);assert.notEqual(restored.data[0]?.price,100);}
 });
});
test("C1 a store returning false cannot authorize remote dispatch",async()=>{
 const cache=createPublicCache({report(){}});await cache.initialize({read:async()=>({state:"missing"}),write:async()=>false,health:async()=>{}},"test");
 await assert.rejects(cache.beginMutation("plans"),{code:"APP_UNAVAILABLE"});assert.equal(cache.health().persistenceHealthy,false);
});
test("A1 exact valid contract passes; all malformed contracts fail",async()=>{
 const directory=await mkdtemp(join(tmpdir(),"approval-contract-"));
 try{
  const {env,namespace,storage,cache}=await approvalFixture(directory),original=cache.health();
  assert.equal((await contentHealth(env,true)).ready,true);
  const bad=[
   ["missing",h=>h.resources.pop()],["duplicate",h=>h.resources[1]=h.resources[0]],["unknown",h=>h.resources[0].key="private"],
   ["not-ready",h=>h.ready=false],["version",h=>h.schema=999],["contract-version",h=>h.contractVersion=999],
   ["forged-policy",h=>h.resources[0].maxAgeMs=Infinity],["wrong-domain",h=>h.resources[0].domain="news"],
   ["forged-critical",h=>h.resources[0].critical=false],["not-complete",h=>h.resources[0].complete=false],
   ["old-heartbeat",h=>h.checkedAt=Date.now()-100000],["future-heartbeat",h=>h.checkedAt=Date.now()+100000],
   ["not-persistent",h=>h.persistenceHealthy=false],["wrong-count",h=>h.resources[0].count=50],
  ];
  for(const [label,mutate]of bad){const health=structuredClone(original);mutate(health);await storage.health(health);assert.equal((await contentHealth(env,true)).ready,false,label);}
  for(const key of PUBLIC_RESOURCE_KEYS){const h=structuredClone(original);h.resources=h.resources.filter(r=>r.key!==key);await storage.health(h);assert.equal((await contentHealth(env,true)).ready,false,"missing "+key);}
  await storage.health(original);
  assert.equal((await contentHealth(env,true,{instanceId:"other"})).ready,false);
  assert.equal((await contentHealth(env,true,{processId:original.processId+1})).ready,false);
  assert.equal((await contentHealth(env,true)).resources.length,14);
  const {writeFile}=await import("node:fs/promises"),snapshot=join(directory,namespace,"news.json"),record=JSON.parse(await readFile(snapshot,"utf8"));
  record.payload.entries.news.data[0].author_id="internal-not-public";record.checksum=digest(record.payload);await writeFile(snapshot,JSON.stringify(record));
  assert.equal((await contentHealth(env,true)).ready,false,"unused private metadata rejected");
  // Recovery sanitizes legacy metadata and durably removes it without refreshing its age.
  const f=await approvalFixture(directory);assert.equal(f.cache.read("news",[]).data.some(row=>"author_id" in row),false);
  assert.doesNotMatch(await readFile(snapshot,"utf8"),/author_id|internal-not-public/);
  const plans=join(directory,namespace,"plans.json"),valid=JSON.parse(await readFile(plans,"utf8"));
  valid.checksum="wrong";await writeFile(plans,JSON.stringify(valid));assert.equal((await contentHealth(env,true)).ready,false);
 }finally{await rm(directory,{recursive:true,force:true});}
});
function fakeChild() {
 const child=new EventEmitter();Object.assign(child,{pid:123,exitCode:null,signalCode:null,kill(signal){child.signalCode=signal;child.emit("exit",null,signal);return true;}});return child;
}
test("A2 only this live child may approve health and it must fully stop",async()=>{
 const child=fakeChild();let expected;
 const result=await runContentWarmup({env:{},spawnImpl:(_bin,_args,options)=>{expected=options.env.PUBLIC_CONTENT_INSTANCE_ID;return child;},sleep:async()=>{},timeout:1000,checkHealth:async(_env,all,identity)=>{assert.equal(all,true);assert.equal(identity.instanceId,expected);return {ready:true,instanceId:expected,processId:child.pid,startedAt:Date.now(),checkedAt:Date.now()};},report(){}});
 assert.equal(result.ready,true);assert.equal(child.signalCode,"SIGTERM");
});
for(const fault of ["old-file","wrong-pid","exit-during-health","health-error","forced-kill","shutdown-unconfirmed","shutdown-error","spawn-error"])
test("A2 refuses "+fault,async()=>{
 const child=fakeChild();let polls=0,identity;
 const result=await runContentWarmup({env:{},timeout:1000,shutdownTimeout:10,spawnImpl:()=>{if(fault==="spawn-error")queueMicrotask(()=>child.emit("error",Error("fixture")));return child;},sleep:async()=>{polls++;if(polls>1){child.exitCode=1;child.emit("exit",1,null);}},checkHealth:async(_env,_all,expected)=>{
  identity=expected;
  if(fault==="health-error")throw Error("fixture");
  if(fault==="exit-during-health"){child.exitCode=1;child.emit("exit",1,null);}
  if(fault==="forced-kill")child.kill=signal=>{if(signal==="SIGKILL"){child.signalCode=signal;child.emit("exit",null,signal);}return true;};
  if(fault==="shutdown-unconfirmed")child.kill=()=>true;
  if(fault==="shutdown-error")child.kill=()=>{child.exitCode=1;child.emit("exit",1,null);return true;};
  return {ready:true,instanceId:fault==="old-file"?"old":identity.instanceId,processId:fault==="wrong-pid"?456:123,startedAt:Date.now(),checkedAt:Date.now()};
 },report(){}});
 assert.equal(result.ready,false);
});
