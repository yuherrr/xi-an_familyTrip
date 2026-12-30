"use strict";
(() => {
  const config = window.TRIP_SUPABASE || {};
  const project = typeof config.url === "string" ? config.url.replace(/\/$/,"") : "";
  const key = typeof config.key === "string" ? config.key : "";
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project) && !!key && !key.startsWith("sb_secret_");
  const clone = value => JSON.parse(JSON.stringify(value));
  const publicDays=clone(DAYS);
  const keys={credential:"shared-v2-credential",snapshot:"shared-v2-snapshot"};
  const dialog=$("familyDialog");
  const savedCredential=read(keys.credential,null);
  let credential=configured&&savedCredential&&["family","admin"].includes(savedCredential.kind)?savedCredential:null;
  let snapshot=null, draft=null, dirty=false, currentDay=0, syncPromise=null, refreshPromise=null, inviteResult=null;
  let lastSuccess=0;
  const eventFields=["d","week","lunar","tag","title","summary","meal","stay","note"];
  const own = (obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
  function validData(data){
    if(!data||typeof data!=="object"||Array.isArray(data)||!["hotel","contact","notice"].every(k=>typeof data[k]==="string")||!own(data,"days"))return false;
    if(data.days===null)return true;
    return Array.isArray(data.days)&&data.days.length===publicDays.length&&data.days.every((d,i)=>
      d&&eventFields.every(k=>typeof d[k]==="string")&&d.d===publicDays[i].d&&
      Array.isArray(d.events)&&d.events.length<=100&&d.events.every(row=>Array.isArray(row)&&row.length===3&&row.every(x=>typeof x==="string")));
  }
  function validSnapshot(s){return s&&Number.isSafeInteger(s.revision)&&s.revision>=0&&typeof s.updated_at==="string"&&validData(s.data)}
  function store(k,v){return write(k,v)}
  function clear(k){try{localStorage.removeItem("changan2027-demo:"+k)}catch{}}
  function clearPrivate(){
    snapshot=null;draft=null;dirty=false;inviteResult=null;clear(keys.snapshot);
    DAYS.splice(0,DAYS.length,...clone(publicDays));renderDays();
    $("hotel").value=read("hotel","");$("hotel").readOnly=false;
    $("elderContact").value=read("elderContact","");$("elderContact").readOnly=false;
    document.querySelector('label[for="hotel"]').textContent="酒店信息（可填写）";
    document.querySelector('label[for="elderContact"]').textContent="家人及旅行社联系电话（仅存本机）";
    for(const n of [$("fullFamilyNotice"),$("elderFamilyNotice")]){n.textContent="";n.hidden=true}
    document.dispatchEvent(new Event("trip:data"));
    // Erase private details from admin form and DOM even if the dialog is open.
    for(const id of ["adminHotel","adminContact","adminNotice","adminTitle","adminSummary","adminMeal","adminStay","adminNote","adminInviteLink","adminDeviceLabel"])$(id).value="";
    $("adminEvents").replaceChildren();$("adminDeviceList").replaceChildren();$("adminInviteResult").hidden=true;
  }
  function forgetCredential(){
    credential=null;clear(keys.credential);clearPrivate();status("公开行程预览 · 未连接家庭");
    renderSection();
  }
  function shortTime(value){try{return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(value));}catch{return ""}}
  function status(message){
    for(const n of document.querySelectorAll("[data-family-status]")){n.textContent=message;n.closest(".family-banner").dataset.connected=snapshot?"yes":"no"}
    for(const b of document.querySelectorAll("[data-family-sync]"))b.hidden=!credential;
  }
  function say(message,error=false){
    $("familyDialogStatus").textContent=message;
    $("familyDialogStatus").dataset.error=error?"yes":"no";
  }
  function renderSection(){
    $("familySetup").hidden=configured;
    $("familyJoinArea").hidden=!configured||!!credential;
    $("familyReader").hidden=!credential||credential.kind!=="family";
    $("familyAdmin").hidden=!credential||credential.kind!=="admin"||!snapshot;
    if(credential?.kind==="admin"&&!snapshot)$("familyJoinArea").hidden=false;
    if(credential?.kind==="family")$("familyMemberInfo").textContent=snapshot?
      (snapshot.device_label||"家庭成员")+" · 资料版本 "+snapshot.revision+" · 更新 "+shortTime(snapshot.updated_at):"等待首次联网同步。";
    document.dispatchEvent(new Event("trip:account"));
    $("familyDialogTitle").textContent=credential?.kind==="admin"?"管理员后台":"家庭共享";
    $("familyDialogSubtitle").textContent=credential?"私人家庭资料 · 仅已授权设备可读":"专属行程 · 安全同步";
  }
  function applySnapshot(next, persist=true){
    if(!validSnapshot(next))throw new Error("服务器返回的数据格式无效。");
    const changed=!snapshot||snapshot.revision!==next.revision;
    snapshot=next;
    if(persist&&!store(keys.snapshot,next))say("浏览器无法储存共享资料；离线时可能不可用。",true);
    if(changed){
      DAYS.splice(0,DAYS.length,...clone(next.data.days||publicDays));renderDays();
      $("hotel").value=next.data.hotel;$("hotel").readOnly=true;
      $("elderContact").value=next.data.contact;$("elderContact").readOnly=true;
      document.querySelector('label[for="hotel"]').textContent="家庭共享酒店资料（管理员后台可编辑）";
      document.querySelector('label[for="elderContact"]').textContent="家庭共享联系人（只读）";
      for(const node of [$("fullFamilyNotice"),$("elderFamilyNotice")]){
        node.textContent=next.data.notice?"家庭通知 · "+next.data.notice:"";node.hidden=!next.data.notice;
      }
      document.dispatchEvent(new Event("trip:data"));
    }
    renderSection();
  }
  class APIError extends Error{constructor(message,status,code){super(message);this.status=status;this.code=code}}
  async function request(path,body,token){
    if(!configured)throw new Error("Supabase 尚未连接。");
    const controller=new AbortController();const t=setTimeout(()=>controller.abort(),12000);
    try{
      const headers={"Content-Type":"application/json",apikey:key};
      if(token)headers.Authorization="Bearer "+token;
      const result=await fetch(project+path,{method:"POST",headers,body:JSON.stringify(body),cache:"no-store",credentials:"omit",signal:controller.signal});
      let parsed=null;try{parsed=await result.json()}catch{}
      if(!result.ok)throw new APIError(parsed?.message||parsed?.msg||parsed?.error_description||"服务暂时无法使用",result.status,parsed?.code||parsed?.error_code);
      return parsed;
    }finally{clearTimeout(t)}
  }
  function rpc(name,body={},token){return request("/rest/v1/rpc/"+name,body,token)}
  function authSession(response){
    if(!response?.access_token||!response?.refresh_token||!response?.user?.id)throw new Error("未返回有效登录会话，请先完成邮箱验证。");
    return {kind:"admin",access_token:response.access_token,refresh_token:response.refresh_token,user_id:response.user.id,
      expires_at:response.expires_at||Math.floor(Date.now()/1000)+Number(response.expires_in||3600)};
  }
  async function adminAccess(force=false){
    if(credential?.kind!=="admin")throw new Error("请先登录管理员。");
    if(!force&&credential.expires_at>Date.now()/1000+60)return credential.access_token;
    if(!refreshPromise){
      const previous=credential;
      refreshPromise=(async()=>{
        const data=await request("/auth/v1/token?grant_type=refresh_token",{refresh_token:previous.refresh_token});
        if(credential!==previous)throw new Error("登录会话已改变");
        credential=authSession(data);store(keys.credential,credential);
        return credential.access_token;
      })().finally(()=>{refreshPromise=null});
    }
    return refreshPromise;
  }
  async function adminRPC(name,body={}){
    const token=await adminAccess();
    try{return await rpc(name,body,token)}
    catch(error){if(error.status===401&&credential?.kind==="admin")return rpc(name,body,await adminAccess(true));throw error}
  }
  function unauthorized(error){return error instanceof APIError&&(error.status===401||error.status===403||error.code==="42501"||["refresh_token_not_found","refresh_token_already_used","invalid_grant","session_not_found"].includes(error.code))}
  function syncedStatus(){
    if(snapshot)status("✓ 家庭资料已同步 · "+shortTime(lastSuccess||Date.now())+" · "+(credential?.kind==="admin"?"管理员":snapshot.device_label||"家庭成员"));
  }
  async function sync({manual=false}={}){
    if(!configured||!credential){if(manual)openDialog();return}
    if(syncPromise)return syncPromise;
    if(!navigator.onLine){
      status(snapshot?"离线 · 上次保存 "+shortTime(snapshot.updated_at):"离线 · 首次授权需要联网");
      if(manual)say("目前没有网络，使用上次保存的资料。",true);return;
    }
    const kind=credential.kind, identity=kind==="family"?credential.token:credential.user_id;
    syncPromise=(async()=>{
      try{
        const next=kind==="admin"?await adminRPC("trip_admin_get"):await rpc("trip_family_get",{p_token:identity});
        if(!credential||credential.kind!==kind||(kind==="family"?credential.token:credential.user_id)!==identity)return;
        lastSuccess=Date.now();const revision=snapshot?.revision;applySnapshot(next);
        if(kind==="admin"&&!dirty&&(!draft||revision!==next.revision))loadDraft();
        syncedStatus();if(manual)say("已同步最新资料。");
      }catch(err){
        if(unauthorized(err)){forgetCredential();say("授权已失效或被撤销，请重新登录或向管理员索取新邀请。",true);return}
        status(snapshot?"网络暂未连通 · 使用上次保存资料":"同步未完成 · 请检查网络");
        if(manual)say("暂时无法同步，已保留上次保存资料。请稍后再试。",true);
      }
    })().finally(()=>{syncPromise=null});
    return syncPromise;
  }
  function openDialog(){
    renderSection();if(!configured)say("等待数据库连接。原本的公开行程与离线浏览仍可用。",true);
    else if(credential?.kind==="admin"&&snapshot&&!draft)loadDraft();
    if(typeof dialog.showModal==="function"){if(!dialog.open)dialog.showModal()}else dialog.setAttribute("open","");
    if(credential)sync();
  }
  document.querySelectorAll("[data-family-open]").forEach(b=>b.addEventListener("click",openDialog));
  document.querySelectorAll("[data-family-sync]").forEach(b=>b.addEventListener("click",()=>sync({manual:true})));
  $("familyClose").addEventListener("click",()=>{dialog.close()});
  dialog.addEventListener("cancel",event=>{if(dirty&&!confirm("仍有未保存的编辑。是否关闭后台？"))event.preventDefault()});
  document.querySelectorAll("[data-family-logout]").forEach(b=>b.addEventListener("click",async()=>{
    if(!confirm("退出家庭共享并清除本机的私人缓存？"))return;
    const access=credential?.kind==="admin"?credential.access_token:null;
    forgetCredential();say("已清除本机共享资料。");
    if(access&&navigator.onLine){try{await request("/auth/v1/logout?scope=local",{},access)}catch{}}
  }));
  function tokenFrom(input){
    const raw=String(input||"").trim();
    if(/^[a-f0-9]{64}$/.test(raw))return raw;
    try{const url=new URL(raw);if(url.origin!==location.origin)return "";const match=/^#join=([a-f0-9]{64})$/.exec(url.hash);return match?.[1]||""}catch{return ""}
  }
  async function join(token){
    if(!token)throw new Error("邀请链接格式不正确。请复制完整链接或访问码。");
    if(!navigator.onLine)throw new Error("首次授权需要联网。");
    const next=await rpc("trip_family_get",{p_token:token});
    if(!validSnapshot(next))throw new Error("服务返回无效资料。");
    forgetCredential();credential={kind:"family",token};
    const remembered=store(keys.credential,credential);applySnapshot(next);lastSuccess=Date.now();syncedStatus();
    say(remembered?"家庭授权完成。之后不必重新输入访问码。":"授权成功，但浏览器无法记住登录，重新打开可能需要再次授权。",!remembered);
    $("familyCode").value="";
  }
  $("familyJoinForm").addEventListener("submit",async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;say("正在验证家庭邀请…");
    try{await join(tokenFrom($("familyCode").value))}catch(error){say(unauthorized(error)?"邀请无效、已过期或已撤销。":error.message,true)}finally{button.disabled=false}
  });
  $("familyLoginForm").addEventListener("submit",async e=>{
    e.preventDefault();const b=e.submitter;b.disabled=true;say("正在验证管理员账号…");
    try{
      const data=await request("/auth/v1/token?grant_type=password",{email:$("familyEmail").value.trim(),password:$("familyPassword").value});
      const session=authSession(data);
      const next=await rpc("trip_admin_get",{},session.access_token);
      if(!validSnapshot(next))throw new Error("服务返回无效资料。");
      forgetCredential();credential=session;store(keys.credential,credential);applySnapshot(next);loadDraft();lastSuccess=Date.now();syncedStatus();say("管理员登录成功。");
    }catch(error){say(unauthorized(error)?"账号未获管理员权限，或登录信息不正确。":"不能登录："+error.message,true)}finally{$("familyPassword").value="";b.disabled=false}
  });
  $("familySignup").addEventListener("click",async()=>{
    const email=$("familyEmail"),password=$("familyPassword"),button=$("familySignup");
    if(!email.reportValidity()||!password.reportValidity()||password.value.length<8){say("请填写邮箱，并设置至少 8 个字符的密码。",true);return}
    button.disabled=true;
    try{
      await request("/auth/v1/signup?redirect_to="+encodeURIComponent(location.origin+"/"),{email:email.value.trim(),password:password.value});
      say("如注册成功，请检查邮箱的验证邮件，验证后回 App 登录。仅授权邮箱可进入后台。");
    }catch(error){say("注册暂未完成："+error.message,true)}finally{password.value="";button.disabled=false}
  });

  // V3 information architecture. Draft evidence is admin-only; catalog is sanitized by DB.
  const hubCategories={itinerary:'每日行程',flights:'航班与交通',hotel:'酒店住宿',budget:'旅行预算',attractions:'景点攻略',food:'美食清单',prepare:'出发准备',contacts:'紧急联系',general:'其他资料'};
  // Keep legacy categories valid for stored family records, but remove them from active navigation.
  const archivedHubCategories=new Set(['hotel','attractions','food']);
  const activeHubCategories=Object.fromEntries(Object.entries(hubCategories).filter(([key])=>!archivedHubCategories.has(key)));
  const hubStatuses={confirmed:'已确认',pending:'待确认',suggested:'建议安排',uncollected:'未收集'};
  const hubPriorities={P0:'P0 · 优先',P1:'P1 · 与家人讨论',P2:'P2 · 行前准备'};
  let hubPage='home', hubSelected=null, hubFilter='all', hubCategory='all', hubSearch='';
  const node=(tag,cls='',value='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value)e.textContent=value;return e};
  const hubButton=(label,fn,cls='outline')=>{const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b};
  const hubBadge=(status)=>{const s=node('span','hub-badge '+status,hubStatuses[status]||'待确认');return s};
  const validHub=items=>Array.isArray(items)&&items.length<=60&&items.every(x=>x&&typeof x.id==='string'&&x.id.length<=80&&Object.hasOwn(hubCategories,x.category)&&Object.hasOwn(hubStatuses,x.status)&&Object.hasOwn(hubPriorities,x.priority)&&typeof x.title==='string'&&x.title.length<=160&&typeof x.detail==='string'&&x.detail.length<=1800&&typeof x.source==='string'&&x.source.length<=4000&&typeof x.shared==='boolean'&&(!x.shared||x.status==='confirmed'));
  const hubItems=()=>Array.isArray(draft?.hub)?draft.hub:[];
  const hubPublic=()=>Array.isArray(snapshot?.data?.catalog)?snapshot.data.catalog.filter(x=>x&&typeof x.title==='string'&&typeof x.detail==='string'&&Object.hasOwn(activeHubCategories,x.category)):[];
  function hubText(text){const p=node('p','hub-text',text);return p}
  function hubCard(title,detail,confirmed=true){const c=node('article','hub-card');const head=node('div','hub-card-head');head.append(node('h3','',title),hubBadge(confirmed?'confirmed':'pending'));c.append(head,hubText(detail||'暂无资料'));return c}
  function hubSelect(options,value,fn,aria){const s=node('select');s.setAttribute('aria-label',aria);for(const [k,v] of Object.entries(options)){const o=node('option','',v);o.value=k;s.append(o)}s.value=value;s.addEventListener('change',()=>fn(s.value));return s}
  function hubField(label,control){const l=node('label','hub-field');l.append(node('span','',label),control);return l}
  function buildHub(){
    const css=node('style');css.textContent='[hidden].hub-admin,[hidden].hub-page,.hub-hidden{display:none!important}.hub-directory{max-width:1160px;margin:24px auto;padding:22px clamp(14px,3vw,30px);border-radius:20px;background:#fffaf3;border:1px solid #e8d6c3;color:#302822}.hub-directory h2{margin:0 0 6px;font-size:clamp(23px,4vw,30px)}.hub-nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px;margin:16px 0}.hub-nav button{min-height:52px;border:1px solid #dec8b6;background:white;color:#5a3229;border-radius:12px;font-weight:650;font-size:14px;padding:10px 8px}.hub-nav button.active{background:#8f302a;color:white;border-color:#8f302a}.hub-page{padding:8px 0}.hub-page h2,.hub-page h3{margin:0 0 8px}.hub-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px}.hub-card{border:1px solid #e8d6c3;padding:16px;border-radius:14px;background:#fff;min-width:0}.hub-card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.hub-card h3{font-size:18px;line-height:1.3;margin:0}.hub-text{white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0 0;line-height:1.65}.hub-badge{font-size:12px;font-weight:700;border-radius:999px;padding:5px 9px;white-space:nowrap;display:inline-block;background:#ece8e4;color:#5d5550}.hub-badge.confirmed{background:#e0f1e6;color:#236749}.hub-badge.pending{background:#fff0cb;color:#8b5900}.hub-badge.suggested{background:#dfeefa;color:#285d8d}.hub-admin .hub-toolbar{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;margin:12px 0}.hub-admin .hub-toolbar input,.hub-admin .hub-toolbar select{width:100%;min-width:0}.hub-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.hub-stat{padding:12px 5px;text-align:center;border-radius:10px;background:#f8f0e7;font-size:12px}.hub-stat strong{display:block;font-size:23px;color:#8f302a}.hub-workspace{display:grid;grid-template-columns:minmax(185px,0.85fr) minmax(260px,1.15fr);gap:12px;align-items:start}.hub-list{display:grid;gap:8px;max-height:490px;overflow:auto}.hub-record{text-align:left!important;width:100%;border:1px solid #e1d1c2;border-radius:10px;background:white;color:#302822;padding:10px 12px;cursor:pointer;min-width:0}.hub-record.selected{border:2px solid #8f302a;background:#fff8f0}.hub-record strong{display:block;font-size:14px;overflow-wrap:anywhere}.hub-record small{display:block;margin-top:5px;color:#6e574e}.hub-editor{padding:14px;background:#fffaf5;border:1px solid #e1d1c2;border-radius:12px;min-width:0}.hub-field{display:block;margin-bottom:10px}.hub-field span{display:block;font-weight:650;margin-bottom:4px}.hub-field textarea,.hub-field input,.hub-field select{width:100%;box-sizing:border-box;min-width:0}.hub-inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.hub-inline input{width:auto!important}.hub-private-note{font-size:13px;color:#665b55;line-height:1.55}.hub-elder details{border-top:1px solid #e9d9c8;padding:14px 0}.hub-elder summary{font-size:20px;font-weight:650;cursor:pointer}.hub-elder .hub-card{margin:10px 0}.hub-elder .hub-text{font-size:18px}.hub-elder h3{font-size:19px}.hub-hero-status{font-size:14px;color:#62544a;line-height:1.6}.family-admin-tabs{flex-wrap:wrap}.hub-legacy-note{padding:12px;border-left:3px solid #a15b44;background:#fff8ed;margin:12px 0}@media(max-width:630px){.hub-directory{margin:12px 10px;padding:16px 12px}.hub-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.hub-workspace{grid-template-columns:1fr}.hub-list{max-height:240px}.hub-stats{gap:4px}.hub-stat{font-size:11px}.hub-stat strong{font-size:20px}}';document.head.append(css);
    const dir=node('section','hub-directory');dir.id='tripDirectory';dir.append(node('h2','','家庭旅行手册'),node('p','hub-hero-status','按分类查看。实际资料仅供已授权家庭成员使用。'));
    const nav=node('div','hub-nav');nav.setAttribute('aria-label','旅行资料导航');const pages={home:'旅行首页',...activeHubCategories,admin:'资料收集 / 管理后台'};delete pages.general;
    for(const [key,txt] of Object.entries(pages)){const b=hubButton(txt,()=>{if(key==='admin'){openDialog();if(credential?.kind==='admin'&&snapshot)document.querySelector('[data-admin-tab="hub"]')?.click();return}showHubPage(key,true)},'');b.dataset.hubPage=key;nav.append(b)}dir.append(nav);
    const panel=node('div','hub-page');panel.id='hubReadPanel';dir.append(panel);$('itinerary').before(dir);
    const elder=node('section','elder-panel hub-elder');elder.id='hubElder';elder.hidden=true;$('elderTravel').after(elder);
    const tabs=document.querySelector('.family-admin-tabs');const tab=hubButton('资料收集中心',()=>{},'');tab.dataset.adminTab='hub';tabs.insertBefore(tab,tabs.children[2]||null);
    const h=node('section','family-admin-panel hub-admin');h.id='admin-hub';h.hidden=true;
    h.append(node('h3','','资料收集中心'),node('p','hub-private-note','收集聊天记录、报价、订单或照片的文字说明及文件名。只有「已确认」并勾选「共享给家人」的正式内容会发布；来源和内部备注不会共享。修改后点下方保存并同步。'));
    const stats=node('div','hub-stats');stats.id='hubStats';h.append(stats);
    const toolbar=node('div','hub-toolbar');toolbar.append(hubSelect({all:'全部状态',...hubStatuses},hubFilter,v=>{hubFilter=v;renderHubList()},'状态筛选'),hubSelect({all:'全部类别',...activeHubCategories,archived:'已归档资料'},hubCategory,v=>{hubCategory=v;hubSelected=null;renderHubAdmin()},'类别筛选'));
    const search=node('input');search.type='search';search.placeholder='搜索标题或来源';search.setAttribute('aria-label','搜索资料');search.addEventListener('input',()=>{hubSearch=search.value;renderHubList()});toolbar.append(search,hubButton('＋ 添加资料',()=>{if(!draft||hubItems().length>=60){say('最多存储60条资料，请合并已有记录。',true);return}const id=crypto.randomUUID();draft.hub.push({id,category:'general',title:'新资料',priority:'P1',status:'uncollected',detail:'',source:'',shared:false});hubFilter='all';hubCategory='all';hubSearch='';toolbar.querySelectorAll('select').forEach(s=>s.value='all');search.value='';hubSelected=id;markDirty();renderHubAdmin()},'family-primary'));h.append(toolbar);
    const workspace=node('div','hub-workspace'),list=node('div','hub-list'),editor=node('div','hub-editor');list.id='hubList';editor.id='hubEditor';workspace.append(list,editor);h.append(workspace);$('adminSaveBar').before(h);
    document.addEventListener('trip:data',()=>{renderHubRead();if(!snapshot){hubSelected=null;$('hubList').replaceChildren();$('hubEditor').replaceChildren();$('hubStats').replaceChildren()}});
    const linkPages={'#itinerary':'itinerary','#transport':'flights','#prepare':'prepare','#budget':'budget'};
    document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a&&linkPages[a.getAttribute('href')]&&!$('top').hidden){e.preventDefault();showHubPage(linkPages[a.getAttribute('href')],true)}});
    const overview=$('itinerary').querySelector('.section-head p');if(overview)overview.textContent='上海部分自主安排；西安按旅行社提供的景点顺序暂排，具体时间以最终确认为准。';
    showHubPage('home');
  }
  function showHubPage(page,scroll=false){if(archivedHubCategories.has(page))page='flights';hubPage=page;for(const b of document.querySelectorAll('[data-hub-page]')){const active=b.dataset.hubPage===page;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}const show={itinerary:'itinerary',flights:'transport',prepare:'prepare',budget:'budget'};for(const id of ['itinerary','transport','prepare','budget'])$(id).classList.toggle('hub-hidden',show[page]!==id);renderHubRead();document.dispatchEvent(new CustomEvent("trip:page",{detail:page}));if(scroll)$('tripDirectory').scrollIntoView({behavior:'smooth',block:'start'})}
  function renderHubRead(){const p=$('hubReadPanel');if(!p)return;p.replaceChildren();const catalog=hubPublic(),connected=!!snapshot;
    if(hubPage==='home'){p.append(node('h2','','旅行首页'));const g=node('div','hub-grid');g.append(hubCard('旅行安排',connected?'家庭资料版本 '+snapshot.revision+' · 2月7日至13日。查看每日行程及各类正式资料。':'公开样板 · 加入家庭后查看正式资料。',connected),hubCard('航班与交通','查看去回程航班、中转及接送安排。',false),hubCard('重要提醒',connected?(snapshot.data.notice||'暂无新通知'):'出行前确认旅行社及航班资料。',false));p.append(g);const b=hubButton('查看每日行程',()=>showHubPage('itinerary',true),'family-primary');p.append(b)}else{
      p.append(node('h2','',hubCategories[hubPage]||'旅行资料'));const g=node('div','hub-grid');const records=catalog.filter(x=>x.category===hubPage);for(const r of records)g.append(hubCard(r.title,r.detail));
      if(connected&&hubPage==='contacts'&&snapshot.data.contact)g.append(hubCard('接送及联系人',snapshot.data.contact,false));
      if(!records.length&&!(connected&&hubPage==='contacts'))g.append(hubCard(connected?'等待正式资料':'家庭专属资料',connected?'管理员确认并发布后会自动显示。':'加入家庭共享后查看已确认和已发布资料。',false));
      p.append(g);if(hubPage==='budget')p.append(node('p','hub-legacy-note','下方原预算计算器为本机估算，不等于已支付金额。以上共享报价以正式资料为准。'));if(hubPage==='flights')p.append(node('p','hub-legacy-note','下方航班时刻及机场建议均以电子客票与实际交通为准。'));
    }
    const elder=$('hubElder');elder.replaceChildren();elder.hidden=!connected;if(connected){elder.append(node('h2','','家庭旅行资料'));for(const cat of ['flights','budget','prepare','contacts']){const rows=catalog.filter(x=>x.category===cat);if(!rows.length)continue;const d=node('details'),s=node('summary','',hubCategories[cat]);d.append(s);for(const r of rows)d.append(hubCard(r.title,r.detail));elder.append(d)}if(!elder.querySelector('details'))elder.hidden=true}
  }
  function renderHubStats(){const all=hubItems().filter(x=>!archivedHubCategories.has(x.category));const s=$('hubStats');s.replaceChildren(...Object.keys(hubStatuses).map(k=>{const c=node('div','hub-stat');c.append(node('strong','',String(all.filter(x=>x.status===k).length)),node('span','',hubStatuses[k]));return c}));}
  function renderHubList(){if(!$('hubList'))return;renderHubStats();const q=hubSearch.trim().toLowerCase(),all=hubItems().filter(x=>(hubFilter==='all'||hubFilter===x.status)&&(hubCategory==='archived'?archivedHubCategories.has(x.category):hubCategory==='all'?!archivedHubCategories.has(x.category):hubCategory===x.category)&&(!q||(x.title+' '+x.source+' '+x.detail).toLowerCase().includes(q))).sort((a,b)=>a.priority.localeCompare(b.priority));const list=$('hubList');list.replaceChildren(...all.map(x=>{const b=hubButton('',()=>{hubSelected=x.id;renderHubAdmin()},'hub-record'+(hubSelected===x.id?' selected':''));b.append(node('strong','',x.title||'未命名'),node('small','',x.priority+' · '+hubCategories[x.category]+' · '+(x.shared?'已选共享':'仅后台')),hubBadge(x.status));return b}));if(!all.length)list.append(node('p','hub-private-note','没有匹配资料。'));}
  function renderHubAdmin(){if(!$('hubEditor'))return;renderHubList();const edit=$('hubEditor');edit.replaceChildren();const visible=hubItems().filter(x=>hubCategory==='archived'?archivedHubCategories.has(x.category):!archivedHubCategories.has(x.category));const item=visible.find(x=>x.id===hubSelected)||visible[0];if(!item){edit.append(node('p','','点「添加资料」开始记录。'));return}if(hubSelected!==item.id){hubSelected=item.id;renderHubList()}
    const put=(key,value)=>{item[key]=value;markDirty()};const input=(key,label,max,area=false)=>{const t=node(area?'textarea':'input');if(area)t.rows=key==='source'?5:4;t.maxLength=max;t.value=item[key];t.addEventListener('input',()=>{put(key,t.value);if(key==='title')renderHubList()});return hubField(label,t)};
    edit.append(node('h4','','编辑资料'),input('title','资料标题',160),hubField('类别',hubSelect(archivedHubCategories.has(item.category)?{...activeHubCategories,[item.category]:'已归档：'+hubCategories[item.category]}:activeHubCategories,item.category,v=>{put('category',v);renderHubAdmin()},'资料类别')),hubField('优先级',hubSelect(hubPriorities,item.priority,v=>{put('priority',v);renderHubList()},'优先级')),hubField('确认状态',hubSelect(hubStatuses,item.status,v=>{put('status',v);if(v!=='confirmed')item.shared=false;renderHubAdmin()},'确认状态')),input('detail','家人可读的正式内容（不放证件号、密码）',1800,true),input('source','原始资料 / 来源 / 内部备注（仅管理员）',4000,true));
    const cb=node('input');cb.type='checkbox';cb.checked=item.shared===true;cb.disabled=item.status!=='confirmed';cb.addEventListener('change',()=>{put('shared',cb.checked);renderHubList()});const label=node('label','hub-inline');label.append(cb,node('span','','共享给家人（保存后生效）'));edit.append(label,node('p','hub-private-note',item.status==='confirmed'?'确认正式内容无误后勾选发布。':'当前状态不允许发布，确认后才可共享。'),hubButton('删除这条资料',()=>{if(!confirm('删除这条资料？保存后会同步；未保存前可重新加载。'))return;draft.hub=draft.hub.filter(x=>x.id!==item.id);hubSelected=null;markDirty();renderHubAdmin()}));}
  buildHub();

  function loadDraft(){
    if(!snapshot)return;
    draft=clone(snapshot.data);draft.days=clone(draft.days||publicDays);
    draft.hub=validHub(draft.hub)?draft.hub:[];draft.baseRevision=snapshot.revision;dirty=false;currentDay=Math.min(currentDay,draft.days.length-1);
    $("adminHotel").value=draft.hotel;$("adminContact").value=draft.contact;$("adminNotice").value=draft.notice;
    $("adminDay").replaceChildren(...draft.days.map((d,i)=>{let opt=document.createElement("option");opt.value=i;opt.textContent="2月"+Number(d.d)+"日 · "+d.tag;return opt}));
    $("adminDay").value=currentDay;renderAdminDay();renderHubAdmin();updateDirty();
  }
  function updateDirty(){
    $("adminDirty").textContent=dirty?"有未保存修改":"当前版本已保存";$("adminSave").disabled=!dirty;
    $("familyAdminMeta").textContent=snapshot?"版本 "+snapshot.revision+" · 最新保存 "+shortTime(snapshot.updated_at):"";
  }
  function markDirty(){dirty=true;updateDirty()}
  for(const [id,prop] of [["adminHotel","hotel"],["adminContact","contact"],["adminNotice","notice"]]){
    $(id).addEventListener("input",()=>{if(!draft)return;draft[prop]=$(id).value;markDirty()});
  }
  const fields=[["adminTitle","title"],["adminSummary","summary"],["adminMeal","meal"],["adminStay","stay"],["adminNote","note"]];
  for(const [id,prop] of fields)$(id).addEventListener("input",()=>{if(!draft)return;draft.days[currentDay][prop]=$(id).value;markDirty()});
  function renderAdminDay(){
    if(!draft)return;const day=draft.days[currentDay];for(const [id,prop] of fields)$(id).value=day[prop];
    $("adminEvents").replaceChildren(...day.events.map((row,index)=>{
      const card=document.createElement("div");card.className="family-event";
      const top=document.createElement("div");top.className="family-event-head";
      const h=document.createElement("strong");h.textContent="安排 "+(index+1);
      const remove=document.createElement("button");remove.type="button";remove.className="outline";remove.textContent="删除";
      remove.addEventListener("click",()=>{day.events.splice(index,1);markDirty();renderAdminDay()});top.append(h,remove);card.append(top);
      ["时间 / 时段","地点或活动","详细说明"].forEach((labelText,k)=>{
        const l=document.createElement("label"),input=document.createElement(k===2?"textarea":"input");
        const id="admin-event-"+index+"-"+k;l.textContent=labelText;l.htmlFor=id;input.id=id;input.value=row[k];input.maxLength=k===2?2000:200;
        if(k===2)input.rows=2;input.addEventListener("input",()=>{row[k]=input.value;markDirty()});card.append(l,input);
      });return card
    }));
  }
  $("adminDay").addEventListener("change",()=>{currentDay=Number($("adminDay").value);renderAdminDay()});
  $("adminAddEvent").addEventListener("click",()=>{if(!draft)return;const day=draft.days[currentDay];if(day.events.length>=100)return;day.events.push(["","",""]);markDirty();renderAdminDay()});
  $("adminSave").addEventListener("click",async()=>{
    if(!draft||!dirty)return;
    const button=$("adminSave");button.disabled=true;
    const version=draft.baseRevision;
    const data={hotel:draft.hotel,contact:draft.contact,notice:draft.notice,days:draft.days,hub:draft.hub};
    if(!validData(data)||!validHub(data.hub)||new TextEncoder().encode(JSON.stringify(data)).length>235000){say("资料格式有误，请核对后保存。",true);button.disabled=false;return}
    const saving=clone(data);
    try{
      const next=await adminRPC("trip_admin_save",{p_data:saving,p_revision:version});
      // If the admin continued typing while this request was in progress, retain the draft.
      const editedDuringSave=JSON.stringify({hotel:draft.hotel,contact:draft.contact,notice:draft.notice,days:draft.days,hub:draft.hub})!==JSON.stringify(saving);
      applySnapshot(next);lastSuccess=Date.now();syncedStatus();
      if(editedDuringSave){draft.baseRevision=next.revision;markDirty()}else loadDraft();
      say("已保存到云端。家人的 App 联网后会同步。");
    }catch(error){
      if(error.code==="40001"||error.status===409){say("另一个设备已更新行程。为避免覆盖，不会保存旧版本。请复制你的修改，然后选择重新加载最新版本。",true);
        if(confirm("放弃当前未保存修改，重新加载最新版本？")){dirty=false;draft=null;await sync({manual:true});loadDraft()}
      }else say("尚未保存："+error.message+"。你的修改仍保留在编辑框中。",true);
    }finally{updateDirty()}
  });
  function toHex(buffer){return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,"0")).join("")}
  async function generateInvite(label){
    const token=toHex(crypto.getRandomValues(new Uint8Array(32)));
    const hash=toHex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)));
    await adminRPC("trip_admin_add_device",{p_label:label,p_hash:hash});
    return location.origin+"/#join="+token;
  }
  async function loadDevices(){
    try{
      const list=await adminRPC("trip_admin_devices");
      if(!Array.isArray(list))throw new Error("无法读取授权成员");
      $("adminDeviceList").replaceChildren(...list.map(device=>{
        const item=document.createElement("div");item.className="family-device";const info=document.createElement("div"),strong=document.createElement("strong"),desc=document.createElement("p");
        const inactive=!!device.revoked_at||Date.parse(device.expires_at)<Date.now();
        strong.textContent=device.label;desc.textContent=inactive?"已撤销或过期":"有效至 "+shortTime(device.expires_at);info.append(strong,desc);item.append(info);
        if(!inactive){const b=document.createElement("button");b.className="outline";b.textContent="撤销";b.addEventListener("click",async()=>{
          if(!confirm("撤销该邀请？此成员将无法继续获取云端更新，之前已下载的离线副本无法远程删除。"))return;
          b.disabled=true;try{await adminRPC("trip_admin_revoke_device",{p_id:device.id});say("授权已撤销。");await loadDevices()}catch(error){say("撤销失败："+error.message,true);b.disabled=false}
        });item.append(b)}return item
      }));
      if(!list.length)$("adminDeviceList").textContent="还没有家庭成员授权。";
    }catch(error){say("读取成员失败："+error.message,true)}
  }
  document.querySelectorAll("[data-admin-tab]").forEach(button=>button.addEventListener("click",()=>{
    const active=button.dataset.adminTab;
    document.querySelectorAll("[data-admin-tab]").forEach(b=>b.classList.toggle("active",b===button));
    document.querySelectorAll(".family-admin-panel").forEach(p=>p.hidden=p.id!=="admin-"+active);
    $("adminSaveBar").hidden=active==="devices";
    if(active==="devices")loadDevices();
  }));
  $("adminInviteForm").addEventListener("submit",async e=>{
    e.preventDefault();const button=e.submitter;button.disabled=true;
    try{inviteResult=await generateInvite($("adminDeviceLabel").value.trim());$("adminInviteLink").value=inviteResult;$("adminInviteResult").hidden=false;$("adminDeviceLabel").value="";say("邀请已生成。请复制并私下发送。");await loadDevices()}catch(error){say("生成邀请失败："+error.message,true)}finally{button.disabled=false}
  });
  $("adminCopyInvite").addEventListener("click",async()=>{
    if(!inviteResult)return;
    try{await navigator.clipboard.writeText(inviteResult);say("邀请链接已复制。")}catch{$("adminInviteLink").select();say("请手动复制已选中的链接。")}
  });
  window.addEventListener("online",()=>sync());window.addEventListener("offline",()=>{if(credential)status(snapshot?"离线 · 上次保存 "+shortTime(snapshot.updated_at):"离线 · 首次授权需要网络")});
  window.addEventListener("pageshow",()=>sync());document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});
  document.addEventListener("trip:sync",()=>sync({manual:true}));
  setInterval(()=>{if(!document.hidden)sync()},45000);

  // A fragment never reaches Vercel, referrer logs or the service worker.
  const joinHash=/^#join=([a-f0-9]{64})$/.exec(location.hash);
  if(joinHash){
    const token=joinHash[1];history.replaceState(null,"",location.pathname+location.search);
    if(configured){openDialog();say("正在验证家庭邀请…");
      if(credential?.kind==="admin"){say("此设备已登录管理员，请先退出后再加入家庭成员模式。",true)}
      else join(token).catch(error=>{say(unauthorized(error)?"邀请无效、过期或被撤销。":error.message,true);$("familyCode").value=token});
    }else{openDialog();say("共享服务尚未连接，暂时不能验证邀请。",true)}
  }else if(/(?:^#|&)access_token=/.test(location.hash)||/(?:^#|&)error=/.test(location.hash)){
    // Confirmation links carry auth state in the fragment; never persist or expose it.
    const hasError=/(?:^#|&)error=/.test(location.hash);
    history.replaceState(null,"",location.pathname+location.search);
    openDialog();say(hasError?"邮箱验证未完成，请检查验证邮件后重试。":"邮箱验证完成后，请使用原邮箱、密码登录管理员。",hasError);
  }else if(credential){
    const cached=read(keys.snapshot,null);
    try{if(validSnapshot(cached))applySnapshot(cached,false)}catch{clear(keys.snapshot)}
    status(snapshot?"使用上次保存资料 · 正在检查更新":"正在连接家庭资料…");
    sync();
  }else status(configured?"公开预览 · 加入家庭即可同步":"公开预览 · 共享服务待连接");
  // The ledger uses the existing verified administrator session, never a family invitation.
  async function ledgerFetch(table, method="GET", query="", body) {
    if (!["personal_budget_settings","personal_budget_items"].includes(table)) throw new Error("Invalid ledger endpoint");
    if (credential?.kind!=="admin" || !snapshot) throw new Error("请先登录管理员并联网同步。");
    const identity=credential.user_id;
    async function run(token){
      const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),15000);
      try {
        const res=await fetch(project+"/rest/v1/"+table+query,{method,cache:"no-store",credentials:"omit",
          headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json",Prefer:"return=representation"},
          ...(body===undefined?{}:{body:JSON.stringify(body)}),signal:controller.signal});
        let result=null;try{result=await res.json()}catch{}
        if(!res.ok)throw new APIError("账本暂时无法访问，请检查登录或网络。",res.status,result?.code);
        if(credential?.kind!=="admin"||credential.user_id!==identity)throw new Error("登录会话已改变");
        return result;
      }finally{clearTimeout(timer)}
    }
    try{return await run(await adminAccess())}
    catch(error){if(error.status===401&&credential?.kind==="admin"&&credential.user_id===identity)return run(await adminAccess(true));throw error}
  }
  window.TripApp=Object.freeze({showPage:showHubPage,openAccount:openDialog,
    getAdmin:()=>credential?.kind==="admin"&&!!snapshot,
    getAccount:()=>credential?.kind||"guest",ledgerFetch});
  renderSection();
})();