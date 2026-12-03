import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";
import { createServerTransport } from "../src/lib/supabase/server-transport.ts";
import { createPublicCache } from "../src/lib/supabase/public-cache.ts";
import { createPublicSyncFetch } from "../src/lib/supabase/public-sync-fetch.ts";
import { rows } from "./helpers/public-fixtures.mjs";
const require=createRequire(import.meta.url);
const budgets={publicRead:80,auth:100,adminRead:120,write:150,upload:200,invitation:250};
function fixture() {
 let calls=0,mode="healthy",time=Date.now();
 const cache=createPublicCache({now:()=>time,report(){}});
 class ClockDate extends Date { constructor(value?:string|number|Date){super(value===undefined?time:typeof value==="string"?Date.parse(value):typeof value==="number"?value:value.getTime());}static now(){return time;} }
 const modules=new Map<string,Record<string,unknown>>();
 function load(input:string):Record<string,unknown>{
  const file=resolve(input);if(modules.has(file))return modules.get(file)!;
  const exports:Record<string,unknown>={};modules.set(file,exports);
  runInNewContext(ts.transpileModule(readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{
   exports,console:{warn(){},error(){}},Date:ClockDate,Number,Buffer,URL,structuredClone,process:{env:{}},AbortController,DOMException,Request,Response,Headers,fetch:async()=>{throw Error("Unmocked network");},
   require(id:string){
    if(id==="server-only")return {};
    if(id.includes("public-cache")&&!id.includes("validation"))return {publicCache:cache};
    if(id==="react")return {cache:<T>(fn:T)=>fn};
    if(id==="@/lib/supabase/server")return {createClient(){throw Error("Session client forbidden");}};
    if(id==="@/lib/supabase/config")return {getSupabaseConfig:()=>({url:"http://fixture.invalid",publishableKey:"public-fixture-key"})};
    if(id==="@/lib/supabase/server-transport")return {createServerTransport:(options:unknown)=>createServerTransport({...options as object,budgets,fetchImpl:async(url,init)=>{
      calls++;assert.equal(new Headers(init?.headers).get("cookie"),null);assert.equal(init?.cache,"no-store");
      assert.equal(new Headers(init?.headers).get("authorization"),"Bearer public-fixture-key");
      if(mode==="unreachable")throw new TypeError("unreachable");
      if(mode==="slow")return new Promise((_,reject)=>init?.signal?.addEventListener("abort",()=>reject(init.signal?.reason),{once:true}));
      if(mode==="configuration")return Response.json({code:"PGRST204"},{status:400});
      if(mode==="denied")return Response.json({code:"42501"},{status:403});
      if(mode==="error")return Response.json({message:"unavailable"},{status:503});
      const u=new URL(String(url));const table=u.pathname.split("/").at(-1)!;
      let data=(rows as Record<string, unknown[]>)[table]??[];if(table==="news"&&u.searchParams.has("featured"))data=[];
      if(mode==="missing-mesh-article"&&table==="news")data=data.filter(row=>(row as Record<string,unknown>).content_module!=="mesh_pricing");
      return Response.json(mode==="empty"?[]:data);
    },diagnostic(){}})};
    if(id.startsWith("@/"))return load("src/"+id.slice(2)+".ts");
    if(id.endsWith(".mjs"))return require(resolve(dirname(file),id));
    if(id.startsWith("."))return load(resolve(dirname(file),id.endsWith(".ts")?id:id+".ts"));
    return require(id);
   }
  });
  return exports;
 }
 const defs=load("src/lib/supabase/public-content-definitions.ts").publicDefinitions as ()=>Parameters<typeof cache.register>[0][];
 for(const d of defs())cache.register(d);
 return {cache,load,advance:(ms:number)=>{time+=ms;},mode:(v:string)=>{mode=v;},calls:()=>calls,sync:async()=>{for(const d of defs())await cache.synchronize(d.key);}};
}
type Result={data:unknown;unavailable:boolean;priceUncertain?:boolean;source?:string};
type Loader=(...args:unknown[])=>Promise<Result>;
const loaders=[["plans","getPublicPlans"],["news","getPublicNews"],["news","getPublicFeaturedAlert"],["news","getPublicNewsDetail"],["events","getPublicEvents"],["events","getUpcomingPublicEvents"],["events","getPublicEvent"],["promotions","getPublicPromotions"],["promotions","getPublicPromotion"],["faqs","getPublicFaqs"],["faqs","getFeaturedFaqs"],["conectar-play","getPlaySettings"],["conectar-play","getPlayPlans"],["conectar-play","getPlayPacks"],["conectar-play","getPlayFaqs"],["mesh-pricing","getPublicMeshPricing"]] as const;
for(const scenario of ["unreachable","slow","error"]){
 test("all confirmed public content survives "+scenario+" without visitor-driven queries",async()=>{
  const f=fixture();await f.sync();const functions=loaders.map(([file,fn])=>f.load("src/lib/supabase/"+file+".ts")[fn] as Loader);
  const before=await Promise.all(functions.map(fn=>fn("fixture")));
  for(let i=0;i<before.length;i++)assert.equal(before[i].unavailable,false,JSON.stringify({loader:loaders[i],health:f.cache.health()}));
  f.mode(scenario);await f.sync();const calls=f.calls();const started=Date.now();
  const after=await Promise.all(functions.map(fn=>fn("fixture")));
  assert.deepEqual(after,before);assert.equal(f.calls(),calls);assert.ok(Date.now()-started<100);
 });
}
test("cold start distinguishes unavailable from legitimate empty results and missing details",async()=>{
 const f=fixture();const fn=f.load("src/lib/supabase/news.ts").getPublicNewsDetail as Loader;
 assert.equal((await fn("missing")).unavailable,true);f.mode("empty");await f.sync();
 const missing=await fn("missing");assert.equal(missing.unavailable,false);assert.equal(missing.data,null);
 const mesh=await (f.load("src/lib/supabase/mesh-pricing.ts").getPublicMeshPricing as Loader)();assert.equal(mesh.unavailable,false);assert.deepEqual(mesh.data,[]);
});
test("authorization denial cannot reuse a formerly authorized snapshot",async()=>{
 const f=fixture();await f.sync();f.mode("denied");await f.sync();
 for(const [file,fn]of loaders)assert.equal((await (f.load("src/lib/supabase/"+file+".ts")[fn] as Loader)("fixture")).unavailable,true);
});
test("all source selections are explicit public DTOs, including public-only settings",()=>{
 const f=fixture();const fields=f.load("src/lib/supabase/public-content-definitions.ts").PUBLIC_FIELDS as Record<string,string>;
 for(const value of Object.values(fields))assert.ok(!value.includes("*"));
 const source=readFileSync("src/lib/supabase/public-content-definitions.ts","utf8");assert.match(source,/eq\("is_public", true\)/);
 const proxy=readFileSync("src/proxy.ts","utf8");assert.match(proxy,/admin/);assert.match(proxy,/auth/);
});
for(const status of [408,429,500,502,503,504])test("sync retry is limited to one for HTTP "+status,async()=>{
 let calls=0;const fetcher=createPublicSyncFetch(async()=>{calls++;return Response.json({}, {status});});
 await fetcher("http://fixture.invalid",{signal:AbortSignal.timeout(2000)});assert.equal(calls,2);
});
for(const status of [400,401,403,404])test("sync never retries HTTP "+status,async()=>{
 let calls=0;const fetcher=createPublicSyncFetch(async()=>{calls++;return Response.json({}, {status});});
 await fetcher("http://fixture.invalid");assert.equal(calls,1);
});
test("sync retry delay and body are cancelled under one aggregate deadline",async()=>{
 let calls=0;const controller=new AbortController();const transport=createServerTransport({budgets,diagnostic(){},fetchImpl:createPublicSyncFetch(async()=>{calls++;return Response.json({}, {status:503});})});
 const sdk=transport.bind(createClient("http://fixture.invalid","key",{db:{retry:false},accessToken:async()=>null,global:{fetch:transport.fetch}}),"public");
 const result=await sdk.from("news").select("title");assert.ok(result.error);assert.equal(calls,1);
 controller.abort();await assert.rejects(createPublicSyncFetch()(new URL("http://fixture.invalid"),{signal:controller.signal}));
});
test("admin mutation deadline cannot dispatch after a slow durable fence completes",async()=>{
 let sent=0,finished=0;let release!:()=>void;
 const pending=new Promise<void>(yes=>{release=yes;});
 const transport=createServerTransport({budgets,diagnostic(){},beforeMutation:async()=>{await pending;return async()=>{finished++;};}});
 await assert.rejects(transport.run({name:"from.plans",kind:"write"},async()=>{sent++;return {error:null};}),{code:"APP_TIMEOUT"});
 release();await new Promise(resolve=>setTimeout(resolve,5));assert.equal(sent,0);assert.equal(finished,1);
});

test("sync wrapper never retries a mutation even when called accidentally",async()=>{
 let calls=0;const fetcher=createPublicSyncFetch(async()=>{calls++;return Response.json({}, {status:503});});
 await fetcher("http://fixture.invalid",{method:"POST"});assert.equal(calls,1);
});
test("restored promotions and alerts stop at their actual expiry, independently of source availability",async()=>{
 const f=fixture();const until=Date.now()+1000;
 const definitions=f.load("src/lib/supabase/public-content-definitions.ts").publicDefinitions as (load:(key:string)=>Promise<{data:unknown}>)=>Parameters<typeof f.cache.register>[0][];
 const promotion={...rows.promotions[0],ends_at:new Date(until).toISOString()};
 const alert={...rows.news[0],featured:true,category:"Aviso",alert_ends_at:new Date(until).toISOString()};
 for(const d of definitions(async key=>({data:key==="promotions"?[promotion]:key==="alerts"?[alert]:[]})))f.cache.register(d);
 await f.cache.synchronize("promotions");await f.cache.synchronize("alerts");
 assert.equal((f.cache.read<unknown[]>("promotions",[])).data.length,1);
 f.advance(2000);
 assert.equal((f.cache.read<unknown[]>("promotions",[])).data.length,0);
 assert.equal((f.cache.read<unknown[]>("alerts",[])).data.length,0);
});
test("missing schema configuration revokes snapshots rather than retrying or displaying an old authorization context",async()=>{
 const f=fixture();await f.sync();f.mode("configuration");await f.sync();
 assert.equal(f.cache.read("plans",[]).source,"configuration");
});

test("ordinary news expires at seven days while its Mesh commercial article remains valid for thirty",async()=>{
 const f=fixture();await f.sync();f.advance(8*86400000);
 const listing=await (f.load("src/lib/supabase/news.ts").getPublicNews as Loader)();assert.equal(listing.unavailable,true);assert.ok(Array.isArray(listing.data));assert.equal((listing.data as unknown[]).length,0);
 const detail=f.load("src/lib/supabase/news.ts").getPublicNewsDetail as Loader;
 assert.equal((await detail("fixture")).unavailable,true);
 const mesh=await detail("wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar");assert.equal(mesh.unavailable,false);assert.ok(mesh.data);
 const raw=f.cache.read<{content_module:string|null}[]>("news",[]);assert.ok(raw.data.every(row=>row.content_module==="mesh_pricing"),"expired ordinary stories never escape through the shared cache");
 f.advance(23*86400000);assert.equal((await detail("wifi-power-mesh-mas-cobertura-wi-fi-para-tu-hogar")).unavailable,true);
});

test("readiness requires the Mesh commercial article as well as its prices",async()=>{const f=fixture();f.mode("missing-mesh-article");await f.sync();assert.equal(f.cache.read("mesh",[]).unavailable,false);assert.equal(f.cache.health().ready,false);assert.equal(f.cache.health().resources.find(row=>row.key==="news")?.complete,false);});
