"use strict";
(() => {
  const view = $("elderView"), full = $("top"), installButtons = [...document.querySelectorAll("[data-install]")];
  const savedMode = read("mode", null);
  let selectedDay = 0, installPrompt = null, registration = null, cacheReady = false;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const dateToday = () => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).reduce((o,p)=>(o[p.type]=p.value,o),{});
  function todayIndex() {
    const p = dateToday(), key = p.year + p.month + p.day;
    if (key < "20270207") return {index:0,label:"出发前预览 · 2月7日"};
    if (key > "20270213") return {index:DAYS.length-1,label:"旅程已结束"};
    const index = DAYS.findIndex(day => day.d === p.day);
    return {index:Math.max(index,0),label:"今天 · 旅程进行中"};
  }
  function setMode(mode, persist=true) {
    document.body.dataset.mode=mode;
    view.hidden=mode!=="elder";
    full.hidden=mode==="elder";
    if (persist) write("mode",mode);
    if (mode==="elder") { renderDay(); }
    document.dispatchEvent(new CustomEvent("trip:mode",{detail:mode}));
    if (persist) { if(!location.hash.startsWith("#join="))history.replaceState(null,"",location.pathname+location.search); window.scrollTo(0,0); }
  }
  const travelText = [
    "槟城飞上海浦东，滴滴往返市区，晚上飞西安；务必准时返回机场。23:55抵达，旅行社专车接机。",
    "旅行社专车接机并送酒店，先休息。接机与凌晨入住安排须提前确认。",
    "旅行社安排当天交通。去华清宫、大雁塔及大唐不夜城，返程地点听从安排。",
    "旅行社安排当天交通；上下城墙和看演出时注意体力及集合时间。",
    "旅行社安排当天交通；兵马俑与回民街，记住集合地点。",
    "根据返程航班由旅行社送机。西安飞深圳，深圳住宿安排待确认。",
    "深圳机场返回槟城，按实际客票与值机要求提前到机场。"
  ];
  function renderDay() {
    const day=DAYS[selectedDay], today=todayIndex();
    $("elderDateLabel").textContent=selectedDay===today.index?today.label:"查看其他日期 · "+day.tag;
    $("elderDate").textContent="2月"+Number(day.d)+"日 "+day.week;
    $("elderTitle").textContent=day.title;
    $("elderSummary").textContent=day.summary;
    $("elderDaySelect").value=String(selectedDay);
    $("prevDay").disabled=selectedDay===0;
    $("nextDay").disabled=selectedDay===DAYS.length-1;
    $("elderEvents").replaceChildren(...day.events.map(([time,title,desc])=>{
      const li=document.createElement("li"), t=document.createElement("time"), h=document.createElement("strong"), p=document.createElement("p");
      t.textContent=time;const detail=document.createElement("details"),summary=document.createElement("summary");summary.textContent=title;p.textContent=desc;detail.className="elder-event-fold";detail.append(summary,p);li.append(t,detail);return li;
    }));
    $("elderNote").textContent=day.note;
    $("elderMeal").textContent=day.meal;
    $("elderFoodText").textContent=selectedDay===0?"上海可尝小笼包、生煎包；晚餐优先配合航班。":selectedDay===6?"按航班时间安排早餐或简餐。":"西安可按体力尝试肉夹馍、羊肉泡馍、油泼面等，注意吃热食、及时喝水。";
    $("elderStay").textContent=day.stay;
    $("elderTravelText").textContent=$("hotel").readOnly?day.summary:(travelText[selectedDay]||day.summary);
    $("elderWeather").textContent=selectedDay===6?"深圳、槟城与西安温差较大，按当地预报调整穿衣。":selectedDay===0?"上海中转后深夜抵达西安，注意两地温差并随身带保暖层。":"西安2月上旬历史气温参考：早晚约 -2°C，白天约 7°C（可能更冷或更暖）。";
    const clothing=selectedDay===6?["轻便外套，方便进入空调环境","长裤、舒适鞋子","把厚外套装进随身可取的行李"]:["保暖内衣＋毛衣或抓绒","羽绒服、防风外套、围巾或帽子","保暖长裤、厚袜、舒适防滑鞋"];
    $("elderClothing").replaceChildren(...clothing.map(text=>{const li=document.createElement("li");li.textContent=text;return li}));
    const hotel=$("hotel").value.trim();
    $("elderHotel").textContent=hotel||"尚未填写，请出发前让家人在完整版填写，并记下中文地址。";
    $("elderCopyHotel").disabled=!hotel;
    document.dispatchEvent(new Event("trip:elder-day"));
  }
  function pick(index) { selectedDay=Math.max(0,Math.min(DAYS.length-1,index));renderDay(); }
  function renderOptions(){
    $("elderDaySelect").replaceChildren(...DAYS.map((day,i)=>{const opt=document.createElement("option");opt.value=i;opt.textContent="2月"+Number(day.d)+"日 · "+day.tag;return opt}));
  }
  document.querySelectorAll(".elder-shortcuts a").forEach(a=>a.addEventListener("click",()=>{const fold=document.getElementById("fold-"+a.hash.slice(1));if(fold)fold.open=true}));
  renderOptions();
  document.addEventListener("trip:data",()=>{renderOptions();renderDay()});
  $("elderDaySelect").addEventListener("change",e=>pick(Number(e.target.value)));
  $("prevDay").addEventListener("click",()=>pick(selectedDay-1));
  $("nextDay").addEventListener("click",()=>pick(selectedDay+1));
  $("nowDay").addEventListener("click",()=>pick(todayIndex().index));
  $("elderMode").addEventListener("click",()=>{pick(todayIndex().index);setMode("elder")});
  $("fullMode").addEventListener("click",()=>setMode("full"));
  $("elderCopyHotel").addEventListener("click",async()=>{
    const hotel=$("hotel").value.trim();if(!hotel)return;
    try{await navigator.clipboard.writeText(hotel);toast("酒店资料已复制")}catch{toast("无法自动复制，请长按酒店资料选择复制")}
  });
  $("elderContact").value=read("elderContact","");
  $("elderContact").addEventListener("input",()=>{if(!$("elderContact").readOnly)write("elderContact",$("elderContact").value)});
  selectedDay=todayIndex().index;
  // A phone or freshly installed standalone app defaults to the simplified mode.
  setMode(savedMode==="full"||savedMode==="elder"?savedMode:"full",false);
  let previousDate=Object.values(dateToday()).join("-");
  function syncDate() { const currentDate=Object.values(dateToday()).join("-");if(currentDate!==previousDate){previousDate=currentDate;pick(todayIndex().index)} }
  window.addEventListener("pageshow",syncDate);document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncDate()});
  setInterval(syncDate,60000);

  function updateInstallButtons() { installButtons.forEach(b=>{b.textContent=standalone()?"已安装":"安装 App";b.disabled=standalone();}); }
  function openInstructions() {
    const isApple=/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
    const isAndroid=/Android/i.test(navigator.userAgent);
    $("installInstructions").textContent=isApple?"在 Safari 打开本网站 → 点分享图标 → 添加到主屏幕 → 如出现「作为网页 App 打开」，保持开启 → 添加。":isAndroid?"用 Chrome 打开本网站 → 点右上角 ⋮ → 安装应用或添加到主屏幕 → 确认。":"手机安装：iPhone 用 Safari 的分享菜单「添加到主屏幕」；Android 用 Chrome 的 ⋮ 菜单「安装应用」或「添加到主屏幕」。电脑也可检查浏览器地址栏的安装按钮。";
    const dialog=$("installDialog");
    if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
  }
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;updateInstallButtons()});
  window.addEventListener("appinstalled",()=>{installPrompt=null;updateInstallButtons();toast("已安装到设备")});
  for(const button of installButtons)button.addEventListener("click",async()=>{
    if(standalone())return;
    if(!installPrompt){openInstructions();return;}
    const prompt=installPrompt;installPrompt=null;
    try{await prompt.prompt();await prompt.userChoice;}catch{openInstructions()}updateInstallButtons();
  });
  $("closeInstall").addEventListener("click",()=>{const dialog=$("installDialog");if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open")});
  updateInstallButtons();
  function showStatus(message) {
    for(const node of [$("fullStatus"),$("elderStatus")]){
      node.textContent=message|| (cacheReady?(navigator.onLine?"✓ 离线内容已准备完成":"离线中 · 正在使用保存内容"):(navigator.onLine?"正在准备离线内容…":"离线 · 尚未确认内容完整"));
      node.dataset.ready=cacheReady?"yes":"no";
      node.dataset.offline=navigator.onLine?"no":"yes";
    }
  }
  async function verifyCache() {
    const active=registration?.active;
    if(!active){showStatus();return;}
    await new Promise(resolve=>{
      const channel=new MessageChannel();
      const timeout=setTimeout(()=>{channel.port1.close();showStatus("离线状态未确认，请联网重新打开");resolve()},6000);
      channel.port1.onmessage=event=>{clearTimeout(timeout);cacheReady=event.data?.ready===true;channel.port1.close();showStatus(cacheReady?undefined:"离线内容未完整，请联网重新打开");resolve()};
      active.postMessage({type:"OFFLINE_STATUS"},[channel.port2]);
    });
  }
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"})
      .then(async registered=>{registration=registered;await navigator.serviceWorker.ready;await verifyCache();})
      .catch(()=>showStatus("离线准备未成功，请联网重新打开"));
    navigator.serviceWorker.addEventListener("controllerchange",()=>verifyCache());
  }else{showStatus("当前浏览器不支持离线安装，请用 Safari 或 Chrome");}
  window.addEventListener("online",()=>verifyCache());
  window.addEventListener("offline",()=>showStatus());
  $("refreshApp").addEventListener("click",async()=>{
    if(!navigator.onLine){toast("请先连接网络");return;}
    if(registration){try{await registration.update()}catch{}}
    document.dispatchEvent(new Event("trip:sync"));
    location.reload();
  });
})();
