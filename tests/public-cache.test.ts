import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createPublicCache, type SyncResult } from "../src/lib/supabase/public-cache.ts";
import { createSnapshotStore, contentNamespace, type SnapshotStore } from "../src/lib/supabase/public-snapshot-store.ts";
import { CONTENT_POLICY } from "../src/lib/supabase/public-content-policy.ts";
const deferred = <T>() => { let resolve!: (value:T)=>void; const promise = new Promise<T>(yes => { resolve=yes; }); return {promise,resolve}; };
const settle = () => new Promise<void>(yes => setImmediate(yes));
async function fixture(storage?: SnapshotStore) {
  let time = 1_800_000_000_000, calls = 0;
  let response: SyncResult = { data: [{price:100}] };
  const cache = createPublicCache({now:()=>time,report(){}});
  const definition = {key:"plans",domain:"plans" as const,policy:CONTENT_POLICY.commercial,critical:true, valid:(v:unknown)=>Array.isArray(v)&&v.every(r=>r&&typeof r.price==="number"),load:async()=>{calls++;return response;}};
  cache.register(definition); await cache.initialize(storage,"test");
  return {cache,definition,read:()=>cache.read<{price:number}[]>("plans",[]),advance:(ms:number)=>{time+=ms;},set:(v:SyncResult)=>{response=v;},calls:()=>calls};
}
test("visits are local-only, cloned, and independent of visitor count",async()=>{
  const f=await fixture();assert.equal(f.read().unavailable,true);assert.equal(f.calls(),0);
  await f.cache.synchronize("plans");
  for(let i=0;i<1000;i++){const r=f.read();assert.equal(r.data[0].price,100);r.data[0].price=99;}
  assert.equal(f.calls(),1);assert.equal(f.read().data[0].price,100);
});
for(const error of ["transient","timeout","invalid"] as const)test(error+" never replaces the confirmed snapshot or resets age",async()=>{
  const f=await fixture();await f.cache.synchronize("plans");const confirmed=f.read().confirmedAt;
  f.set({data:null,error});
  for(let i=0;i<4;i++){f.advance(3600_000);await f.cache.synchronize("plans");assert.equal(f.read().confirmedAt,confirmed);assert.equal(f.read().data[0].price,100);}
  f.advance(25*3600_000);assert.equal(f.read().priceUncertain,true);
  f.advance(30*86400_000);assert.equal(f.read().source,"expired");assert.deepEqual(f.read().data,[]);
});
test("empty success replaces prior data and is distinct from a failure",async()=>{
  const f=await fixture();await f.cache.synchronize("plans");f.set({data:[]});await f.cache.synchronize("plans");
  assert.equal(f.read().source,"empty");assert.equal(f.read().unavailable,false);
});
for(const error of ["authorization","configuration"] as const)test(error+" revokes the prior public copy",async()=>{
  const f=await fixture();await f.cache.synchronize("plans");f.set({data:null,error});await f.cache.synchronize("plans");
  assert.equal(f.read().source,error);assert.equal(f.read().unavailable,true);assert.deepEqual(f.read().data,[]);
  const calls=f.calls();await f.cache.tick();assert.equal(f.calls(),calls,"invalidation must preserve denial backoff");f.advance(15000);await f.cache.tick();assert.equal(f.calls(),calls+1);
});
test("invalid payload cannot replace confirmed content",async()=>{
  const f=await fixture();await f.cache.synchronize("plans");f.set({data:[{price:"invalid"}]});await f.cache.synchronize("plans");assert.equal(f.read().data[0].price,100);
});
test("scheduled synchronization runs without visitors, recovers, and backs off",async()=>{
  const f=await fixture();await f.cache.tick();assert.equal(f.calls(),1);
  f.advance(300_000);f.set({data:null,error:"transient"});await f.cache.tick();assert.equal(f.calls(),2);
  for(let i=0;i<5;i++)await f.cache.tick();assert.equal(f.calls(),2);
  f.advance(15_000);f.set({data:[{price:200}]});await f.cache.tick();assert.equal(f.read().data[0].price,200);assert.equal(f.cache.health().resources[0].failures,0);
});
test("one pending operation per resource and at most two independent workers",async()=>{
  const waits=[deferred<SyncResult>(),deferred<SyncResult>(),deferred<SyncResult>()];
  let calls=0;const cache=createPublicCache({report(){}});
  for(let i=0;i<3;i++)cache.register({key:String(i),domain:"plans",policy:CONTENT_POLICY.commercial,valid:Array.isArray,load:()=>{calls++;return waits[i].promise;}});
  const tick=cache.tick();await settle();assert.equal(calls,2);
  const shared=cache.synchronize("0");await settle();assert.equal(calls,2);
  waits[0].resolve({data:[]});waits[1].resolve({data:[]});await Promise.all([tick,shared]);
  const next=cache.tick();waits[2].resolve({data:[]});await next;assert.equal(calls,3);
});
test("late pre-invalidation read cannot publish or satisfy a new visit",async()=>{
  const f=await fixture();const old=deferred<SyncResult>();f.definition.load=()=>old.promise;
  const pending=f.cache.synchronize("plans");await settle();await f.cache.invalidate("plans");
  assert.equal(f.read().unavailable,true);old.resolve({data:[{price:100}]});await pending;assert.equal(f.read().unavailable,true);
  f.definition.load=async()=>({data:[{price:200}]});await f.cache.synchronize("plans");assert.equal(f.read().data[0].price,200);
});
test("mutation fences before dispatch and until completion, including uncertain replies",async()=>{
  const f=await fixture();await f.cache.synchronize("plans");const finish=await f.cache.beginMutation("plans");
  assert.equal(f.read().unavailable,true);await f.cache.synchronize("plans");assert.equal(f.calls(),1);
  f.set({data:[{price:200}]});await finish();await settle();await f.cache.synchronize("plans");assert.equal(f.read().data[0].price,200);
});
test("domain invalidation does not touch unrelated resources",async()=>{
  const f=await fixture();f.cache.register({...f.definition,key:"mesh",domain:"mesh"});await f.cache.synchronize("plans");await f.cache.synchronize("mesh");
  await f.cache.invalidate("plans");assert.equal(f.cache.read("mesh",[]).unavailable,false);
});
test("visibility is reapplied on every local read, including expiry",async()=>{
  const f=await fixture();f.definition.load=async()=>({data:[{price:100,until:1_800_000_000_010}]});
  f.cache.register({...f.definition,visible:(v,now)=>(v as {until:number}[]).filter(r=>r.until>now)});
  await f.cache.synchronize("plans");f.advance(11);assert.equal(f.read().source,"empty");
});
test("disk failure blocks a mutation before any remote work and remains visible in health",async()=>{
  const broken:SnapshotStore={read:async()=>({state:"missing"}),write:async()=>{throw Error("disk");},health:async()=>{}};
  const f=await fixture(broken);let sent=0;
  await assert.rejects(async()=>{await f.cache.beginMutation("plans");sent++;},{code:"APP_UNAVAILABLE"});
  assert.equal(sent,0);assert.equal(f.cache.health().persistenceHealthy,false);
});
test("failed final fence releases concurrent-operation accounting without restoring content",async()=>{
  let fail=false;const store:SnapshotStore={read:async()=>({state:"missing"}),write:async()=>{if(fail)throw Error("disk");return true;},health:async()=>{}};
  const f=await fixture(store);const finish=await f.cache.beginMutation("plans");fail=true;await assert.rejects(finish());
  assert.equal(f.read().unavailable,true);await settle();fail=false;await f.cache.synchronize("plans");assert.equal(f.read().data[0].price,100);
});
test("one failed domain cannot be hidden by successful persistence of another",async()=>{
  const storage:SnapshotStore={read:async()=>({state:"missing"}),write:async e=>{if(e.domain==="plans")throw Error("disk");return true;},health:async()=>{}};
  const f=await fixture(storage);f.cache.register({...f.definition,key:"mesh",domain:"mesh"});
  await f.cache.synchronize("plans");await f.cache.synchronize("mesh");assert.equal(f.cache.health().persistenceHealthy,false);
});
test("snapshots survive a completely separate Node process; tombstones survive restart",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"conectar-snapshot-"));
  try {
    const store=createSnapshotStore(directory,"test");const f=await fixture(store);await f.cache.synchronize("plans");
    const code="import {createPublicCache} from './src/lib/supabase/public-cache.ts';import {createSnapshotStore} from './src/lib/supabase/public-snapshot-store.ts';import {CONTENT_POLICY} from './src/lib/supabase/public-content-policy.ts';const c=createPublicCache({now:()=>1800000000001,report(){}});c.register({key:'plans',domain:'plans',policy:CONTENT_POLICY.commercial,valid:Array.isArray,load:async()=>({data:null,error:'transient'})});await c.initialize(createSnapshotStore(process.argv[1],'test'),'test');console.log(JSON.stringify(c.read('plans',[])));";
    const reboot=()=>{const p=spawnSync(process.execPath,["--experimental-strip-types","--input-type=module","-e",code,directory],{encoding:"utf8",windowsHide:true});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};
    assert.equal(reboot().data[0].price,100);await f.cache.invalidate("plans");assert.equal(reboot().unavailable,true);
  }finally{await rm(directory,{recursive:true,force:true});}
});
test("corrupt, oversized, wrong-schema and cross-environment files fail closed",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"conectar-invalid-"));
  try{
    const storage=createSnapshotStore(directory,"test");const f=await fixture(storage);await f.cache.synchronize("plans");
    const file=join(directory,"test","plans.json");const original=await readFile(file,"utf8");
    for(const body of ["{broken", "x".repeat(2*1024*1024+1),original.replace('"schema":1','"schema":2'),original.replace('"namespace":"test"','"namespace":"other"')]){
      await writeFile(file,body);assert.equal((await storage.read("plans")).state,"corrupt");
    }
    await writeFile(file,original);assert.equal((await createSnapshotStore(directory,"other").read("plans")).state,"missing");
    assert.notEqual(contentNamespace("prod","https://fixture.invalid","key"),contentNamespace("dev","https://fixture.invalid","key"));
    assert.notEqual(contentNamespace("prod","https://fixture.invalid","key"),contentNamespace("prod","https://other.invalid","key"));
  }finally{await rm(directory,{recursive:true,force:true});}
});
test("atomic write predicate rejects obsolete generation before replacing the file",async()=>{
  const directory=await mkdtemp(join(tmpdir(),"conectar-atomic-"));
  try {const storage=createSnapshotStore(directory,"test");const envelope={schema:1 as const,namespace:"test",domain:"plans" as const,revision:"new",entries:{}};
    await storage.write(envelope);assert.equal(await storage.write({...envelope,revision:"old"},()=>false),false);
    const result=await storage.read("plans");assert.equal(result.state,"ok");if(result.state==="ok")assert.equal(result.envelope.revision,"new");
  }finally{await rm(directory,{recursive:true,force:true});}
});
for(const [key,policy]of Object.entries(CONTENT_POLICY))test(key+" respects the exact maximum age boundary",async()=>{
  const f=await fixture();f.cache.register({...f.definition,policy});await f.cache.synchronize("plans");f.advance(policy.maxAgeMs-1);assert.equal(f.read().unavailable,false);f.advance(1);assert.equal(f.read().source,"expired");
});

