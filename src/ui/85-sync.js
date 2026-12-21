/* 계정 · 동기화 (v41 Supabase 인증 그대로: 같은 프로젝트, 같은 로그인 저장 키 "ink-auth").
   두 갈래로 나눠 올린다. 서로 덮어쓰지 않는다.
     풀이 기록  saves 표 (v41 과 같은 행·같은 형식 v:1, sdk2-* 키). v41 로 되돌려도 그대로 읽힌다.
     강호 진행  naru_saves 표 (v54 새 표, sdk3-* 키). 표가 아직 없으면 이 기기에만 저장하고 설정에 알린다.
   v54.1 데이터 보호:
     - 서버 버전(updated_at)을 기억해 두고, 올릴 때는 "서버가 그 버전일 때만" 고친다. 그 사이 다른 기기가 올렸으면
       아무것도 덮지 않고 다시 받아 본 뒤, 이 기기도 바뀌었으면 고르게 한다(충돌).
     - 이 기기가 바뀌었는지는 시계 비교가 아니라 '안 올린 변경 있음'(meta.dirty) 표시로 판단한다. 값이 그대로인 저장은 변경이 아니다.
     - 진행 중인 판(sdk3-*-game)은 기기마다 따로 둔다: 올리지도, 서버 기록으로 덮지도 않는다.
     - 덮기 전에는 반드시 백업한다. 백업을 못 하면(저장 공간 부족 등) 덮지 않고 멈춘다. 덮다가 실패하면 원래 값으로 되돌린다.
     - 동기화(올리기·받기)가 도는 동안 생긴 입력은 변경 번호(gen)로 알아채, 다음에 다시 올리거나 충돌로 묻는다.
     - 로그인하지 않아도 모든 기능이 그대로 돈다. 네트워크가 없으면 다시 연결될 때 올린다. */
