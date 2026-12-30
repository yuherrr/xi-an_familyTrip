"use strict";
const DAYS=[
 {d:"07",week:"周日",lunar:"初二",tag:"上海中转",title:"槟城出发 · 上海一日游 · 西安",summary:"国际航班 → 上海市区 → 晚班机到西安",events:[
 ["00:05","槟城机场起飞","吉祥航空 HO1366；请在2月6日（星期六）晚完成值机。"],
 ["清晨","抵达上海浦东机场","入境、确认转机和行李是否需要提取；寄存行李后再出机场。准确到达时间以机票分段客票为准。"],
 ["上午","滴滴进上海市区 · 早餐","叫6座车或按乘客与行李数安排车辆。建议先外滩散步，拍黄浦江和陆家嘴全景。"],
 ["中午","南京东路 · 午餐","步行或短距离乘车，尝小笼包、生煎包；找室内餐厅休息，避免过度疲劳。"],
 ["下午","豫园 / 城隍庙（可选）","如客流和时间允许再去，遇拥堵直接取消，优先保证回机场。"],
 ["16:30","返回浦东机场（建议最晚）","预留春节拥堵、取行李、国内段值机及安检。目标约18:00回到机场。"],
 ["约21:05","飞往西安","HO1235，分段时刻供参考，实际以电子客票为准。"],
 ["23:55","抵达西安咸阳机场","旅行社专车接机；下机、取行李后预计已进入2月8日。直接回酒店休息。"]
 ],meal:"自理",stay:"西安（凌晨入住）",note:"上海不安排收费景点的硬性预约；先确认机场和行李。如前段延误，缩短或取消市区游玩。"},
 {d:"08",week:"周一",lunar:"初三",tag:"旅行社 D1",title:"接机入住 · 自由活动",summary:"深夜抵达后休息，轻松适应冬季",events:[
 ["凌晨","接机 · 酒店入住","旅行社专车接到酒店，核对司机及住宿信息；以航班实际到达和旅行社安排为准。"],
 ["上午","睡到自然醒","用早餐或早午餐，为家人补足睡眠。"],
 ["下午","回民街 / 洒金桥（可选）","若天气与体力允许，随意走走、尝小吃；D4还有回民街，今天不必赶。"],
 ["晚间","大唐芙蓉园（可选）","如有余力可欣赏唐文化园林和春节灯饰；门票、活动和开放时间另核对。或早点回酒店。"]
 ],meal:"按团单未注明／自理待确认",stay:"西安",note:"团单D1是接机日。暂以8日作为D1日程，7日晚房间与5天4晚的计价方式请向旅行社核实。"},
 {d:"09",week:"周二",lunar:"初四",tag:"旅行社 D2",title:"昆明池 · 唐风古都 · 大唐不夜城",summary:"昆明池、小雁塔、西安博物院、华清宫、大雁塔、不夜城",events:[
 ["早餐后","昆明池","欣赏开阔水景与历史文化景观。冬季户外风大，注意保暖。"],
 ["上午","小雁塔 · 西安博物院","了解西安历史、古建筑与馆藏。博物院通常周二闭馆，节假日另有安排，必须核实当日开放。"],
 ["中午","团餐","根据旅行社安排用中餐，尽量坐下休息。"],
 ["下午","华清宫","前往临潼，参观唐代皇家园林与温泉历史景区。"],
 ["傍晚","大雁塔广场","观看音乐喷泉（以实际公示场次为准），拍摄大雁塔。"],
 ["夜间","大唐不夜城","感受灯火、新春氛围和街头演艺；人多时提早撤离，晚餐自理。"]
 ],meal:"早餐 + 中餐",stay:"西安",note:"这天跨多个区域，交通和观光相当密集。请旅行社确认车程、门票、各景点实际顺序及春节开放；若赶不上喷泉，以家人休息为先。"},
 {d:"10",week:"周三",lunar:"初五",tag:"旅行社 D3",title:"大兴善寺 · 明城墙 · 驼铃传奇",summary:"古寺、城墙与沉浸式演出",events:[
 ["上午","大兴善寺","游览历史悠久的佛寺，尊重寺院礼仪；春节香客较多。"],
 ["中午","团餐","按旅行社安排。"],
 ["下午","西安明城墙","建议选永宁门附近登城（以旅行社路线为准），散步拍照即可，不强求骑行。"],
 ["演出时段","驼铃传奇演出","由旅行社确认演出地点、场次与票种；请提前到场，按家人体力安排活动。"],
 ["晚间","晚餐 · 回酒店","晚餐自理，整理第二天的证件和保暖衣物。"]
 ],meal:"早餐 + 中餐",stay:"西安",note:"城墙风大，应穿防风羽绒服、手套及围巾；演出具体场次不预设。"},
 {d:"11",week:"周四",lunar:"初六",tag:"旅行社 D4",title:"秦始皇兵马俑 · 回民街",summary:"世界文化遗产与西安地道美食",events:[
 ["早餐后","前往临潼","按旅行社专车集合时间出发。春节人流较多，携带护照原件。"],
 ["上午","秦始皇帝陵博物院 · 兵马俑","参观兵马俑展坑，聆听历史讲解；参观丽山园是否包含须确认。"],
 ["中午","团餐","适当休息，补充热饮。"],
 ["下午","返回西安市区","根据团车和交通安排，避免自行脱队。"],
 ["傍晚","回民街","品尝肉夹馍、羊肉泡馍、油泼面等，购买适量伴手礼。"],
 ["晚上","收拾行李","回程只有4件托运行李额度，分配每人重量。"]
 ],meal:"早餐 + 中餐",stay:"西安",note:"兵马俑实行实名预约，旅行社应提前协助护照购票；具体门票、馆区、讲解以合同为准。"},
 {d:"12",week:"周五",lunar:"初七",tag:"旅行社 D5",title:"自由休息 · 西安送机",summary:"办理退房 · 专车送机 · 深圳中转",events:[
 ["上午","睡到自然醒 · 早餐","检查证件、分配伴手礼，按酒店退房时间办理退房。"],
 ["中午","轻松补给","如时间充足，可在酒店附近就餐、购物，不安排远程景点。"],
 ["16:00左右","建议出发去西安机场","与旅行社确认送机时间，春节路况较难预测，预留充足时间。"],
 ["20:10","西安起飞","深圳航空 ZH9208，前往深圳过夜中转。"],
 ["约23:00","抵达深圳（分段参考）","确认是否可直挂行李，是否需提取、过夜酒店或机场休息；第二天早班航班需留足值机时间。"]
 ],meal:"早餐",stay:"深圳过夜中转（待确认）",note:"送机时间须由旅行社与家人确认，机票最终规定优先。不要将深圳过夜住宿视为已包含。"},
 {d:"13",week:"周六",lunar:"初八",tag:"返抵马来西亚",title:"深圳 · 槟城 · 回家",summary:"深圳早班机，12:25抵达槟城",events:[
 ["清晨","转机及值机","如需重新值机，提前到机场；检查国际段安检及出境要求。"],
 ["约08:25","深圳飞槟城","深圳航空 ZH335，分段出发时间以电子客票为准。"],
 ["12:25","抵达槟城机场","全家检查行李与随身物品，平安回家。"]
 ],meal:"自理 / 航司安排",stay:"回家",note:"航班确认单显示13日12:25抵达槟城。"}
];
const checklistGroups=[
 {name:"证件与机票",items:["4人护照原件与有效期","纸本/离线电子机票与团单","确认各分段机场及航站楼","旅行社接送司机联系方式","7日晚房间与额外一晚确认","旅游保险及紧急联系人"]},
 {name:"交通及票务",items:["上海机场行李直挂 / 寄存确认","预约兵马俑等实名门票","旅行社确认华清宫及演出票","博物院春节开放日核实","深圳中转住宿及行李安排","确认4人返程行李额度"]},
 {name:"冬季衣物（每人）",items:["厚羽绒服 × 1","保暖内衣 × 3","毛衣或抓绒 × 2–3","保暖打底裤 × 2","加绒裤 × 1–2","厚袜 × 4–5","防滑舒适鞋、围巾、手套、帽"]},
 {name:"支付与手机",items:["支付宝 / 微信支付绑卡","滴滴打车可正常使用","中国漫游 / eSIM","高德地图或百度地图","少量人民币现金","充电器与合规充电宝"]},
 {name:"个人护理",items:["润唇膏、保湿霜及防晒","洗漱用品、纸巾","个人长期处方药及相关资料","备用眼镜 / 隐形眼镜护理用品","保温水瓶、暖宝宝","口罩和保湿眼部用品"]},
 {name:"出发前最后确认",items:["2月1日起查看上海及西安天气","2月6日确认航班和交通","通知酒店及司机深夜到达","检查团费包含项目","把集合地点转发给全家","整理行李并预留回程容量"]}
];
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{const raw=localStorage.getItem("changan2027-demo:"+key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem("changan2027-demo:"+key,JSON.stringify(value));return true}catch{return false}};
const esc=s=>String(s).replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
let toastTimer;
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2000)}
const localTripDate=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).reduce((x,p)=>(x[p.type]=p.value,x),{});
let selectedDayIndex=localTripDate.year==="2027"&&localTripDate.month==="02"?Math.max(0,DAYS.findIndex(d=>d.d===localTripDate.day)):0,showAllDays=false;
function selectDayView(){
 document.querySelectorAll(".day-tab").forEach((b,i)=>{b.classList.toggle("active",i===selectedDayIndex);b.setAttribute("aria-pressed",String(i===selectedDayIndex))});
 document.querySelectorAll(".day-card").forEach((d,i)=>{d.hidden=!showAllDays&&i!==selectedDayIndex});
 $("expandAll").textContent=showAllDays?"仅看所选日期":"查看全部日期";
}
function renderDays(){
 $("dayTabs").innerHTML=DAYS.map((d,i)=>'<button class="day-tab" data-day="'+i+'"><small>'+esc(d.week)+'</small><b>'+esc(d.d)+'日</b></button>').join("");
 $("days").innerHTML=DAYS.map((d,i)=>'<article class="day-card" id="day-'+i+'"><header class="day-header"><div class="day-title"><span class="badge">'+esc(d.tag)+' · 2月'+esc(d.d)+'日</span><h3>'+esc(d.title)+'</h3></div></header><div class="day-content"><ul class="timeline">'+d.events.map(e=>'<li><time>'+esc(e[0])+'</time><section><details class="event-fold"><summary>'+esc(e[1])+'</summary><p>'+esc(e[2])+'</p></details></section></li>').join("")+'</ul><div class="meals"><span>用餐：'+esc(d.meal)+'</span><span>住宿：'+esc(d.stay)+'</span></div><details class="day-note info-fold"><summary>注意事项</summary><p>'+esc(d.note)+'</p></details></div></article>').join("");
 document.querySelectorAll(".day-tab").forEach(b=>b.addEventListener("click",()=>{selectedDayIndex=Number(b.dataset.day);showAllDays=false;selectDayView()}));
 $("expandAll").onclick=()=>{showAllDays=!showAllDays;selectDayView()};
 selectDayView();
}

