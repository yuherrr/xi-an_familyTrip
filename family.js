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
  function loadDraft(){
    if(!snapshot)return;
    draft=clone(snapshot.data);draft.days=clone(draft.days||publicDays);
    draft.baseRevision=snapshot.revision;dirty=false;currentDay=Math.min(currentDay,draft.days.length-1);
    $("adminHotel").value=draft.hotel;$("adminContact").value=draft.contact;$("adminNotice").value=draft.notice;
    $("adminDay").replaceChildren(...draft.days.map((d,i)=>{let opt=document.createElement("option");opt.value=i;opt.textContent="2月"+Number(d.d)+"日 · "+d.tag;return opt}));
    $("adminDay").value=currentDay;renderAdminDay();updateDirty();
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
    const data={hotel:draft.hotel,contact:draft.contact,notice:draft.notice,days:draft.days};
    if(!validData(data)){say("资料格式有误，请核对后保存。",true);button.disabled=false;return}
    const saving=clone(data);
    try{
      const next=await adminRPC("trip_admin_save",{p_data:saving,p_revision:version});
      // If the admin continued typing while this request was in progress, retain the draft.
      const editedDuringSave=JSON.stringify({hotel:draft.hotel,contact:draft.contact,notice:draft.notice,days:draft.days})!==JSON.stringify(saving);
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
  renderSection();
})();
