/* 계정 · 동기화 (v41 Supabase 인증 그대로: 같은 프로젝트, 같은 로그인 저장 키 "ink-auth").
   두 갈래로 나눠 올린다. 서로 덮어쓰지 않는다.
     풀이 기록  saves 표 (v41 과 같은 행·같은 형식 v:1, sdk2-* 키). v41 로 되돌려도 그대로 읽힌다.
     강호 진행  naru_saves 표 (v54 새 표, sdk3-* 키). 표가 아직 없으면 이 기기에만 저장하고 설정에 알린다.
   보호:
     - 다른 기기 기록을 받기 전, 충돌에서 서버 쪽을 버리기 전에는 그 데이터를 이 기기 백업(sdk54-backup)에 남긴다.
     - 서버 데이터에 무협 진행(sdk2-mr)이 없다고 버리던 v41 규칙은 뺐다(새로 시작한 기록을 지울 수 있어서).
     - 로그인하지 않아도 모든 기능이 그대로 돈다. 네트워크가 없으면 다음에 다시 올린다. */
var SYNC=(function(){
  "use strict";
  const CFG=window.SDK_CONFIG||{};
  const Y={sb:null,user:null,state:"off",msg:"",email:"",busy:false};
  function chan(o){ return Object.assign({at:0,dirty:false,t:null,conflict:null,err:"",ready:true},o); }
  const CH={
    rec:chan({name:"풀이 기록",table:"saves",px:"sdk2-",skip:["sdk2-fresh31","sdk2-sync","sdk2-opts"],meta:"sdk2-sync"}),
    naru:chan({name:"강호 진행",table:"naru_saves",px:"sdk3-",skip:["sdk3-sync","sdk3-naru-preview54"],meta:"sdk3-sync",ready:null})
  };
  const keysOf=c=>Object.keys(localStorage).filter(k=>k.indexOf(c.px)===0&&c.skip.indexOf(k)<0);
  const snap=c=>{ const d={}; keysOf(c).forEach(k=>d[k]=localStorage.getItem(k)); return {v:1,savedAt:Date.now(),keys:d}; };
  function apply(c,data){ keysOf(c).forEach(k=>localStorage.removeItem(k)); Object.entries((data&&data.keys)||{}).forEach(([k,v])=>{ if (k.indexOf(c.px)===0&&c.skip.indexOf(k)<0) localStorage.setItem(k,v); }); localStorage.setItem("sdk2-fresh31","1"); }
  const meta=c=>{ try{ return JSON.parse(localStorage.getItem(c.meta)||"{}"); }catch(e){ return {}; } };
  const setMeta=(c,m)=>{ try{ localStorage.setItem(c.meta,JSON.stringify(Object.assign(meta(c),m))); }catch(e){} };
  function summary(c,keys){
    try{
      if (c===CH.rec){ const r=JSON.parse(keys["sdk2-rec"]||"{}"); const n=[1,2,3,4,5].reduce((a,l)=>a+((r[l]||{}).n||0),0); return n+"판"+(r.rating&&r.rating.r?" · 레이팅 "+r.rating.r:""); }
      const S=JSON.parse(keys["sdk3-naru"]||"null"); if (!S) return "진행 없음"; return WORLD.RANKS[GROW.rankOf(S.ng||0)].n+" · 내공 "+WORLD.ngTxt(S.ng||0)+" · "+((S.games||[]).length)+"판";
    }catch(e){ return "알 수 없음"; }
  }
  function localHas(c){
    try{ if (c===CH.rec){ const r=JSON.parse(localStorage.getItem("sdk2-rec")||"{}"); return [1,2,3,4,5].some(l=>(r[l]||{}).n>0)||!!(r.drill&&Object.keys(r.drill).length)||JSON.parse(localStorage.getItem("sdk2-learned")||"[]").length>0||!!localStorage.getItem("sdk2-mr"); }
      const S=JSON.parse(localStorage.getItem("sdk3-naru")||"null"); return !!(S&&((S.ng||0)>0||(S.games||[]).length)); }catch(e){ return true; }
  }
  const missing=e=>e&&(e.code==="42P01"||e.code==="PGRST205"||/does not exist|schema cache|not find the table/i.test(e.message||""));
  function changed(key){
    if (!Y.user) return;
    const c=key.indexOf("sdk3-")===0?CH.naru:CH.rec; if (c.skip.indexOf(key)>=0||key===c.meta) return;
    c.dirty=true; setMeta(c,{local:Date.now()}); clearTimeout(c.t); c.t=setTimeout(()=>push(c),/game/.test(key)?30000:4000);
  }
  async function push(c){
    if (!Y.sb||!Y.user||c.conflict||c.ready===false) return;
    clearTimeout(c.t);
    const s=snap(c);
    try{
      const {data,error}=await Y.sb.from(c.table).upsert({user_id:Y.user.id,data:s,updated_at:new Date().toISOString()}).select("updated_at").single();
      if (error){ if (c===CH.naru&&missing(error)){ c.ready=false; paint(); return; } c.err="저장 실패 · "+error.message; paint(); return; }
      c.dirty=false; c.at=Date.now(); c.err=""; c.ready=true; setMeta(c,{remote:data.updated_at,local:s.savedAt}); paint();
    }catch(e){ c.err="연결이 안 된다. 다음에 다시 올린다."; paint(); }
  }
  async function pull(c){
    if (!Y.sb||!Y.user||c.ready===false) return false;
    let data,error;
    try{ ({data,error}=await Y.sb.from(c.table).select("data,updated_at").eq("user_id",Y.user.id).maybeSingle()); }catch(e){ c.err="연결이 안 된다."; paint(); return false; }
    if (error){ if (c===CH.naru&&missing(error)){ c.ready=false; paint(); return false; } c.err="불러오기 실패 · "+error.message; paint(); return false; }
    c.ready=true;
    const m=meta(c);
    if (!data||!data.data||!data.data.keys){ await push(c); return false; }
    if (m.remote===data.updated_at){ if (c.dirty||m.local>(Date.parse(m.remote)||0)) await push(c); else { c.at=Date.now(); c.err=""; paint(); } return false; }
    const localChanged=m.remote?(m.local||0)>(Date.parse(m.remote)||0)+2000:localHas(c);
    if (!localChanged||(!m.remote&&!localHas(c))){
      LEG.backup(c.name+" · 다른 기기 기록을 받기 전");
      apply(c,data.data); setMeta(c,{remote:data.updated_at,local:Date.now()}); return true;
    }
    c.conflict={remote:data,here:summary(c,snap(c).keys),there:summary(c,data.data.keys||{})}; paint(); return false;
  }
  async function pullAll(){ const a=await pull(CH.rec), b=await pull(CH.naru); if (a||b){ try{ sessionStorage.setItem("sdk54-syncmsg","다른 기기 기록을 불러왔다. 이 기기의 이전 기록은 백업에 남겼다."); }catch(e){} location.reload(); } }
  async function resolve(k,which){
    const c=CH[k], x=c&&c.conflict; if (!x) return; c.conflict=null;
    if (which==="there"){ LEG.backup(c.name+" · 서버 기록으로 바꾸기 전"); apply(c,x.remote.data); setMeta(c,{remote:x.remote.updated_at,local:Date.now()}); try{ sessionStorage.setItem("sdk54-syncmsg","서버 기록으로 바꿨다. 이 기기의 기록은 백업에 남겼다."); }catch(e){} location.reload(); }
    else { // 이 기기 기록을 쓰기로: 서버 쪽은 백업에 남기고 올린다
      try{ const list=JSON.parse(localStorage.getItem("sdk54-backup")||"[]"); list.unshift({at:Date.now(),why:c.name+" · 버린 서버 기록",keys:x.remote.data.keys||{}}); localStorage.setItem("sdk54-backup",JSON.stringify(list.slice(0,2))); }catch(e){}
      setMeta(c,{remote:x.remote.updated_at}); await push(c); }
  }
  async function init(){
    LEG.onChange=k=>changed("sdk2-"+k);
    try{ const m=sessionStorage.getItem("sdk54-syncmsg"); if (m){ sessionStorage.removeItem("sdk54-syncmsg"); Y.msg=m; setTimeout(()=>UI.toast(m,4000),600); } }catch(e){}
    if (!CFG.url||!CFG.anonKey||!window.supabase){ Y.state="nocfg"; return; }
    try{
      Y.sb=window.supabase.createClient(CFG.url,CFG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,storageKey:"ink-auth"}});
      const {data}=await Y.sb.auth.getSession(); Y.user=data.session?data.session.user:null; Y.state=Y.user?"in":"out"; paint();
      if (Y.user) pullAll();
      Y.sb.auth.onAuthStateChange((ev,ses)=>{ const was=Y.user; Y.user=ses?ses.user:null; if (!was&&Y.user){ Y.state="in"; paint(); pullAll(); } if (!Y.user){ Y.state="out"; paint(); } });
      document.addEventListener("visibilitychange",()=>{ if (!Y.user) return; if (document.hidden){ [CH.rec,CH.naru].forEach(c=>{ if (c.dirty) push(c); }); } else pullAll(); });
    }catch(e){ Y.state="nocfg"; }
  }
  // 강호 진행(sdk3)은 STORE 를 거쳐 저장된다: localStorage.setItem 을 감싸 바뀐 키를 알린다
  (function hook(){ try{ const o=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ o.call(this,k,v); if (this===window.localStorage&&typeof k==="string"&&k.indexOf("sdk3-")===0) changed(k); }; }catch(e){} })();
  async function auth(mode,em,pw){
    if (!/^\S+@\S+\.\S+$/.test(em)){ Y.msg="이메일 주소를 확인한다."; paint(); return; }
    if ((pw||"").length<6){ Y.msg="비밀번호는 6자 이상이다."; Y.email=em; paint(); return; }
    Y.busy=true; Y.email=em; Y.msg=""; paint();
    let r; try{ r=mode==="up"?await Y.sb.auth.signUp({email:em,password:pw}):await Y.sb.auth.signInWithPassword({email:em,password:pw}); }catch(e){ r={error:{message:"연결이 안 된다"}}; }
    Y.busy=false;
    if (r.error){ const m=r.error.message||""; Y.msg=/Invalid login/i.test(m)?"이메일이나 비밀번호가 맞지 않는다. 처음이면 '가입'을 누른다.":/already registered/i.test(m)?"이미 가입된 이메일이다. 로그인을 누른다.":/rate/i.test(m)?"잠시 뒤 다시 한다.":"로그인 실패 · "+m; paint(); return; }
    if (mode==="up"&&!r.data.session){ Y.msg="가입은 됐는데 메일 확인이 필요하다."; paint(); return; }
    Y.msg="";
    if (r.data&&r.data.session&&!Y.user){ Y.user=r.data.session.user; Y.state="in"; paint(); pullAll(); } else paint();
  }
  async function out(){ for (const c of [CH.rec,CH.naru]) if (c.dirty) await push(c); await Y.sb.auth.signOut(); localStorage.removeItem(CH.rec.meta); localStorage.removeItem(CH.naru.meta); Y.user=null; Y.state="out"; paint(); }
  /* 설정 화면의 계정 칸 */
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  function card(){
    if (Y.state==="nocfg") return '<div class="acct" id="acc"><h3>계정</h3><p class="sm">이 화면에서는 계정 동기화를 쓸 수 없다(설정 파일 없음). 기록은 이 기기에 저장된다.</p></div>';
    let b="";
    if (!Y.user) b='<p class="sm">로그인하면 휴대폰과 PC 기록이 이어진다. 로그인하지 않아도 모든 기능을 쓸 수 있다.</p><div class="frm"><input data-em type="email" inputmode="email" autocomplete="email" placeholder="이메일" value="'+esc(Y.email)+'"><input data-pw type="password" autocomplete="current-password" placeholder="비밀번호 (6자 이상)"></div><div class="lbtn"><button class="act main" data-in'+(Y.busy?" disabled":"")+'>로그인</button><button class="act" data-up'+(Y.busy?" disabled":"")+'>처음이다 · 가입</button></div>';
    else {
      const line=c=>{ const st=c.ready===false?'<span class="warn">서버에 표가 아직 없다 · 이 기기에만 저장</span>':c.conflict?'<span class="warn">기록이 서로 다르다</span>':c.err?'<span class="warn">'+esc(c.err)+'</span>':c.dirty?"저장 대기 중":c.at?"동기화됨 · "+new Date(c.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"}):"확인 중";
        let h='<div class="chl"><b>'+c.name+'</b><small>'+st+'</small></div>';
        if (c.conflict) h+='<p class="sm">이 기기와 서버에 서로 다른 '+c.name+'이 있다. 어느 쪽을 쓸까. 고르지 않은 쪽은 이 기기 백업에 남는다.</p><div class="lbtn"><button class="act" data-res="'+(c===CH.rec?"rec":"naru")+'" data-w="here"><b>이 기기</b> · '+esc(c.conflict.here)+'</button><button class="act" data-res="'+(c===CH.rec?"rec":"naru")+'" data-w="there"><b>서버</b> · '+esc(c.conflict.there)+'</button></div>';
        return h; };
      b='<p class="me">'+esc(Y.user.email||"")+'</p>'+line(CH.rec)+line(CH.naru)+'<div class="lbtn"><button class="act" data-now>지금 동기화</button><button class="act" data-out>로그아웃</button></div>';
      if (CH.naru.ready===false) b+='<p class="sm">강호 진행을 동기화하려면 Supabase 에 naru_saves 표를 한 번 만들어야 한다(관리자 작업). 그 전까지 풀이 기록은 계속 동기화되고, 강호 진행은 이 기기에만 저장된다.</p>';
    }
    return '<div class="acct" id="acc"><h3>계정</h3>'+b+(Y.msg?'<p class="sm msg">'+esc(Y.msg)+'</p>':'')+'</div>';
  }
  function bind(root){
    const a=root.querySelector("#acc"); if (!a) return;
    const q=s=>a.querySelector(s);
    if (q("[data-in]")) q("[data-in]").onclick=()=>auth("in",q("[data-em]").value.trim(),q("[data-pw]").value);
    if (q("[data-up]")) q("[data-up]").onclick=()=>auth("up",q("[data-em]").value.trim(),q("[data-pw]").value);
    if (q("[data-now]")) q("[data-now]").onclick=()=>pullAll();
    if (q("[data-out]")) q("[data-out]").onclick=()=>out();
    a.querySelectorAll("[data-res]").forEach(b=>b.onclick=()=>resolve(b.dataset.res,b.dataset.w));
  }
  function paint(){ const a=document.getElementById("acc"); if (!a) return; const w=document.createElement("div"); w.innerHTML=card(); a.replaceWith(w.firstChild); bind(document); }
  return {init,card,bind,push,pull,pullAll,resolve,get Y(){ return Y; },CH,snap,apply,summary};
})();