test("real scheduler runs without reads or visitors",async()=>{
 const f=await fixture();f.cache.start();
 try {await settle();assert.equal(f.calls(),1);f.advance(300_000);await new Promise(resolve=>setTimeout(resolve,1100));assert.equal(f.calls(),2);}
 finally{f.cache.stop();}
});
test("readiness rejects settings lacking the installation price",async()=>{
 const cache=createPublicCache({report(){}});cache.register({key:"settings",domain:"settings",critical:true,ready:data=>Array.isArray(data)&&data.some(row=>row.key==="internet_installation_price"),policy:CONTENT_POLICY.commercial,valid:Array.isArray,load:async()=>({data:[{key:"footer_tagline",value:"Public"}]})});
 await cache.synchronize("settings");assert.equal(cache.health().ready,false);
});
test("private health rejects a newer durable tombstone before the next heartbeat",async()=>{
 const { contentHealth }=await import("../scripts/content-health.mjs");
 const directory=await mkdtemp(join(tmpdir(),"conectar-health-"));
 try{
  const { approvalFixture }=await import("./helpers/public-approval-fixture.mjs");
  const {env,cache}=await approvalFixture(directory);assert.equal((await contentHealth(env)).ready,true);
  await cache.invalidate("plans");assert.equal((await contentHealth(env)).ready,false);
 }finally{await rm(directory,{recursive:true,force:true});}
});
test("restore rejects a checksummed but structurally invalid public payload",async()=>{
 const directory=await mkdtemp(join(tmpdir(),"conectar-payload-"));
 try{const storage=createSnapshotStore(directory,"test");await storage.write({schema:1,namespace:"test",domain:"plans",revision:"fixture",entries:{plans:{confirmedAt:1_800_000_000_000,data:[{price:"not a number"}]}}});
  const f=await fixture(storage);assert.equal(f.read().unavailable,true);
 }finally{await rm(directory,{recursive:true,force:true});}
});

test("persistent final-fence failure never masks an uncertain administrative result",async()=>{
 const { publicCache, invalidateAfterConfirmedMutation }=await import("../src/lib/supabase/public-cache.ts");
 const { SupabaseOperationError }=await import("../src/lib/supabase/operation-error.ts");
 let fail=false;
 const storage:SnapshotStore={read:async()=>({state:"missing"}),write:async()=>{if(fail)throw Error("disk");return true;},health:async()=>{}};
 await publicCache.initialize(storage,"memory");
 const original=new SupabaseOperationError("APP_WRITE_UNCERTAIN",true);
 const mutation={then<TResult1 = {error:null}, TResult2 = never>(resolve?:((value:{error:null})=>TResult1|PromiseLike<TResult1>)|null,reject?:((reason:unknown)=>TResult2|PromiseLike<TResult2>)|null){fail=true;return Promise.reject(original).then(resolve,reject);}};
 await assert.rejects(invalidateAfterConfirmedMutation("plans",mutation),error=>error===original);
 fail=false;
});