var SYNC=(function(){
  "use strict";
  const CFG=window.SDK_CONFIG||{};
  const Y={sb:null,user:null,state:"off",msg:"",email:"",busy:false,applying:false,armed:false};
  function chan(o){ return Object.assign({at:0,dirty:false,t:null,conflict:null,err:"",ready:true,gen:0,q:Promise.resolve()},o); }
  const CH={
    rec:chan({name:"풀이 기록",table:"saves",px:"sdk2-",skip:["sdk2-fresh31","sdk2-sync","sdk2-opts"],meta:"sdk2-sync"}),
    naru:chan({name:"강호 진행",table:"naru_saves",px:"sdk3-",skip:["sdk3-sync","sdk3-naru-preview54"],meta:"sdk3-sync",ready:null})
  };
  const chOf=k=>typeof k!=="string"?null:k.indexOf("sdk2-")===0?CH.rec:k.indexOf("sdk3-")===0?CH.naru:null;
  const localOnly=k=>/^sdk3-.*-game$/.test(k);              // 진행 중인 판: 기기 전용
  const mine=(c,k)=>k.indexOf(c.px)===0&&c.skip.indexOf(k)<0&&k!==c.meta&&!localOnly(k);
  const keysOf=c=>Object.keys(localStorage).filter(k=>mine(c,k));
  const snap=c=>{ const d={}; keysOf(c).forEach(k=>d[k]=localStorage.getItem(k)); return {v:1,savedAt:Date.now(),keys:d}; };
  const same=(a,b)=>{ const ka=Object.keys(a).sort(), kb=Object.keys(b).sort(); return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&a[k]===b[k]); };
  const srvKeys=(c,data)=>{ const o={}; Object.entries((data&&data.keys)||{}).forEach(([k,v])=>{ if (mine(c,k)&&typeof v==="string") o[k]=v; }); return o; };
  /* 서버 기록으로 바꾸기: 중간에 실패하면 원래 값으로 되돌리고 오류를 던진다 */
  function apply(c,data){
    const old=snap(c).keys, nk=srvKeys(c,data);
    Y.applying=true;
    try{ Object.keys(old).forEach(k=>localStorage.removeItem(k)); Object.entries(nk).forEach(([k,v])=>localStorage.setItem(k,v)); localStorage.setItem("sdk2-fresh31","1"); }
    catch(e){ try{ keysOf(c).forEach(k=>localStorage.removeItem(k)); Object.entries(old).forEach(([k,v])=>localStorage.setItem(k,v)); }catch(_){} throw e; }
    finally{ Y.applying=false; }
  }
  const meta=c=>{ try{ return JSON.parse(localStorage.getItem(c.meta)||"{}")||{}; }catch(e){ return {}; } };
  const setMeta=(c,m)=>{ try{ localStorage.setItem(c.meta,JSON.stringify(Object.assign(meta(c),m))); }catch(e){} };
  function summary(c,keys){
    try{
      if (c===CH.rec){ const r=JSON.parse(keys["sdk2-rec"]||"{}"); const n=[1,2,3,4,5].reduce((a,l)=>a+((r[l]||{}).n||0),0); return n+"판"+(r.rating&&r.rating.r?" · 레이팅 "+r.rating.r:""); }
      const S=JSON.parse(keys["sdk3-naru"]||"null"); if (!S) return "진행 없음"; return WORLD.RANKS[GROW.rankOf(S.ng||0)].n+" · 내공 "+WORLD.ngTxt(S.ng||0)+" · "+((S.games||[]).length)+"판";
    }catch(e){ return "알 수 없음"; }
  }
  /* 이 기기에 지키고 싶은 기록이 있나 (처음 로그인한 기기에서 서버 기록으로 그냥 바꿔도 되는지) */
  function localHas(c){
    try{
      if (c===CH.rec){ const r=JSON.parse(localStorage.getItem("sdk2-rec")||"{}"); return [1,2,3,4,5].some(l=>(r[l]||{}).n>0)||(r.hist||[]).length>0||!!(r.drill&&Object.keys(r.drill).length)||JSON.parse(localStorage.getItem("sdk2-learned")||"[]").length>0||JSON.parse(localStorage.getItem("sdk2-reps")||"[]").length>0||!!localStorage.getItem("sdk2-mr"); }
      const S=JSON.parse(localStorage.getItem("sdk3-naru")||"null"), R=JSON.parse(localStorage.getItem("sdk3-naru-replays")||"[]");
      if ((R||[]).length) return true; if (!S) return false;
      const n=o=>o?Object.keys(o).length:0;
      return (S.ng||0)>0||(S.games||[]).length>0||n(S.foes)>0||!!S.school||(S.solo&&S.solo.n>0)||n(S.exam)>0||n(S.deep)>0||(S.outfits||[]).length>0||(S.conq||0)>0||(S.visit&&Object.values(S.visit.book||{}).some(b=>b&&((b.tries||0)>0||(b.wins||0)>0)));   // 방문객이 와 있기만 한 건 진행이 아니다
    }catch(e){ return true; }
  }
  const missing=e=>e&&(e.code==="42P01"||e.code==="PGRST205"||/does not exist|schema cache|not find the table/i.test(e.message||""));
  function changed(key){
    const c=chOf(key); if (!c||!mine(c,key)||Y.applying) return;
    c.gen++;
    if (!Y.armed) return;      // 시작할 때 저장본을 다듬는 쓰기(형식 보정·날짜 넘김)는 사용자의 변경이 아니다
    c.dirty=true; setMeta(c,{dirty:true,local:Date.now()});
    if (!Y.user) return;
    clearTimeout(c.t); c.t=setTimeout(()=>push(c),4000);
  }
  const lock=(c,f)=>(c.q=c.q.then(f,f));
  const push=c=>lock(c,()=>doPush(c));
  const pull=c=>lock(c,()=>doPull(c));
  async function doPush(c){
    if (!Y.sb||!Y.user||c.conflict||c.ready===false) return;
    clearTimeout(c.t);
    const g0=c.gen, s=snap(c), m=meta(c), at=new Date().toISOString();
    let res;
    try{
      res=m.remote
        ? await Y.sb.from(c.table).update({data:s,updated_at:at}).eq("user_id",Y.user.id).eq("updated_at",m.remote).select("updated_at")
        : await Y.sb.from(c.table).insert({user_id:Y.user.id,data:s,updated_at:at}).select("updated_at");
    }catch(e){ c.err="연결이 안 된다. 다시 연결되면 올린다."; paint(); return; }
    const {data,error}=res||{};
    if (error){
      if (c===CH.naru&&missing(error)){ c.ready=false; paint(); return; }
      if (error.code==="23505"){ return doPull(c); }        // 처음 올리려는데 서버에 이미 기록이 있다 → 받아 보고 판단
      c.err="저장 실패 · "+error.message; paint(); return;
    }
    const row=Array.isArray(data)?data[0]:data;
    if (!row){ return doPull(c); }                           // 그 사이 다른 기기가 올렸다: 덮지 않는다
    const still=c.gen!==g0;                                  // 올리는 동안 새 입력이 있었다
    c.dirty=still; c.at=Date.now(); c.err=""; c.ready=true; setMeta(c,{remote:row.updated_at,dirty:still});
    paint();
    if (still&&Y.user){ clearTimeout(c.t); c.t=setTimeout(()=>push(c),1500); }
  }
  async function doPull(c){
    if (!Y.sb||!Y.user||c.ready===false||c.conflict) return false;
    const g0=c.gen;
    let data,error;
    try{ ({data,error}=await Y.sb.from(c.table).select("data,updated_at").eq("user_id",Y.user.id).maybeSingle()); }catch(e){ c.err="연결이 안 된다. 다시 연결되면 올린다."; paint(); return false; }
    if (error){ if (c===CH.naru&&missing(error)){ c.ready=false; paint(); return false; } c.err="불러오기 실패 · "+error.message; paint(); return false; }
    c.ready=true;
    const m=meta(c);
    if (!data||!data.data||!data.data.keys){ setMeta(c,{remote:null}); await doPush(c); return false; }
    if (m.remote===data.updated_at){ if (m.dirty||c.dirty) await doPush(c); else { c.at=Date.now(); c.err=""; paint(); } return false; }
    // 서버가 이 기기가 아는 것과 다르다
    const here=snap(c).keys, there=srvKeys(c,data.data);
    if (same(here,there)){ c.dirty=false; setMeta(c,{remote:data.updated_at,dirty:false}); c.at=Date.now(); c.err=""; paint(); return false; }
    const localChanged=(m.remote?(!!m.dirty||c.dirty):localHas(c))||c.gen!==g0;
    if (!localChanged){
      if (!LEG.backup(c.name+" · 다른 기기 기록을 받기 전")){ c.err="저장 공간이 부족해 백업을 만들지 못했다. 서버 기록을 받지 않고 이 기기 기록을 그대로 둔다."; paint(); return false; }
      try{ apply(c,data.data); }catch(e){ c.err="서버 기록을 저장하지 못해 이 기기 기록을 그대로 둔다."; paint(); return false; }
      c.dirty=false; setMeta(c,{remote:data.updated_at,dirty:false,local:Date.now()}); Y.frozen=true; return true;
    }
    c.conflict={remote:data,here:summary(c,here),there:summary(c,data.data.keys||{})}; paint(); return false;
  }
  async function pullAll(){
    Y.armed=true;
    const a=await pull(CH.rec), b=await pull(CH.naru);
    if (a||b){ try{ sessionStorage.setItem("sdk54-syncmsg","다른 기기 기록을 불러왔다. 이 기기의 이전 기록은 백업에 남겼다."); }catch(e){} location.reload(); }
  }
  async function resolve(k,which){
    const c=CH[k], x=c&&c.conflict; if (!x) return;
    if (which==="there"){
      if (!LEG.backup(c.name+" · 서버 기록으로 바꾸기 전")){ Y.msg="저장 공간이 부족해 백업을 만들지 못했다. 바꾸지 않았다."; paint(); return; }
      try{ apply(c,x.remote.data); }catch(e){ Y.msg="서버 기록을 저장하지 못했다. 이 기기 기록을 그대로 둔다."; paint(); return; }
      c.conflict=null; c.dirty=false; setMeta(c,{remote:x.remote.updated_at,dirty:false,local:Date.now()}); Y.frozen=true;
      try{ sessionStorage.setItem("sdk54-syncmsg","서버 기록으로 바꿨다. 이 기기의 기록은 백업에 남겼다."); }catch(e){} location.reload(); return;
    }
    // 이 기기 기록을 쓰기로: 서버 쪽은 이 기기 백업에 남긴 뒤, 그 서버 버전일 때만 올린다
    if (!LEG.backup(c.name+" · 버린 서버 기록",srvKeys(c,x.remote.data))){ Y.msg="저장 공간이 부족해 서버 기록을 백업하지 못했다. 올리지 않았다."; paint(); return; }
    c.conflict=null; c.dirty=true; setMeta(c,{remote:x.remote.updated_at,dirty:true}); Y.msg=""; await push(c);
  }
  async function init(){
    LEG.onChange=null;   // sdk2 변경은 아래 저장소 감시가 알린다 (값이 같은 저장은 변경이 아니다)
    try{ const m=sessionStorage.getItem("sdk54-syncmsg"); if (m){ sessionStorage.removeItem("sdk54-syncmsg"); Y.msg=m; setTimeout(()=>UI.toast(m,4000),600); } }catch(e){}
    [CH.rec,CH.naru].forEach(c=>{ c.dirty=!!meta(c).dirty; });
    setTimeout(()=>{ if (!Y.user) Y.armed=true; },0);   // 로그인 안 했으면 시작 직후부터 변경을 센다
    if (!CFG.url||!CFG.anonKey||!window.supabase){ Y.state="nocfg"; return; }
    try{
      Y.sb=window.supabase.createClient(CFG.url,CFG.anonKey,{auth:{persistSession:true,autoRefreshToken:true,storageKey:"ink-auth"}});
      const {data}=await Y.sb.auth.getSession(); Y.user=data.session?data.session.user:null; Y.state=Y.user?"in":"out"; paint();
      if (Y.user) pullAll();
      Y.sb.auth.onAuthStateChange((ev,ses)=>{ const was=Y.user; Y.user=ses?ses.user:null; if (!was&&Y.user){ Y.state="in"; paint(); pullAll(); } if (!Y.user){ Y.state="out"; paint(); } });
      document.addEventListener("visibilitychange",()=>{ if (!Y.user) return; if (document.hidden){ [CH.rec,CH.naru].forEach(c=>{ if (c.dirty) push(c); }); } else pullAll(); });
      window.addEventListener("online",()=>{ if (Y.user) pullAll(); });
    }catch(e){ Y.state="nocfg"; }
  }
  /* 저장소 감시: sdk2-*·sdk3-* 키가 실제로 바뀔 때만 변경으로 센다 */
  (function hook(){ try{
    const S=Storage.prototype, o=S.setItem, r=S.removeItem;
    S.setItem=function(k,v){ const w=this===window.localStorage&&chOf(k);
      if (w&&Y.frozen&&!Y.applying&&mine(w,k)) return;   // 서버 기록으로 바꾼 뒤 새로고침 전까지: 화면에 남은 옛 상태가 다시 쓰지 못하게
      const old=w?this.getItem(k):null; o.call(this,k,v); if (w&&old!==String(v)) changed(k); };
    S.removeItem=function(k){ const w=this===window.localStorage&&chOf(k); const had=w&&this.getItem(k)!==null; r.call(this,k); if (had) changed(k); };
  }catch(e){} })();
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
  /* 로그아웃: 안 올린 변경이 있으면 먼저 올려 본다. 올리지 못하면(충돌·연결 실패) 이 기기 기록은 그대로 두고 알린다 */
  async function out(){
    for (const c of [CH.rec,CH.naru]) if (c.dirty) await push(c);
    const left=[CH.rec,CH.naru].filter(c=>c.dirty&&c.ready!==false);
    await Y.sb.auth.signOut();
    [CH.rec,CH.naru].forEach(c=>{ try{ localStorage.removeItem(c.meta); }catch(e){} c.conflict=null; c.err=""; });
    Y.user=null; Y.state="out"; Y.msg=left.length?"올리지 못한 "+left.map(c=>c.name).join("·")+"은 이 기기에 그대로 남아 있다. 다시 로그인하면 비교한다.":""; paint();
  }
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
  return {init,card,bind,push,pull,pullAll,resolve,get Y(){ return Y; },CH,snap,apply,summary,localHas,meta};
})();
