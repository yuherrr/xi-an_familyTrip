"use strict";
const DAYS=[
  {
    "d": "07",
    "week": "周日",
    "lunar": "初二",
    "tag": "旅行社 D1 · 上海中转",
    "title": "槟城出发 · 上海自由行 · 西安",
    "summary": "上海自由行，深夜抵达西安",
    "events": [
      [
        "00:05",
        "槟城机场起飞",
        "吉祥航空 HO1366；2月6日晚上到机场值机。"
      ],
      [
        "早上",
        "抵达上海浦东机场",
        "入境、安排寄存行李后前往市区。"
      ],
      [
        "早上",
        "外滩",
        "上海自主游览。"
      ],
      [
        "中午",
        "南京东路 · 午餐",
        "自行安排午餐。"
      ],
      [
        "下午",
        "豫园 · 城隍庙",
        "上海自主游览。"
      ],
      [
        "下午",
        "返回浦东机场",
        "取行李、办理值机与安检。"
      ],
      [
        "晚上",
        "上海飞西安",
        "吉祥航空 HO1235。"
      ],
      [
        "23:55",
        "抵达西安 · 专车接机",
        "前往酒店入住，入住时间跨至2月8日凌晨。"
      ]
    ],
    "meal": "上海餐饮自理",
    "stay": "西安",
    "note": "深夜抵达后直接休息；上海自由行需优先配合航班。"
  },
  {
    "d": "08",
    "week": "周一",
    "lunar": "初三",
    "tag": "旅行社 D2",
    "title": "昆明池 · 华清宫 · 大唐不夜城",
    "summary": "昆明池、小雁塔、西安博物院、华清宫、大雁塔、不夜城",
    "events": [
      [
        "早上",
        "早餐 · 昆明池",
        "游览昆明池。"
      ],
      [
        "早上",
        "小雁塔 · 西安博物院",
        "参观古塔及国家一级博物馆。"
      ],
      [
        "中午",
        "团餐",
        "旅行社安排中餐。"
      ],
      [
        "下午",
        "华清宫",
        "参观唐文化标志景区。"
      ],
      [
        "晚上",
        "大雁塔广场音乐喷泉",
        "游览大雁塔北广场。"
      ],
      [
        "晚上",
        "大唐不夜城",
        "欣赏夜景，晚餐自理。"
      ]
    ],
    "meal": "早餐 + 中餐",
    "stay": "西安",
    "note": "当天景点较多，穿好防寒衣物并留意集合安排。"
  },
  {
    "d": "09",
    "week": "周二",
    "lunar": "初四",
    "tag": "旅行社 D3",
    "title": "大兴善寺 · 明城墙 · 驼铃传奇",
    "summary": "古寺、城墙与演出",
    "events": [
      [
        "早上",
        "早餐 · 大兴善寺",
        "参观历史悠久的佛寺。"
      ],
      [
        "中午",
        "团餐",
        "旅行社安排中餐。"
      ],
      [
        "下午",
        "西安明城墙",
        "登城游览、散步拍照。"
      ],
      [
        "晚上",
        "驼铃传奇演出",
        "欣赏沉浸式演出。"
      ],
      [
        "晚上",
        "晚餐 · 回酒店",
        "自行用餐，返回酒店休息。"
      ]
    ],
    "meal": "早餐 + 中餐",
    "stay": "西安",
    "note": "城墙风大，注意防风保暖。"
  },
  {
    "d": "10",
    "week": "周三",
    "lunar": "初五",
    "tag": "旅行社 D4",
    "title": "兵马俑 · 回民街",
    "summary": "世界文化遗产与西安市区",
    "events": [
      [
        "早上",
        "早餐 · 秦始皇陵兵马俑博物馆",
        "参观兵马俑展坑，聆听历史讲解。"
      ],
      [
        "中午",
        "团餐",
        "旅行社安排中餐。"
      ],
      [
        "下午",
        "返回西安市区 · 回民街",
        "自由游览、购买伴手礼。"
      ],
      [
        "晚上",
        "晚餐 · 回酒店",
        "自行用餐，返回酒店休息。"
      ]
    ],
    "meal": "早餐 + 中餐",
    "stay": "西安",
    "note": "携带护照原件，留意团车集合地点。"
  },
  {
    "d": "11",
    "week": "周四",
    "lunar": "初六",
    "tag": "旅行社 D5 · 自由活动",
    "title": "陕西历史博物馆 · 自由活动",
    "summary": "早上自行参观博物馆，下午自由活动",
    "events": [
      [
        "早上",
        "早餐 · 陕西历史博物馆",
        "自行参观，提前办理实名预约。"
      ],
      [
        "中午",
        "午餐",
        "自行用餐。"
      ],
      [
        "下午",
        "西安市区自由活动",
        "可自行安排洒金桥小吃街。"
      ],
      [
        "晚上",
        "晚餐 · 自由活动",
        "大唐芙蓉园为自由活动备选，随后回酒店。"
      ]
    ],
    "meal": "早餐；午晚餐自理",
    "stay": "西安（额外一晚）",
    "note": "旅行社5天行程结束，当天不安排送机；返程航班为2月12日晚。"
  },
  {
    "d": "12",
    "week": "周五",
    "lunar": "初七",
    "tag": "返程 · 深圳中转",
    "title": "西安出发 · 深圳中转",
    "summary": "退房、前往机场，20:10飞深圳",
    "events": [
      [
        "早上",
        "早餐 · 整理行李",
        "自行安排早餐，办理退房。"
      ],
      [
        "中午",
        "午餐",
        "自行用餐。"
      ],
      [
        "下午",
        "前往西安咸阳机场",
        "办理值机、托运与安检。"
      ],
      [
        "20:10",
        "西安起飞",
        "深圳航空 ZH9208。"
      ],
      [
        "晚上",
        "抵达深圳 · 过夜中转",
        "按联程要求办理中转手续。"
      ]
    ],
    "meal": "自理",
    "stay": "深圳中转过夜",
    "note": "出发前准备好护照、客票，并安排返程接送。"
  },
  {
    "d": "13",
    "week": "周六",
    "lunar": "初八",
    "tag": "返抵马来西亚",
    "title": "深圳 · 槟城 · 回家",
    "summary": "12:25抵达槟城",
    "events": [
      [
        "早上",
        "深圳机场 · 转机手续",
        "办理国际段登机及安检手续。"
      ],
      [
        "早上",
        "深圳飞槟城",
        "深圳航空 ZH335。"
      ],
      [
        "12:25",
        "抵达槟城机场",
        "取行李，平安回家。"
      ]
    ],
    "meal": "自理 / 航司安排",
    "stay": "回家",
    "note": "检查护照和随身物品。"
  }
];
const checklistGroups=[
 {name:"证件与机票",items:["4人护照原件与有效期","纸本/离线电子机票与团单","确认各分段机场及航站楼","旅行社接送司机联系方式","安排2月7日深夜入住及2月11日续住","旅游保险及紧急联系人"]},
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
