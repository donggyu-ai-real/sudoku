  /* ================= 계정 · 기록 동기화 (Supabase) ================= */
  const SB_CFG = window.SDK_CONFIG || {};
  const SY = {sb:null, user:null, state:"off", msg:"", at:0, dirty:false, t:null, step:"email", email:"", busy:false, conflict:null};
  const SY_SKIP = ["sdk2-fresh31","sdk2-sync","sdk2-opts"];
  const syKeys = () => Object.keys(localStorage).filter(k=>k.indexOf("sdk2-")===0 && SY_SKIP.indexOf(k)<0);
  function sySnap(){ const d={}; syKeys().forEach(k=>d[k]=localStorage.getItem(k)); return {v:1, savedAt:Date.now(), keys:d}; }
  function syApply(data){
    syKeys().forEach(k=>localStorage.removeItem(k));
    Object.entries(data.keys||{}).forEach(([k,v])=>{ if (k.indexOf("sdk2-")===0 && SY_SKIP.indexOf(k)<0) localStorage.setItem(k,v); });
    localStorage.setItem("sdk2-fresh31","1");
  }
  const syMeta = () => { try{ return JSON.parse(localStorage.getItem("sdk2-sync")||"{}"); }catch(e){ return {}; } };
  const sySetMeta = m => { try{ localStorage.setItem("sdk2-sync",JSON.stringify(Object.assign(syMeta(),m))); }catch(e){} };
  function sySummary(keys){
    try{
      const r=JSON.parse(keys["sdk2-rec"]||"{}"), p=JSON.parse(keys["sdk2-pet"]||"null");
      const n=[1,2,3,4,5].reduce((a,l)=>a+((r[l]||{}).n||0),0);
      return n+"판"+(p?" · 잉크 친구 Lv "+petLevel(p.xp):"");
    }catch(e){ return "알 수 없음"; }
  }
  window.__sdkChanged = k => {
    if (!SY.user || SY_SKIP.indexOf("sdk2-"+k)>=0) return;
    SY.dirty=true; sySetMeta({local:Date.now()});
    clearTimeout(SY.t); SY.t=setTimeout(syPush, k==="game"?30000:4000);
  };
  async function syPush(){
    if (!SY.sb||!SY.user||SY.conflict) return;
    clearTimeout(SY.t);
    const snap=sySnap();
    const {data,error}=await SY.sb.from("saves").upsert({user_id:SY.user.id,data:snap,updated_at:new Date().toISOString()}).select("updated_at").single();
    if (error){ SY.state="err"; SY.msg="저장 실패 · "+error.message; syPaint(); return; }
    SY.dirty=false; SY.at=Date.now(); SY.state="ok"; sySetMeta({remote:data.updated_at, local:snap.savedAt});
    syPaint();
  }
  async function syPull(first){
    if (!SY.sb||!SY.user) return;
    const {data,error}=await SY.sb.from("saves").select("data,updated_at").eq("user_id",SY.user.id).maybeSingle();
    if (error){ SY.state="err"; SY.msg="불러오기 실패 · "+error.message; syPaint(); return; }
    const meta=syMeta(), localHas=(()=>{ try{ const r=JSON.parse(localStorage.getItem("sdk2-rec")||"{}"), p=JSON.parse(localStorage.getItem("sdk2-pet")||"null"); const m=JSON.parse(localStorage.getItem("sdk2-mr")||"null"); return [1,2,3,4,5].some(l=>(r[l]||{}).n>0) || !!(p&&p.xp>0) || !!(m&&m.ng>0); }catch(e){ return true; } })();
    if (!data){ await syPush(); return; }
    if (!((data.data||{}).keys||{})["sdk2-mr"]){ await syPush(); return; }   // 무림 이전 기록은 버림
    if (meta.remote===data.updated_at){ if (SY.dirty||meta.local>(Date.parse(meta.remote)||0)) await syPush(); else { SY.state="ok"; SY.at=Date.now(); syPaint(); } return; }
    // 서버에 다른 기기 기록이 있음
    const localChangedSinceSync = meta.remote ? (meta.local||0) > (Date.parse(meta.remote)||0)+2000 : localHas;
    if (!localChangedSinceSync){ syApply(data.data); sySetMeta({remote:data.updated_at, local:Date.now()}); syReload("다른 기기 기록을 불러왔어요"); return; }
    if (!meta.remote && !localHas){ syApply(data.data); sySetMeta({remote:data.updated_at, local:Date.now()}); syReload("저장된 기록을 불러왔어요"); return; }
    SY.conflict={remote:data, here:sySummary(sySnap().keys), there:sySummary(data.data.keys||{})};
    SY.state="conflict"; syPaint();
  }
  function syReload(msg){ try{ sessionStorage.setItem("sdk2-syncmsg",msg); }catch(e){} location.reload(); }
  async function syResolve(which){
    const c=SY.conflict; if(!c) return; SY.conflict=null;
    if (which==="there"){ syApply(c.remote.data); sySetMeta({remote:c.remote.updated_at, local:Date.now()}); syReload("서버 기록으로 바꿨어요"); }
    else { sySetMeta({remote:c.remote.updated_at}); await syPush(); }
  }
  async function syInit(){
    if (!SB_CFG.url || !SB_CFG.anonKey || !window.supabase){ SY.state="nocfg"; return; }
    SY.sb=window.supabase.createClient(SB_CFG.url, SB_CFG.anonKey, {auth:{persistSession:true, autoRefreshToken:true, storageKey:"ink-auth"}});
    const {data}=await SY.sb.auth.getSession();
    SY.user=data.session?data.session.user:null;
    SY.state=SY.user?"sync":"out"; syPaint();
    if (SY.user) syPull(true);
    SY.sb.auth.onAuthStateChange((ev,ses)=>{ const was=SY.user; SY.user=ses?ses.user:null; if(!was&&SY.user){ SY.state="sync"; syPaint(); syPull(true); } if(!SY.user){ SY.state="out"; syPaint(); } });
    document.addEventListener("visibilitychange",()=>{ if (!SY.user) return; if (document.hidden){ if (SY.dirty) syPush(); } else syPull(false); });
    try{ const m=sessionStorage.getItem("sdk2-syncmsg"); if(m){ sessionStorage.removeItem("sdk2-syncmsg"); SY.msg=m; } }catch(e){}
  }
  async function syAuth(mode){
    const em=(($("syEmail")||{}).value||"").trim(), pw=(($("syPw")||{}).value||"");
    if(!/^\S+@\S+\.\S+$/.test(em)){ SY.msg="이메일 주소를 확인해 주세요"; syPaint(); return; }
    if(pw.length<6){ SY.msg="비밀번호는 6자 이상이에요"; SY.email=em; syPaint(); return; }
    SY.busy=true; SY.email=em; SY.msg=""; syPaint();
    const r = mode==="up" ? await SY.sb.auth.signUp({email:em,password:pw}) : await SY.sb.auth.signInWithPassword({email:em,password:pw});
    SY.busy=false;
    if (r.error){
      const m=r.error.message||"";
      SY.msg = /Invalid login/i.test(m) ? "이메일이나 비밀번호가 맞지 않아요. 처음이면 '처음이에요'를 눌러 주세요"
             : /already registered/i.test(m) ? "이미 가입된 이메일이에요. 로그인을 눌러 주세요"
             : /confirm/i.test(m) ? "메일 확인이 켜져 있어요. Supabase에서 Confirm email을 꺼 주세요"
             : /rate/i.test(m) ? "잠시 후 다시 시도해 주세요" : "로그인 실패 · "+m;
      syPaint(); return;
    }
    if (mode==="up" && !r.data.session){ SY.msg="가입은 됐는데 메일 확인이 필요해요. Supabase에서 Confirm email을 꺼 주세요"; syPaint(); return; }
    SY.msg="";
  }
  async function syOut(){ if(SY.dirty) await syPush(); await SY.sb.auth.signOut(); localStorage.removeItem("sdk2-sync"); SY.user=null; SY.state="out"; syPaint(); }
  function syCard(){
    if (SY.state==="nocfg") return "";
    let b='';
    if (!SY.user){
      b='<p class="muted">로그인하면 휴대폰과 PC 기록이 하나로 이어져요.</p><div class="syrow"><input id="syEmail" type="email" inputmode="email" autocomplete="email" placeholder="이메일" value="'+bxEsc(SY.email)+'"><input id="syPw" type="password" autocomplete="current-password" placeholder="비밀번호 (6자 이상)"></div><div class="syrow"><button class="btn ink" data-h="syin"'+(SY.busy?" disabled":"")+'>로그인</button><button class="btn" data-h="syup"'+(SY.busy?" disabled":"")+'>처음이에요 · 가입</button></div>';
    } else if (SY.conflict){
      b='<p>이 기기와 서버에 서로 다른 기록이 있어요. 어느 쪽을 쓸까요?</p><div class="sycf"><button class="btn" data-h="syhere"><b>이 기기 기록</b><small>'+SY.conflict.here+'</small></button><button class="btn" data-h="sythere"><b>서버 기록</b><small>'+SY.conflict.there+'</small></button></div><p class="muted">고르지 않은 쪽 기록은 사라져요.</p>';
    } else {
      const st = SY.state==="err" ? '<span class="syerr">'+bxEsc(SY.msg)+'</span>' : SY.dirty ? "저장 대기 중" : SY.at ? "동기화됨 · "+new Date(SY.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"}) : "확인 중…";
      b='<div class="syme"><b>'+bxEsc(SY.user.email||"")+'</b><small>'+st+'</small></div><div class="syrow"><button class="btn" data-h="synow">지금 동기화</button><button class="btn" data-h="syout">로그아웃</button></div>';
    }
    return '<div class="card sycard petx" id="syCard"><h3>계정 <small>'+(SY.user?"기록 동기화":"선택")+'</small></h3>'+b+(SY.msg&&SY.state!=="err"&&!SY.conflict?'<p class="symsg">'+bxEsc(SY.msg)+'</p>':'')+'</div>';
  }
  function syPaint(){ const c=$("syCard"); if (c) c.outerHTML=syCard(); }
  function syClick(k){
    if (k==="syin") syAuth("in"); if (k==="syup") syAuth("up");
    if (k==="synow") syPull(false); if (k==="syout") syOut();
    if (k==="syhere") syResolve("here"); if (k==="sythere") syResolve("there");
  }

