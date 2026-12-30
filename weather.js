"use strict";
(()=>{
 const names={xian:"西安",shanghai:"上海",shenzhen:"深圳",penang:"槟城"};
 const citiesForDay=d=>d==="07"?["shanghai","xian"]:d==="12"?["xian","shenzhen"]:d==="13"?["shenzhen","penang"]:["xian"];
 const tripDate=d=>"2027-02-"+d;
 const currentDate=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).reduce((p,x)=>(p[x.type]=x.value,p),{});
 const today=()=>{const p=currentDate();return p.year+"-"+p.month+"-"+p.day};
 const dayLabel=date=>Number(date.slice(5,7))+"月"+Number(date.slice(8,10))+"日";
 const timeLabel=t=>{try{return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(t))}catch{return "未知"}};
 const numeric=v=>typeof v==="number"&&Number.isFinite(v);
 const fmt=(v,suffix="°")=>numeric(v)?Math.round(v)+suffix:"—";
 const range=(min,max)=>numeric(min)&&numeric(max)?fmt(min)+" / "+fmt(max):"暂无气温";
 function condition(code){
  if(code===0)return ["晴","☀️"];
  if(code===1||code===2)return ["晴间多云","🌤️"];
  if(code===3)return ["阴","☁️"];
  if([45,48].includes(code))return ["雾","🌫️"];
  if([51,53,55,56,57].includes(code))return ["毛毛雨","🌦️"];
  if([61,63,65,66,67,80,81,82].includes(code))return ["降雨","🌧️"];
  if([71,73,75,77,85,86].includes(code))return ["降雪","🌨️"];
  if([95,96,99].includes(code))return ["雷雨","⛈️"];
  return ["天气未知","☁️"];
 }
 function valid(x){return !!x&&x.source==="Open-Meteo"&&Number.isFinite(Date.parse(x.fetchedAt))&&Object.keys(names).every(k=>x.cities?.[k]?.current&&Array.isArray(x.cities[k].daily))}
 let data=read("weather-v1",null);if(!valid(data))data=null;
 let busy=false,failed=false,cityChosen=false;
 let city=(today()>="2027-02-07"&&today()<="2027-02-13")?citiesForDay(today().slice(-2))[0]:"xian";
 const el=(tag,cls="",value="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n};
 const metric=(label,value)=>{const n=el("div","wx-metric",label);n.append(el("strong","",value));return n};
 const daily=(key,date)=>data?.cities?.[key]?.daily.find(x=>x.date===date);
 function status(){
   if(!data)return failed?"暂时无法连接天气服务":"正在获取最新天气…";
   const age=Math.max(0,Date.now()-Date.parse(data.fetchedAt));
   const cached=failed||!navigator.onLine||age>2*3600000;
   return (cached?"缓存天气 · 可能已过时 · ":"天气数据 · ")+timeLabel(data.fetchedAt)+" 获取（当地时间）";
 }
 function advice(row,key){
   if(!row)return key==="xian"||key==="shanghai"?"冬季建议分层穿衣，羽绒服、围巾及防风保暖。":"中转时保留可随时增减的衣物。";
   const t=numeric(row.apparent_temperature_min)?row.apparent_temperature_min:row.temperature_2m_min;
   let words=!numeric(t)?"按实际体感分层穿衣。":t<=0?"保暖内衣＋毛衣或抓绒＋厚羽绒服；戴围巾、手套，穿保暖裤及防滑鞋。":t<=8?"保暖内衣、毛衣和防风外套；早晚加围巾。":t<=16?"长袖搭配外套，早晚可加一层。":t<=24?"轻便长袖或薄外套，注意室内空调。":"轻便透气衣物，随身带薄外套。";
   if(row.snowfall_sum>0||[71,73,75,77,85,86].includes(row.weather_code))words+=" 可能降雪，注意湿滑路面。";
   if(row.precipitation_probability_max>=40)words+=" 建议携带雨伞或防水外套。";
   if(row.wind_speed_10m_max>=25)words+=" 风较大，注意防风。";
   return words;
 }
 const attribution=()=>{const p=el("p","wx-status");const a=el("a","","Open-Meteo");a.href="https://open-meteo.com/";a.target="_blank";a.rel="noopener";p.append("数据来源：",a);return p};
 function refreshButton(){const b=el("button","wx-refresh",busy?"更新中…":"刷新天气");b.type="button";b.disabled=busy;b.addEventListener("click",()=>refresh(true));return b}
 function dayCard(key,date,elder=false){
   const n=el("article","wx-day"),row=daily(key,date);
   const usable=row&&date>=today()&&numeric(row.temperature_2m_min)&&numeric(row.temperature_2m_max);
   n.append(el("h4","",names[key]+" · "+dayLabel(date)));const addAdvice=row=>{const p=el("p","wx-advice",advice(row,key));if(elder)n.append(p);else{const fold=el("details","wx-extra info-fold");fold.append(el("summary","","穿衣建议"),p);n.append(fold)}};
   if(!usable){
     n.append(el("p","wx-sub",date<today()?"此日期已过去，暂无历史实况。":key==="xian"?"尚无该日预报 · 西安2月气候参考约 -2°C / 7°C（非实时预报）":"尚无该日预报，临近出发自动显示。"));addAdvice(null);return n;
   }
   const [label,symbol]=condition(row.weather_code),main=el("div","wx-main"),left=el("div");
   left.append(el("div","wx-temp",range(row.temperature_2m_min,row.temperature_2m_max)),el("div","wx-sub","最低 / 最高 · "+label));main.append(left,el("div","wx-symbol",symbol));n.append(main);
   const metrics=el("div","wx-metrics");metrics.append(metric("降水概率",fmt(row.precipitation_probability_max,"%")),metric("最低体感",fmt(row.apparent_temperature_min,"°C")),metric("最大风速",fmt(row.wind_speed_10m_max," km/h")));n.append(metrics);addAdvice(row);n.append(el("div","wx-status",status()));return n;
 }
 function groupFor(d,elder=false){const g=el("div","wx-day-group");for(const key of citiesForDay(d))g.append(dayCard(key,tripDate(d),elder));return g}
 function renderHome(){
   const root=$("weatherHome");if(!root)return;root.replaceChildren();
   const head=el("div","wx-head"),select=el("select");select.setAttribute("aria-label","选择天气城市");
   for(const [key,name] of Object.entries(names)){const o=el("option","",name);o.value=key;select.append(o)}select.value=city;select.addEventListener("change",()=>{city=select.value;cityChosen=true;renderHome()});
   head.append(el("h2","","实时天气"),select);root.append(head);
   const current=data?.cities?.[city]?.current,row=daily(city,today());
   if(current&&numeric(current.temperature_2m)){
      const [label,symbol]=condition(current.weather_code),main=el("div","wx-main"),left=el("div");
      left.append(el("div","wx-temp",fmt(current.temperature_2m,"°C")),el("div","wx-sub",names[city]+" · "+label+" · "+current.time.replace("T"," ")+"（当地时间）"));main.append(left,el("div","wx-symbol",symbol));root.append(main);
      const metrics=el("div","wx-metrics");metrics.append(metric("体感",fmt(current.apparent_temperature,"°C")),metric("湿度",fmt(current.relative_humidity_2m,"%")),metric("风速",fmt(current.wind_speed_10m," km/h")));root.append(metrics);const detail=el("details","wx-extra info-fold");detail.append(el("summary","","穿衣建议"),el("p","wx-advice",advice(row,city)));root.append(detail);
      const list=data.cities[city].daily.filter(x=>x.date>=today()).slice(0,5);
      if(list.length){root.append(el("h3","wx-strip-head","未来天气"));const strip=el("div","wx-strip");for(const d of list){const item=el("div","wx-mini"),[name,symbol]=condition(d.weather_code);item.append(el("span","",d.date.slice(5).replace("-","/")),el("span","wx-symbol",symbol),el("strong","",range(d.temperature_2m_min,d.temperature_2m_max)),el("span","wx-sub",name));strip.append(item)}root.append(strip)}
   }else root.append(el("p","wx-sub",city==="xian"?"实时天气未取得。西安2月气候参考约 -2°C / 7°C（非实时预报）。":"实时天气暂不可用，联网后将自动更新。"));
   const tripAvailable=DAYS.filter(d=>citiesForDay(d.d).some(k=>daily(k,tripDate(d.d))&&tripDate(d.d)>=today())).length;
   root.append(el("p","wx-sub wx-trip-status",tripAvailable?"旅行预报已覆盖 "+tripAvailable+" 天":"旅行预报将在出发前约两周显示"));
   const meta=el("div","wx-meta");meta.append(el("span","wx-status",status()),refreshButton());root.append(meta,attribution());
 }
 function renderDaysWeather(){
   DAYS.forEach((d,i)=>{const container=$("day-"+i)?.querySelector(".day-content");if(!container)return;container.querySelector(".wx-day-group")?.remove();container.prepend(groupFor(d.d))});
 }
 function renderElder(){
   const target=$("elderWeatherLive");if(!target)return;
   const day=DAYS[Number($("elderDaySelect").value)]||DAYS[0];target.replaceChildren(groupFor(day.d,true),refreshButton(),attribution());
   $("elderWeather").hidden=true;$("elderClothing").hidden=true;$("elderWeatherHint").hidden=true;
 }
 function render(){renderHome();renderDaysWeather();renderElder()}
 async function refresh(force=false){
   if(busy)return;
   if(!navigator.onLine){failed=true;render();return}
   if(!force&&data&&Date.now()-Date.parse(data.fetchedAt)<30*60000&&!failed){render();return}
   busy=true;render();
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
   try{const response=await fetch("/api/weather",{cache:"no-cache",signal:controller.signal});if(!response.ok)throw Error("天气服务不可用");const next=await response.json();if(!valid(next))throw Error("天气资料格式有误");data=next;write("weather-v1",next);failed=false}
   catch{failed=true}
   finally{clearTimeout(timeout);busy=false;render()}
 }
 document.addEventListener("trip:data",render);
 document.addEventListener("trip:elder-day",renderElder);
 document.addEventListener("trip:mode",renderElder);
 window.addEventListener("online",()=>refresh(true));
 window.addEventListener("offline",()=>{failed=true;render()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(!cityChosen&&today()>="2027-02-07"&&today()<="2027-02-13")city=citiesForDay(today().slice(-2))[0];refresh()}});
 setInterval(()=>refresh(),60*60000);
 render();refresh();
})();
