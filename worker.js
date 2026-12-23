// AIRSPACE ADS-B multi-provider proxy.
// Public endpoints only. No API credentials are exposed to the browser.
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400"};
const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...CORS,"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=5",...extra}});
async function getJson(url,ms=10000){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
 try{
  const response=await fetch(url,{headers:{Accept:"application/json","User-Agent":"AIRSPACE-Field-Station/0.2 (personal ADS-B viewer; contact: github.com/jvrangel416/Airspace)"},signal:controller.signal,cf:{cacheTtl:5,cacheEverything:true}});
  if(!response.ok)throw new Error("HTTP "+response.status);
  return await response.json();
 }finally{clearTimeout(timer);}
}
function normalize(data,source){
 const rows=Array.isArray(data?.ac)?data.ac:(Array.isArray(data?.aircraft)?data.aircraft:[]);
 return rows.filter(a=>a.hex&&Number.isFinite(a.lat)&&Number.isFinite(a.lon)).map(a=>({
  hex:String(a.hex).toLowerCase(),flight:String(a.flight||"").trim(),lat:a.lat,lon:a.lon,
  registration:String(a.r||a.registration||"").trim()||null,
  model:String(a.t||a.model||a.type_designator||"").trim().toUpperCase()||null,
  alt_baro:a.alt_baro,alt_geom:a.alt_geom,gs:a.gs,track:a.track,baro_rate:a.baro_rate,
  squawk:a.squawk,category:a.category,seen:a.seen,seen_pos:a.seen_pos,source
 }));
}
const finite=v=>v!==null&&v!==""&&Number.isFinite(Number(v));
export default {async fetch(request){
 const url=new URL(request.url);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(request.method!=="GET"||url.pathname!=="/api/flights")return json({error:"Not found"},404);
 const lr=url.searchParams.get("lat"),or=url.searchParams.get("lon"),rr=url.searchParams.get("radius");
 if(!finite(lr)||!finite(or)||!finite(rr))return json({error:"lat, lon and radius are required"},400);
 const lat=Number(lr),lon=Number(or),radiusKm=Number(rr);
 if(lat < -90||lat > 90||lon < -180||lon > 180||radiusKm < 5||radiusKm > 250)return json({error:"Invalid geographic range"},400);
 const radiusNm=Math.max(3,Math.min(250,Math.ceil(radiusKm/1.852)));
 const providers=[
  {name:"adsb.lol",url:`https://api.adsb.lol/v2/point/${lat}/${lon}/${radiusNm}`},
  {name:"adsb.fi",url:`https://opendata.adsb.fi/api/v3/lat/${lat}/lon/${lon}/dist/${radiusNm}`}
 ];
 const errors=[];
 for(const p of providers){
  try{
   const data=await getJson(p.url);
   const aircraft=normalize(data,p.name);
   const hasExpectedArray=Array.isArray(data?.ac)||Array.isArray(data?.aircraft);
   if(!hasExpectedArray){errors.push(p.name+" unexpected JSON schema");continue;}
   return json({source:p.name,aircraft,receivedAt:new Date().toISOString(),center:{lat,lon},radiusKm});
  }catch(e){errors.push(p.name+" "+String(e?.message||"unavailable").slice(0,80));}
 }
 return json({error:"All ADS-B providers unavailable",details:errors},502,{"Cache-Control":"no-store"});
}};