renderDays();
$("printApp").addEventListener("click",()=>window.print());
const daysUntil=Math.ceil((new Date("2027-02-07T00:05:00+08:00").getTime()-Date.now())/86400000);$("countdown").textContent=daysUntil>0?daysUntil+" 天":daysUntil>=-6?"旅程中":"旅行结束";
let packed=read("packed",{});if(!packed||typeof packed!=="object")packed={};
function renderChecklist(){
 $("checklist").innerHTML=checklistGroups.map((g,i)=>'<details class="check-group info-fold"><summary><span>'+esc(g.name)+'</span><small data-check-count="' + i + '"></small></summary>'+g.items.map((item,j)=>{const key=i+"-"+j;return '<label><input type="checkbox" data-key="'+key+'" '+(packed[key]?"checked":"")+'><span>'+item+'</span></label>'}).join("")+'</details>').join("");
 document.querySelectorAll("#checklist input").forEach(c=>c.addEventListener("change",()=>{packed[c.dataset.key]=c.checked;write("packed",packed);updateProgress()}));updateProgress();
}
function updateProgress(){const checks=[...document.querySelectorAll("#checklist input")],done=checks.filter(x=>x.checked).length,total=checks.length;$("progressText").textContent=done+"/"+total+" 已完成";$("progressBar").style.width=(100*done/total)+"%";document.querySelectorAll("[data-check-count]").forEach(n=>{const all=[...n.closest(".check-group").querySelectorAll("input")];n.textContent=all.filter(x=>x.checked).length+"/"+all.length})}
$("resetChecks").addEventListener("click",()=>{if(confirm("确定清除本设备记录的勾选进度吗？")){packed={};write("packed",packed);renderChecklist()}});
renderChecklist();
const defaults=[{name:"往返机票",currency:"MYR",amount:0},{name:"旅行社团费",currency:"MYR",amount:0},{name:"额外住宿",currency:"CNY",amount:0},{name:"上海滴滴及寄存",currency:"CNY",amount:0},{name:"自理餐饮",currency:"CNY",amount:0},{name:"景点/演出（未含部分）",currency:"CNY",amount:0},{name:"购物及其他",currency:"CNY",amount:0}];
let budgets=read("budgets",defaults);if(!Array.isArray(budgets)||!budgets.length)budgets=defaults;
function format(value,currency){return (currency==="MYR"?"RM ":"¥ ")+value.toLocaleString("en-MY",{maximumFractionDigits:2})}
function updateBudget(){let totals={MYR:0,CNY:0};for(const x of budgets){const c=x.currency==="CNY"?"CNY":"MYR";totals[c]+=Math.max(0,Number(x.amount)||0)}$("myrTotal").textContent=format(totals.MYR,"MYR");$("cnyTotal").textContent=format(totals.CNY,"CNY");$("perMyr").textContent=format(totals.MYR/4,"MYR");$("perCny").textContent=format(totals.CNY/4,"CNY");write("budgets",budgets)}
function renderBudget(){
 $("budgetRows").innerHTML=budgets.map((b,i)=>'<div class="budget-row" data-row="'+i+'">'+(b.custom?'<input aria-label="费用名称" data-prop="name" value="'+esc(b.name)+'">':'<span>'+esc(b.name)+'</span>')+'<select aria-label="'+esc(b.name)+' 币种" data-prop="currency" '+(b.fixed?"disabled":"")+'><option value="MYR" '+(b.currency==="MYR"?"selected":"")+'>RM</option><option value="CNY" '+(b.currency==="CNY"?"selected":"")+'>CNY</option></select><input aria-label="'+esc(b.name)+' 金额" data-prop="amount" type="number" min="0" step="0.01" value="'+(Number(b.amount)||0)+'" '+(b.fixed?"readonly":"")+'>'+(b.custom?'<button aria-label="删除费用" data-remove="'+i+'">×</button>':'<span></span>')+'</div>').join("");
 document.querySelectorAll(".budget-row [data-prop]").forEach(e=>e.addEventListener("input",()=>{const i=Number(e.closest(".budget-row").dataset.row);const p=e.dataset.prop;budgets[i][p]=p==="amount"?Math.max(0,Number(e.value)||0):e.value;updateBudget()}));
 document.querySelectorAll("[data-remove]").forEach(e=>e.addEventListener("click",()=>{budgets.splice(Number(e.dataset.remove),1);renderBudget()}));updateBudget();
}
$("addBudget").addEventListener("click",()=>{budgets.push({name:"自定义费用",currency:"CNY",amount:0,custom:true});renderBudget();document.querySelector(".budget-row:last-child input").focus()});
renderBudget();
for(const key of ["hotel","notes"]){$(key).value=read(key,"");$(key).addEventListener("input",()=>{const success=write(key,$(key).value);$("saveStatus").textContent=success?"已保存到本设备":"浏览器未能保存，请手动记录"})}
$("copyHotel").addEventListener("click",async()=>{const v=$("hotel").value.trim();if(!v){toast("请先填写酒店信息");$("hotel").focus();return}try{await navigator.clipboard.writeText(v);toast("已复制酒店信息")}catch{$("hotel").select();toast("已选中文字，请手动复制")}});
let priorPrint=[];
window.addEventListener("beforeprint",()=>{priorPrint=[...document.querySelectorAll("#top details,#days .day-card")].map(d=>[d,d.open,d.hidden]);document.querySelectorAll("#top details,#days .day-card").forEach(d=>{d.open=true;d.hidden=false})});
window.addEventListener("afterprint",()=>{for(const [d,open,hidden] of priorPrint){d.open=open;d.hidden=hidden}});
