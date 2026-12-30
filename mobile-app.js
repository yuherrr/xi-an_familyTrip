"use strict";
(() => {
 const api=window.TripApp;if(!api)return;
 const $=id=>document.getElementById(id);
 const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 const categories={winter:"冬装采购",transport:"交通",food:"餐饮",hotel:"住宿",shopping:"购物",tickets:"景点门票",other:"其他"};
 const navIcons={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',itinerary:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h3m4 0h3m-10 4h3"/>',transport:'<path d="M17 19H7m-3-5V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 14h16v3H4zM7 10h10M7 17v3m10-3v3"/>',prepare:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 10l1 1 2-2m2 1h3m-8 6 1 1 2-2m2 1h3"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8V5l15-3v3m3 7h-6a2 2 0 0 0 0 4h6"/>',profile:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',};
 const nav=mk("nav","app-tabbar");nav.setAttribute("aria-label","App 底部导航");document.body.append(nav);
 const content=document.querySelector("#top .content");
 const ledger=mk("section","app-page");ledger.id="personalLedger";ledger.hidden=true;ledger.setAttribute("aria-labelledby","ledgerTitle");
 ledger.innerHTML='<div class="app-page-head"><div><h2 id="ledgerTitle">我的消费账本</h2><small>私人记录 · 仅本人账号可访问</small></div><button id="ledgerSettings" class="ledger-btn secondary">预算设置</button></div><div id="ledgerDashboard"></div><div class="ledger-toolbar"><h3>消费清单</h3><select id="ledgerFilter" aria-label="按消费类别筛选"><option value="all">全部类别</option></select><button id="ledgerReload" class="ledger-btn secondary">同步</button><button id="ledgerAdd" class="ledger-btn">＋ 记一笔</button></div><p id="ledgerStatus" class="ledger-status" role="status" aria-live="polite"></p><div id="ledgerRows" class="ledger-list"></div>';
 content.append(ledger);
 for(const [value,label] of Object.entries(categories)){$("ledgerFilter").append(new Option(label,value))}
 const profile=mk("section","app-page");profile.id="appProfile";profile.hidden=true;
 profile.innerHTML='<div class="app-page-head"><div><h2>我的旅行</h2><small id="appAccountLabel"></small></div></div><div class="profile-group"><h3>家庭与资料</h3><div id="profileStatus"></div><button class="profile-row" id="appAccount"><span>家庭共享 / 管理后台</span><span aria-hidden="true">›</span></button><button class="profile-row" id="appHub" hidden><span>资料收集中心</span><span aria-hidden="true">›</span></button><button class="profile-row" id="appPersonalWallet" hidden><span>私人消费账本</span><span aria-hidden="true">›</span></button><button class="profile-row" id="appFamilyBudget"><span>家庭预算</span><span aria-hidden="true">›</span></button></div><div class="profile-group"><h3>设置与帮助</h3><button class="profile-row" id="appContacts"><span>紧急联系</span><span aria-hidden="true">›</span></button><button class="profile-row" id="appElder"><span>切换长辈模式</span><span aria-hidden="true">›</span></button><button class="profile-row" id="appInstall"><span>安装到手机桌面</span><span aria-hidden="true">›</span></button><button class="profile-row" id="appPrint"><span>打印行程</span><span aria-hidden="true">›</span></button></div>';

 content.append(profile);
 $('profileStatus').append($('fullFamilyBanner'),$('fullStatus'));profile.append(document.querySelector('#top .sources'));
 const modal=mk("dialog","ledger-modal");modal.id="ledgerEdit";
 modal.innerHTML='<form id="ledgerForm"><h3 id="ledgerEditTitle">添加消费</h3><label>项目名称<input id="ledgerName" maxlength="160" required placeholder="例如：保暖袜"></label><div class="ledger-form-row"><label>类别<select id="ledgerCategory"></select></label><label>币种<select id="ledgerCurrency"><option value="MYR">马币 MYR</option><option value="CNY">人民币 CNY</option></select></label></div><div class="ledger-form-row"><label>预计金额<input id="ledgerPlanned" type="number" inputmode="decimal" min="0" max="9999999999" step="0.01" required value="0"></label><label>实付金额（未买留空）<input id="ledgerActual" type="number" inputmode="decimal" min="0" max="9999999999" step="0.01" placeholder="未付款"></label></div><label>付款日期（可选）<input id="ledgerDate" type="date"></label><label>备注<textarea id="ledgerNote" maxlength="1000" rows="2"></textarea></label><p id="ledgerFormStatus" class="ledger-status" role="status"></p><div class="ledger-actions"><button class="ledger-btn secondary" id="ledgerCancel" type="button">取消</button><button class="ledger-btn danger" id="ledgerDelete" type="button" hidden>删除</button><button class="ledger-btn" id="ledgerSave" type="submit">保存</button></div></form>';
 document.body.append(modal);
 for(const [value,label] of Object.entries(categories))$("ledgerCategory").append(new Option(label,value));
 const settingsDialog=mk("dialog","ledger-modal");settingsDialog.id="ledgerSettingsDialog";
 settingsDialog.innerHTML='<form id="ledgerSettingsForm"><h3>预算设置</h3><label>冬装预算上限（RM）<input id="ledgerLimit" type="number" min="0" max="9999999999" step="0.01" inputmode="decimal" required></label><label>每 1 CNY = 多少 MYR（可选）<input id="ledgerRate" type="number" min="0.000001" max="100" step="0.000001" inputmode="decimal" placeholder="手动填写汇率"></label><p class="ledger-status" id="ledgerSettingsStatus" role="status"></p><div class="ledger-actions"><button class="ledger-btn secondary" id="ledgerSettingsCancel" type="button">取消</button><button class="ledger-btn" type="submit">保存设置</button></div></form>';
 document.body.append(settingsDialog);
 let currentTab="home", rows=[],settings=null,editing=null,generation=0,loading=false,ready=false,admin=api.getAdmin();
 const money=(amount,currency="MYR")=>(currency==="MYR"?"RM ":"¥ ")+Number(amount||0).toLocaleString("en-MY",{minimumFractionDigits:2,maximumFractionDigits:2});
 const cents=(x)=>Math.round(Number(x||0)*100);
 const sum=(arr,key)=>arr.reduce((n,x)=>n+cents(x[key]),0)/100;
 const paid=x=>x.paid!==null&&x.paid!==undefined;
 function status(msg,error=false){$("ledgerStatus").textContent=msg;$("ledgerStatus").classList.toggle("error",error)}
 function setTab(tab){currentTab=tab;document.body.dataset.appTab=tab;renderNav()}
 function renderNav(){
   const items=[["home","首页"],["itinerary","行程"],["transport","交通"],["prepare","准备"],["profile","我的"]];
   nav.replaceChildren(...items.map(([id,label])=>{const b=mk("button",(id===currentTab||(id==="profile"&&["budget","contacts","wallet"].includes(currentTab)))?"active":"");b.type="button";b.dataset.appTab=id;b.setAttribute("aria-current",(id===currentTab||(id==="profile"&&["budget","contacts","wallet"].includes(currentTab)))?"page":"false");b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+navIcons[id]+'</svg>';b.append(mk("span","",label));b.addEventListener("click",()=>navigate(id));return b}));
 }
 function clearSensitive(){generation++;ready=false;loading=false;rows=[];settings=null;editing=null;
  if(modal.open)modal.close();if(settingsDialog.open)settingsDialog.close();$("ledgerForm").reset();$("ledgerSettingsForm").reset();$("ledgerRows").replaceChildren();$("ledgerDashboard").replaceChildren();$("ledgerStatus").textContent="";$("ledgerFormStatus").textContent="";$("ledgerSettingsStatus").textContent="";$("ledgerEditTitle").textContent="添加消费";$("ledgerAdd").disabled=true;$("ledgerSettings").disabled=true;}
 function closePrivate(){ledger.hidden=true;profile.hidden=true;if(currentTab==="wallet")clearSensitive()}
 function full(){if(document.body.dataset.mode==="elder")$("fullMode").click()}
 function navigate(tab){
  if(tab==="wallet"&&!api.getAdmin()){api.openAccount();return}
  if(document.body.dataset.mode==="elder"&&["home","itinerary","prepare"].includes(tab)){
    closePrivate();setTab(tab);const target=tab==="home"?$("elderView"):tab==="itinerary"?$("elderItinerary"):$("elderClothes");target.scrollIntoView({behavior:"smooth",block:"start"});return;
  }
  full();
  if(tab==="wallet"||tab==="profile"){
    closePrivate();api.showPage("home",false);setTab(tab);
    if(tab==="wallet"){ledger.hidden=false;status("正在连接私人账本…");loadLedger()}
    else{profile.hidden=false;renderAccount()}
    window.scrollTo({top:0,behavior:"instant"});return;
  }
  closePrivate();const page={home:"home",itinerary:"itinerary",transport:"flights",prepare:"prepare",budget:"budget",contacts:"contacts"}[tab]||"home";
  api.showPage(page,false);setTab(tab);window.scrollTo({top:0,behavior:"instant"});
 }
 document.addEventListener("trip:page",e=>{closePrivate();const p=e.detail;setTab(p==="home"?"home":p==="itinerary"?"itinerary":p==="prepare"?"prepare":p==="flights"?"transport":p)});
 document.addEventListener("trip:mode",()=>{closePrivate();setTab("home");if(document.body.dataset.mode==="full")api.showPage("home",false)});
 function renderAccount(){const mode=api.getAccount();$("appAccountLabel").textContent=mode==="admin"?"管理员账户":mode==="family"?"家庭成员 · 只读":"公开预览 · 尚未登录";$("appPersonalWallet").hidden=!admin;$("appHub").hidden=!admin;$("homeWallet").hidden=!admin;}
 document.addEventListener("trip:account",()=>{const next=api.getAdmin();if(next!==admin){admin=next;if(!admin){clearSensitive();if(currentTab==="wallet")navigate("profile")}renderNav()}renderAccount()});
 $("appAccount").onclick=()=>api.openAccount();$("appPersonalWallet").onclick=()=>navigate("wallet");
 $("appFamilyBudget").onclick=()=>navigate("budget");$("appContacts").onclick=()=>navigate("contacts");$("appHub").onclick=()=>api.openHub();$("appPrint").onclick=()=>{navigate("itinerary");$("printApp").click()};
 document.querySelectorAll("[data-trip-go]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();const page=b.dataset.tripGo;if(page==="account")api.openAccount();else navigate(page)}));
 $("appElder").onclick=()=>{$("elderMode").click();window.scrollTo(0,0)};$("appInstall").onclick=()=>$("fullInstall").click();
 function metric(label,value,negative=false){const d=mk("div");d.append(mk("small","",label),mk("strong",negative?"ledger-negative":"",value));return d}
 function render(){
  if(!ready||!settings)return;
  const winter=rows.filter(x=>x.category==="winter"&&x.currency==="MYR"), wPaid=sum(winter,"paid"),wPending=sum(winter.filter(x=>!paid(x)),"planned"),limit=Number(settings.winter_limit_myr),forecast=wPaid+wPending;
  const allMyr=sum(rows.filter(x=>x.currency==="MYR"),"paid"),allCny=sum(rows.filter(x=>x.currency==="CNY"),"paid");
  const rate=Number(settings.cny_to_myr||0), wCny=rows.filter(x=>x.category==="winter"&&x.currency==="CNY");
  const board=mk("div","ledger-summary");board.append(mk("h3","","冬装已消费（MYR）"),mk("div","ledger-paid",money(wPaid)));
  const progress=mk("div","ledger-progress"),bar=mk("i");bar.style.width=(limit>0?Math.min(100,wPaid/limit*100):0)+"%";progress.append(bar);board.append(progress);
  const split=mk("div","ledger-split");split.append(metric("冬装预算上限",money(limit)),metric("当前余额",money(limit-wPaid)));board.append(split);
  if(wCny.length)board.append(mk("small","","人民币冬装另计："+money(sum(wCny,"paid"),"CNY")));
  const kpi=mk("div","ledger-kpis");kpi.append(metric("冬装待购预计",money(wPending)),metric("冬装预计总消费",money(forecast),forecast>limit),metric("全部马币实付",money(allMyr)),metric("全部人民币实付",money(allCny,"CNY")));
  if(rate>0)kpi.append(metric("全部实付折算（手动汇率）",money(allMyr+allCny*rate)));
  $("ledgerDashboard").replaceChildren(board,kpi);
  const filtered=rows.filter(x=>$("ledgerFilter").value==="all"||x.category===$("ledgerFilter").value);
  $("ledgerRows").replaceChildren(...filtered.map(x=>{
   const b=mk("button","ledger-item");b.type="button";
   const mark=mk("span","ledger-mark"+(paid(x)?" paid":""),paid(x)?"✓":Number(x.planned)===0?"–":"○");mark.setAttribute("aria-hidden","true");
   const main=mk("span","ledger-main");main.append(mk("strong","",x.title),mk("small","",categories[x.category]+" · "+(paid(x)?"已付款":Number(x.planned)===0?"未安排":"待购买")+(x.expense_date?" · "+x.expense_date:"")));
   b.append(mark,main,mk("span","ledger-amount",money(paid(x)?x.paid:x.planned,x.currency)));b.onclick=()=>edit(x);return b;
  }));
  if(!filtered.length)$("ledgerRows").append(mk("p","ledger-panel","此类别暂无记录，点击「记一笔」添加。"));
  status("已同步 · "+rows.filter(paid).length+" / "+rows.length+" 项已付款");
 }
 async function loadLedger(){
  if(loading||!api.getAdmin()||currentTab!=="wallet")return;
  const gen=generation;loading=true;$("ledgerAdd").disabled=true;$("ledgerSettings").disabled=true;
  try{const [s,items]=await Promise.all([api.ledgerFetch("personal_budget_settings","GET","?select=winter_limit_myr,cny_to_myr"),api.ledgerFetch("personal_budget_items","GET","?select=id,title,category,currency,planned,paid,expense_date,note&order=created_at.asc,id.asc")]);
   if(gen!==generation||currentTab!=="wallet"||!api.getAdmin())return;
   if(!Array.isArray(s)||s.length!==1||!Array.isArray(items))throw new Error("此账号未开通私人账本。");
   settings=s[0];rows=items;ready=true;render();$("ledgerAdd").disabled=false;$("ledgerSettings").disabled=false;
  }catch(e){if(gen===generation)status(e.message||"无法同步，请检查网络后重新打开账本。",true)}
  finally{if(gen===generation)loading=false}
 }
 $("ledgerFilter").onchange=render;$("ledgerReload").onclick=()=>loadLedger();
 const dateToday=()=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kuala_Lumpur",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).reduce((a,x)=>(a[x.type]=x.value,a),{});return p.year+"-"+p.month+"-"+p.day};
 function edit(x){if(!ready||!api.getAdmin())return;editing=x?.id||null;$("ledgerForm").reset();
  $("ledgerEditTitle").textContent=x?"编辑消费":"添加消费";$("ledgerName").value=x?.title||"";$("ledgerCategory").value=x?.category||($("ledgerFilter").value==="all"?"winter":$("ledgerFilter").value);$("ledgerCurrency").value=x?.currency||"MYR";
  $("ledgerPlanned").value=x?.planned??0;$("ledgerActual").value=x?.paid??"";$("ledgerDate").value=x?.expense_date||"";$("ledgerNote").value=x?.note||"";$("ledgerDelete").hidden=!editing;$("ledgerFormStatus").textContent="";modal.showModal();
 }
 $("ledgerAdd").onclick=()=>edit(null);$("ledgerCancel").onclick=()=>modal.close();$("ledgerSettingsCancel").onclick=()=>settingsDialog.close();
 async function mutate(method,body){const gen=generation;const id=editing;const result=await api.ledgerFetch("personal_budget_items",method,id?"?id=eq."+encodeURIComponent(id):"",body);
  if(gen!==generation||currentTab!=="wallet")return;if(!Array.isArray(result)||result.length!==1)throw new Error("未完成保存，请刷新后重试。");modal.close();await loadLedger();
 }
 $("ledgerForm").onsubmit=async e=>{e.preventDefault();const b=$("ledgerSave");b.disabled=true;$("ledgerDelete").disabled=true;
  try{const value=$("ledgerActual").value;await mutate(editing?"PATCH":"POST",{title:$("ledgerName").value.trim(),category:$("ledgerCategory").value,currency:$("ledgerCurrency").value,planned:Number($("ledgerPlanned").value),paid:value===""?null:Number(value),expense_date:$("ledgerDate").value||(value===""?null:dateToday()),note:$("ledgerNote").value.trim()});}
  catch(e){$("ledgerFormStatus").textContent=e.message||"保存失败，请重试。"}finally{b.disabled=false;$("ledgerDelete").disabled=false}
 };
 $("ledgerDelete").onclick=async()=>{if(!editing||!confirm("删除这条私人消费记录？"))return;$("ledgerDelete").disabled=true;$("ledgerSave").disabled=true;try{await mutate("DELETE")}catch(e){$("ledgerFormStatus").textContent=e.message}finally{$("ledgerDelete").disabled=false;$("ledgerSave").disabled=false}};
 $("ledgerSettings").onclick=()=>{if(!settings)return;$("ledgerLimit").value=settings.winter_limit_myr;$("ledgerRate").value=settings.cny_to_myr??"";$("ledgerSettingsStatus").textContent="";settingsDialog.showModal()};
 $("ledgerSettingsForm").onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;const gen=generation;
  try{const rate=$("ledgerRate").value;const r=await api.ledgerFetch("personal_budget_settings","PATCH","?owner_id=not.is.null",{winter_limit_myr:Number($("ledgerLimit").value),cny_to_myr:rate===""?null:Number(rate)});if(gen!==generation||currentTab!=="wallet")return;if(!Array.isArray(r)||r.length!==1)throw new Error("预算未保存，请重试。");settingsDialog.close();await loadLedger()}
  catch(e){$("ledgerSettingsStatus").textContent=e.message}finally{b.disabled=false}
 };
 window.addEventListener("online",()=>{if(currentTab==="wallet")loadLedger()});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&currentTab==="wallet")loadLedger()});
 setTab("home");renderAccount();
})();
