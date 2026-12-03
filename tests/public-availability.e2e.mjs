import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, readFile, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rows } from "./helpers/public-fixtures.mjs";
const backendPort=43181,appPort=43182,base="http://127.0.0.1:"+appPort;
const directory=await mkdtemp(join(tmpdir(),"conectar-e2e-"));
const env={...process.env,NEXT_PUBLIC_SUPABASE_URL:"http://127.0.0.1:"+backendPort,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"public-fixture-key",NEXT_TELEMETRY_DISABLED:"1",PUBLIC_CONTENT_SYNC:"enabled",PUBLIC_CONTENT_DIR:directory,PUBLIC_CONTENT_ENV:"isolated-e2e"};
let mode="unreachable",next,logs="",buildCalls=0;
const calls=[];
const publicTables=new Set(Object.keys(rows));
const backend=createServer((req,res)=>{
 const url=new URL(req.url,env.NEXT_PUBLIC_SUPABASE_URL);calls.push({path:url.pathname,headers:req.headers,method:req.method});
 if(url.pathname.startsWith("/auth/")){res.writeHead(401,{"Content-Type":"application/json"});return res.end(JSON.stringify({code:"invalid_credentials",message:"Fixture authentication failure"}));}
 if(mode==="unreachable")return req.socket.destroy();
 if(mode==="slow")return;
 if(mode==="server-error"||mode==="partial"&&url.pathname.endsWith("/faqs")){res.writeHead(503,{"Content-Type":"application/json"});return res.end(JSON.stringify({message:"Fixture unavailable"}));}
 if(mode==="denied"){res.writeHead(403,{"Content-Type":"application/json"});return res.end(JSON.stringify({code:"42501"}));}
 let data=structuredClone(rows[url.pathname.split("/").at(-1)]??[]);
 if(url.pathname.endsWith("/news")&&url.searchParams.has("featured"))data=[];
 if(mode==="empty")data=[];
 res.writeHead(200,{"Content-Type":"application/json"});res.end(JSON.stringify(data));
});
function spawnNext(args,overrides={}){const childEnv={...env,...overrides};delete childEnv.NODE_TEST_CONTEXT;const child=spawn(process.execPath,args,{env:childEnv,windowsHide:true,stdio:["ignore","pipe","pipe"]});child.stdout.on("data",d=>{logs+=d;});child.stderr.on("data",d=>{logs+=d;});return child;}
async function stop(){if(next&&next.exitCode==null){const closed=once(next,"exit");next.kill();await closed;}next=undefined;}
async function start(){
 next=spawnNext(["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(appPort)]);
 const deadline=Date.now()+30000;
 while(Date.now()<deadline){try{if((await fetch(base+"/robots.txt")).ok)return;}catch{}if(next.exitCode!=null)throw Error(logs);await new Promise(r=>setTimeout(r,200));}
 throw Error("Next startup deadline: "+logs);
}
async function waitForSnapshots(after=0,allowOld=[]){
 const deadline=Date.now()+30000;
 while(Date.now()<deadline){
  try{
   const [namespace]=await readdir(directory);
   const files=await Promise.all(["plans","settings","play","mesh","faqs","contact","social","news","events","promotions"].map(d=>readFile(join(directory,namespace,d+".json"),"utf8")));
   const keys=files.flatMap(f=>Object.entries(JSON.parse(f).payload.entries).filter(([key,entry])=>allowOld.includes(key)||entry.confirmedAt>=after).map(([key])=>key));
   if(keys.length===14)return;
  }catch{}
  await new Promise(r=>setTimeout(r,200));
 }
 throw Error("Snapshots not ready: "+logs);
}
before(async()=>{
 backend.listen(backendPort,"127.0.0.1");await once(backend,"listening");
 const build=spawnNext(["scripts/build.mjs"]);const [code]=await once(build,"exit");assert.equal(code,0,"Isolated build failed: "+logs);
 buildCalls=calls.length;assert.equal(buildCalls,0,"build must never contact any backend");logs="";await start();
},{timeout:240000});
after(async()=>{await stop();backend.closeAllConnections();await new Promise(r=>backend.close(r));await rm(directory,{recursive:true,force:true});});
const paths=["/","/corporativo","/quienes-somos","/servicios","/conectar-play","/noticias","/eventos","/promociones","/preguntas-frecuentes","/noticias/fixture","/eventos/fixture","/promociones/fixture"];
const encode=v=>Buffer.from(JSON.stringify(v)).toString("base64url");
const expiredToken=encode({alg:"HS256",typ:"JWT"})+"."+encode({sub:"00000000-0000-4000-8000-000000000001",aud:"authenticated",exp:1})+".Zml4dHVyZQ";
const cookie="sb-127-auth-token=base64-"+encode({access_token:expiredToken,refresh_token:"fixture-refresh",expires_at:1,expires_in:1,token_type:"bearer",user:{id:"00000000-0000-4000-8000-000000000001"}});
async function verifyRoutes(warm){
 const started=Date.now();
 await Promise.all(paths.flatMap(path=>[false,true].map(async withCookie=>{
  const res=await fetch(base+path,{headers:withCookie?{Cookie:cookie}:{},signal:AbortSignal.timeout(8000)});
  const html=await res.text();assert.equal(res.status,200,path);assert.equal(res.headers.get("set-cookie"),null);
  assert.match(html,/<title>/);assert.match(html,/name="description"/);assert.match(html,/<footer/);
  assert.doesNotMatch(html,/NEXT_HTTP_ERROR_FALLBACK;500|Application error:|Internal Server Error/);
  if(path==="/"){
   assert.match(html,/id="cobertura"/);assert.match(html,/rel="canonical" href="https:\/\/conectarservicios.com.ar\/"/);
   if(warm){assert.match(html,/Plan simulado de prueba/);assert.match(html,/Conectar Play simulado/);assert.match(html,/Pregunta simulada/);assert.doesNotMatch(html,/Los planes no están disponibles temporalmente/);}
   else assert.match(html,/Los planes no están disponibles temporalmente/);
  }
  if(path==="/conectar-play"&&warm){assert.match(html,/Conectar Play simulado/);assert.match(html,/Comodato simulado/);}
 })));
 assert.ok(Date.now()-started<8000,"remote operations must not block public HTML");
}
test("cold start without snapshots survives unavailable Supabase and cookies",{timeout:30000},async()=>{await verifyRoutes(false);});
test("background synchronization warms every public resource without visitors",{timeout:40000},async()=>{
 await stop();mode="healthy";calls.length=0;await start();await waitForSnapshots();
 assert.ok(calls.some(c=>c.path.endsWith("/plans")));assert.ok(calls.some(c=>c.path.endsWith("/mesh_pricing")));
 await verifyRoutes(true);
 const detail=await fetch(base+"/noticias/fixture").then(r=>r.text());assert.match(detail,/property="og:type" content="article"/);
 const missing=await fetch(base+"/noticias/missing");assert.ok(missing.status===404||/noindex/.test(await missing.text()));
});
for(const scenario of ["unreachable","slow","server-error"])test("warm snapshots retain commercial HTML during "+scenario,{timeout:30000},async()=>{
 mode=scenario;const count=calls.length;await verifyRoutes(true);
 assert.equal(calls.length,count,"visits themselves must not schedule new Supabase requests");
 const mesh=await fetch(base+"/noticias/wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar").then(r=>r.text());
 assert.match(mesh,/Alquiler mensual/);assert.match(mesh,/4.321/);
 assert.doesNotMatch(mesh,/Internal Server Error/);
});
test("a fresh Node server restores snapshots with Supabase completely offline",{timeout:40000},async()=>{
 await stop();mode="unreachable";await start();await verifyRoutes(true);
});
test("partial refresh failure retains confirmed FAQ while other resources recover",{timeout:40000},async()=>{
 await stop();mode="partial";const started=Date.now();await start();await waitForSnapshots(started,["faqs"]);await verifyRoutes(true);
});
test("public background requests use only anonymous access and no cookies",()=>{
 for(const call of calls.filter(c=>c.path.startsWith("/rest/"))){
  assert.equal(call.method,"GET");assert.ok(publicTables.has(call.path.split("/").at(-1)));
  assert.equal(call.headers.cookie,undefined);assert.equal(call.headers.authorization,"Bearer public-fixture-key");
 }
 assert.equal(calls.filter(c=>c.path.startsWith("/auth/")).length,0);
});
test("administration remains protected, failed authentication never fabricates a session",async()=>{
 for(const path of ["/admin","/admin/settings","/admin/mesh","/admin/news"]){
  const r=await fetch(base+path,{redirect:"manual"});assert.ok([307,308].includes(r.status));assert.match(r.headers.get("location"),/\/auth\/login/);
 }
 const login=await fetch(base+"/auth/login");assert.equal(login.status,200);
});
test("actual response HTML has no render or hydration error markers",async()=>{
 const html=await fetch(base).then(r=>r.text());assert.match(html,/Plan simulado de prueba/);
 assert.doesNotMatch(logs,/Hydration failed|Error:.*hydration|Invariant:/);
 assert.equal(buildCalls,0);
});


async function ageSnapshots(ageMs,domains=["plans","settings","play","mesh"]){
 const [namespace]=await readdir(directory);
 for(const domain of domains){
  const file=join(directory,namespace,domain+".json");const record=JSON.parse(await readFile(file,"utf8"));
  for(const entry of Object.values(record.payload.entries))entry.confirmedAt=Date.now()-ageMs;
  record.checksum=createHash("sha256").update(JSON.stringify(record.payload)).digest("hex");await writeFile(file,JSON.stringify(record));
 }
}
test("prices older than 24 hours remain visible with explicit confirmation notices",{timeout:30000},async()=>{
 await stop();mode="unreachable";await ageSnapshots(25*3600000);await start();
 const home=await fetch(base).then(r=>r.text());assert.match(home,/54\.321/);assert.match(home,/sujet[oa]s? a confirmación comercial/);
 const play=await fetch(base+"/conectar-play").then(r=>r.text());assert.match(play,/9\.876/);assert.match(play,/sujet[oa]s? a confirmación comercial/);
 const mesh=await fetch(base+"/noticias/wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar").then(r=>r.text());assert.match(mesh,/4\.321/);assert.match(mesh,/sujet[oa]s? a confirmación comercial/);
});

test("the Mesh commercial page outlives ordinary editorial news without extending those stories",{timeout:30000},async()=>{
 await stop();mode="unreachable";await ageSnapshots(8*86400000,["news"]);await start();
 const ordinary=await fetch(base+"/noticias/fixture").then(r=>r.text());assert.match(ordinary,/Contenido no disponible temporalmente/);
 const mesh=await fetch(base+"/noticias/wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar").then(r=>r.text());assert.match(mesh,/Alquiler mensual/);assert.match(mesh,/4\.321/);
});

test("expired commercial snapshots retain safe sections without expired prices",{timeout:30000},async()=>{
 await stop();mode="unreachable";await ageSnapshots(31*86400000);await start();
 const home=await fetch(base).then(r=>r.text());assert.match(home,/Los planes no están disponibles temporalmente/);assert.match(home,/id="planes"/);assert.doesNotMatch(home,/54\.321/);
 const play=await fetch(base+"/conectar-play").then(r=>r.text());assert.match(play,/Consultanos por Conectar Play/);assert.doesNotMatch(play,/9\.876/);
 const mesh=await fetch(base+"/noticias/wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar").then(r=>r.text());assert.match(mesh,/Consultanos por WiFi Power Mesh/);assert.doesNotMatch(mesh,/4\.321/);
});
test("successful recovery replaces expired commercial copies with newly confirmed prices",{timeout:40000},async()=>{
 await stop();mode="healthy";const started=Date.now();await start();await waitForSnapshots(started);await verifyRoutes(true);
 const home=await fetch(base).then(r=>r.text());assert.doesNotMatch(home,/sujet[oa]s? a confirmación comercial/);
});

test("real warmup requires its own child and releases its isolated volume",{timeout:90000},async()=>{
 const {runContentWarmup}=await import("../scripts/content-warmup.mjs");
 const {contentHealth}=await import("../scripts/content-health.mjs");
 const isolated=await mkdtemp(join(tmpdir(),"conectar-warmup-e2e-"));let warmChild;
 try{
  mode="healthy";const warmEnv={...env,PUBLIC_CONTENT_DIR:isolated};
  const result=await runContentWarmup({env:warmEnv,timeout:70000,spawnImpl:(_bin,_args,options)=>{
   warmChild=spawnNext(["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","43183"],options.env);return warmChild;
  },report(){}});
  assert.equal(result.ready,true,JSON.stringify(result));assert.ok(warmChild.exitCode!==null||warmChild.signalCode!==null);
  const health=await contentHealth(warmEnv,true);assert.equal(health.ready,true);assert.equal(health.resources.length,14);assert.equal(health.processId,warmChild.pid);
 }finally{if(warmChild&&warmChild.exitCode===null&&warmChild.signalCode===null){const exited=once(warmChild,"exit");warmChild.kill("SIGKILL");await exited;}await rm(isolated,{recursive:true,force:true});}
});

test("historical route suite passes against the same isolated compiled app", {timeout:60000}, async()=>{const child=spawnNext(["--test","tests/public-routes.e2e.mjs"],{PLAYWRIGHT_TEST_BASE_URL:base});let output="";child.stdout.on("data",d=>{output+=d;});child.stderr.on("data",d=>{output+=d;});const [code]=await once(child,"exit");assert.equal(code,0,output);console.log(output);});
