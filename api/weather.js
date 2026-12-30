"use strict";
// Fixed public city list; no user location, credentials or arbitrary proxy URLs.
const locations=[
 {key:"xian",lat:34.3416,lon:108.9398},
 {key:"shanghai",lat:31.2304,lon:121.4737},
 {key:"shenzhen",lat:22.5431,lon:114.0579},
 {key:"penang",lat:5.4141,lon:100.3288}
];
const currentFields=["temperature_2m","apparent_temperature","relative_humidity_2m","weather_code","wind_speed_10m"];
const dailyFields=["weather_code","temperature_2m_max","temperature_2m_min","apparent_temperature_min","apparent_temperature_max","precipitation_probability_max","wind_speed_10m_max","snowfall_sum"];
const number=v=>typeof v==="number"&&Number.isFinite(v)?v:null;
module.exports=async function handler(req,res){
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"Method not allowed"})}
 try{
   const url=new URL("https://api.open-meteo.com/v1/forecast");
   for(const [key,value] of Object.entries({latitude:locations.map(x=>x.lat).join(","),longitude:locations.map(x=>x.lon).join(","),timezone:"Asia/Shanghai",forecast_days:"16",current:currentFields.join(","),daily:dailyFields.join(",")}))url.searchParams.set(key,value);
   const upstream=await fetch(url,{signal:AbortSignal.timeout(10000),headers:{Accept:"application/json"}});
   if(!upstream.ok)throw Error("Weather provider unavailable");
   const raw=await upstream.json();
   if(!Array.isArray(raw)||raw.length!==locations.length)throw Error("Unexpected weather response");
   const cities={};
   for(let i=0;i<locations.length;i++){
     const row=raw[i],daily=row?.daily,current=row?.current;
     if(!current||typeof current.time!=="string"||!Array.isArray(daily?.time)||!daily.time.length)throw Error("Incomplete weather response");
     cities[locations[i].key]={current:{time:current.time,...Object.fromEntries(currentFields.map(k=>[k,number(current[k])]))},daily:daily.time.map((date,j)=>({date,...Object.fromEntries(dailyFields.map(k=>[k,number(daily[k]?.[j])]))}))};
   }
   res.setHeader("Cache-Control","public, max-age=0, s-maxage=1800, stale-while-revalidate=900");
   return res.status(200).json({source:"Open-Meteo",fetchedAt:new Date().toISOString(),cities});
 }catch{
   res.setHeader("Cache-Control","no-store");
   return res.status(503).json({error:"Weather temporarily unavailable"});
 }
};
