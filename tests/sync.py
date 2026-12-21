# 계정 동기화 검사 (가짜 Supabase): python3 tests/sync.py  (qa.html 필요)
# 실제 서버에는 접속하지 않는다. 브라우저 안에 saves / naru_saves 표를 흉내 낸다.
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json
ROOT=Path(__file__).resolve().parent.parent
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1; print('통과 ·',n)
    else: bad+=1; print('✗',n,i)
FAKE="""
window.SDK_CONFIG={url:"https://fake.supabase.co",anonKey:"sb_publishable_test"};
(function(){
  const K="__fakesrv"; const load=()=>JSON.parse(sessionStorage.getItem(K)||'{"user":null,"tables":{"saves":{},"naru_saves":null},"calls":[],"down":false}'); const save=s=>sessionStorage.setItem(K,JSON.stringify(s));
  window.__srv={get:load,set:save};
  function q(table){
    const st={table,f:{},op:"get"};
    const miss=()=>({data:null,error:{code:"PGRST205",message:"Could not find the table 'public."+table+"' in the schema cache"}});
    async function run(){
      let s=load(); if (s.down) throw new Error("network");
      if (s.lag) await new Promise(r=>setTimeout(r,s.lag));
      s=load(); if (s.down) throw new Error("network");
      if (s.tables[table]==null) return miss();
      const T=s.tables[table], at=new Date(Date.now()+1).toISOString();
      if (st.op==="get"){ s.calls.push({op:"get",table}); save(s); return {data:T[st.f.user_id]||null,error:null}; }
      if (st.op==="up"){ T[st.row.user_id]={data:st.row.data,updated_at:at}; s.calls.push({op:"up",table,keys:Object.keys(st.row.data.keys||{})}); save(s); return {data:[{updated_at:at}],error:null}; }
      if (st.op==="ins"){ if (T[st.row.user_id]){ s.calls.push({op:"ins-dup",table}); save(s); return {data:null,error:{code:"23505",message:"duplicate key value"}}; }
        T[st.row.user_id]={data:st.row.data,updated_at:at}; s.calls.push({op:"up",table,keys:Object.keys(st.row.data.keys||{})}); save(s); return {data:[{updated_at:at}],error:null}; }
      if (st.op==="upd"){ const r=T[st.f.user_id]; if (!r||(st.f.updated_at!==undefined&&r.updated_at!==st.f.updated_at)){ s.calls.push({op:"upd-miss",table}); save(s); return {data:[],error:null}; }
        T[st.f.user_id]={data:st.row.data,updated_at:at}; s.calls.push({op:"up",table,keys:Object.keys(st.row.data.keys||{})}); save(s); return {data:[{updated_at:at}],error:null}; }
    }
    const api={
      upsert(row){ st.op="up"; st.row=row; return api; }, update(row){ st.op="upd"; st.row=row; return api; }, insert(row){ st.op="ins"; st.row=row; return api; },
      select(){ return api; }, eq(k,v){ st.f[k]=v; return api; },
      then(ok,no){ return run().then(ok,no); },
      async single(){ const r=await run(); return r.error?r:{data:Array.isArray(r.data)?r.data[0]||null:r.data,error:null}; },
      async maybeSingle(){ return run(); }
    };
    return api;
  }
  // 백업 쓰기 실패 흉내: sessionStorage.failbackup=1 이면 sdk54-backup 쓰기가 저장 공간 부족으로 실패한다
  const _set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){ if (k==="sdk54-backup"&&sessionStorage.getItem("failbackup")) { const e=new Error("QuotaExceededError"); e.name="QuotaExceededError"; throw e; } return _set.call(this,k,v); };
  window.supabase={createClient(){ return {
    from:q,
    auth:{ async getSession(){ const s=load(); return {data:{session:s.user?{user:s.user}:null}}; },
      onAuthStateChange(){}, async signInWithPassword({email}){ const s=load(); s.user={id:"u1",email}; save(s); return {data:{session:{user:s.user}},error:null}; },
      async signUp({email}){ return this.signInWithPassword({email}); }, async signOut(){ const s=load(); s.user=null; save(s); } } }; } };
})();
"""
REC2={"lv5":1,"2":{"n":5,"best":380,"sum":2200,"top":92,"clean":2,"pts":5000},"hist":[{"d":"12/2 09:00","l":2,"t":400,"m":0,"h":0,"s":92,"g":"A","p":1104,"ts":1764633600000}],"rating":{"r":1130,"peak":1130,"hist":[{"r":1130,"p":1130,"l":2}]}}
def page(b,srv):
    ctx=b.new_context(viewport=dict(width=390,height=844)); ctx.add_init_script(FAKE); p=ctx.new_page(); err=[]; p.on('pageerror',lambda x:err.append(str(x)))
    p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(200)
    p.evaluate("(s)=>{localStorage.clear();sessionStorage.setItem('__fakesrv',JSON.stringify(s));localStorage.setItem('sdk3-naru-preview54',JSON.stringify(Object.assign(GROW.fresh(),{seen:{intro:1,r51:1}})))}",srv)
    p.reload(); p.wait_for_timeout(1800); return p,err
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    # A. 로그아웃 상태: 기록·놀이 정상, 서버 호출 없음
    p,err=page(b,{"user":None,"tables":{"saves":{},"naru_saves":None},"calls":[],"down":False}); e=p.evaluate
    e("FREE.start(1,false)"); e("__v50.ffill({total:200})"); p.wait_for_timeout(1200)
    T('로그아웃: 자유 스도쿠 실전 기록이 남는다',e("JSON.parse(localStorage.getItem('sdk2-rec')).hist.length")==1)
    T('로그아웃: 서버 호출 없음',len(e("__srv.get().calls"))==0)
    e("SETTINGS.open()"); T('로그아웃: 설정에 로그인 칸',e("!!document.querySelector('#acc [data-in]')"))
    T('로그아웃: 페이지 오류 없음',not err,err[:2])
    p.context.close()
    # B. 로그인 · 이 기기 비어 있음 · 서버에 다른 기기 기록(무협 진행 sdk2-mr 없음) → 받아 온다(예전 규칙처럼 버리지 않는다)
    srv={"user":{"id":"u1","email":"a@b.c"},"tables":{"saves":{"u1":{"data":{"v":1,"savedAt":1,"keys":{"sdk2-rec":json.dumps(REC2),"sdk2-learned":json.dumps(["box"])}},"updated_at":"2026-12-17T00:00:00.000Z"}},"naru_saves":None},"calls":[],"down":False}
    p,err=page(b,srv); e=p.evaluate; p.wait_for_timeout(1500)
    T('다른 기기 풀이 기록을 받아 온다 (sdk2-mr 없어도)',e("(JSON.parse(localStorage.getItem('sdk2-rec')||'{}').hist||[]).length")==1 and e("JSON.parse(localStorage.getItem('sdk2-learned')||'[]')[0]")=='box')
    T('받기 전 이 기기 기록을 백업',e("LEG.backups().some(x=>/받기 전/.test(x.why))"))
    T('강호 진행 표가 없으면: 이 기기에만 저장, 설정에 알림',e("SYNC.CH.naru.ready")==False and e("SETTINGS.open(),document.querySelector('#acc').innerText.includes('표가 아직 없다')"))
    e("FREE.start(1,false)"); e("__v50.ffill({total:200})"); p.wait_for_timeout(1200)
    e("SYNC.push(SYNC.CH.rec)"); p.wait_for_timeout(600)
    up=[c for c in e("__srv.get().calls") if c['op']=='up']
    T('풀이 기록만 saves 에 올린다 (sdk3 섞이지 않음, v41 형식 v:1)',up and all(k.startswith('sdk2-') for c in up if c['table']=='saves' for k in c['keys']) and e("__srv.get().tables.saves.u1.data.v")==1,up[-1:] if up else up)
    T('saves 에 올린 기록에 방금 판이 들어 있다',len(json.loads(e("__srv.get().tables.saves.u1.data.keys['sdk2-rec']"))['hist'])==2)
    T('설정(sdk2-opts)은 올리지 않는다 (v41 과 같음)',all('sdk2-opts' not in c['keys'] for c in up))
    p.context.close()
    # C. 강호 진행 표가 있으면 sdk3 는 naru_saves 로 따로 올린다
    srv={"user":{"id":"u1","email":"a@b.c"},"tables":{"saves":{},"naru_saves":{}},"calls":[],"down":False}
    p,err=page(b,srv); e=p.evaluate; p.wait_for_timeout(1200)
    e("(()=>{const S=UI.st.S;S.ng=33;UI.st.set(S)})()"); e("SYNC.push(SYNC.CH.naru)"); p.wait_for_timeout(600)
    ns=e("__srv.get().tables.naru_saves.u1")
    T('강호 진행은 naru_saves 에 (sdk3 키만)',ns and all(k.startswith('sdk3-') for k in ns['data']['keys']) and len(ns['data']['keys'])>0, ns and list(ns['data']['keys']))
    T('saves 행에는 sdk3 가 없다',all(not k.startswith('sdk3-') for r in e("Object.values(__srv.get().tables.saves)") for k in r['data']['keys']))
    p.context.close()
    # D. 충돌: 이 기기도 바뀌고 서버도 바뀜 → 고르게 한다. 고르지 않은 쪽은 백업에 남는다
    srv={"user":{"id":"u1","email":"a@b.c"},"tables":{"saves":{"u1":{"data":{"v":1,"savedAt":1,"keys":{"sdk2-rec":json.dumps(REC2)}},"updated_at":"2026-12-17T05:00:00.000Z"}},"naru_saves":None},"calls":[],"down":False}
    ctx=b.new_context(viewport=dict(width=390,height=844)); ctx.add_init_script(FAKE); p=ctx.new_page(); e=p.evaluate
    p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(200)
    e("(s)=>{localStorage.clear();sessionStorage.setItem('__fakesrv',JSON.stringify(s));localStorage.setItem('sdk3-naru-preview54',JSON.stringify(Object.assign(GROW.fresh(),{seen:{intro:1,r51:1}})));localStorage.setItem('sdk2-rec',JSON.stringify({lv5:1,1:{n:1,best:300,sum:300,top:80,clean:1,pts:800},hist:[{d:'12/3 10:00',l:1,t:300,m:0,h:0,s:80,g:'B',p:800,ts:1764720000000}]}));localStorage.setItem('sdk2-sync',JSON.stringify({remote:'2026-12-16T00:00:00.000Z',dirty:true,local:Date.now()}))}",srv)
    p.reload(); p.wait_for_timeout(1800); e("SETTINGS.open()"); p.wait_for_timeout(300)
    T('충돌이면 고르게 한다 (자동으로 덮지 않는다)',e("!!SYNC.CH.rec.conflict") and e("document.querySelectorAll('#acc [data-res]').length")==2)
    T('충돌 중에는 올리지 않는다',not any(c['op']=='up' for c in e("__srv.get().calls")))
    p.locator('#acc [data-res][data-w="here"]').click(); p.wait_for_timeout(800)
    T('이 기기 기록을 고르면: 서버 쪽은 이 기기 백업에 남기고 올린다',e("LEG.backups().some(x=>/버린 서버 기록/.test(x.why))") and json.loads(e("__srv.get().tables.saves.u1.data.keys['sdk2-rec']"))['hist'][0]['l']==1)
    ctx.close()
    # E. 네트워크가 끊겨도 놀이는 그대로
    srv={"user":{"id":"u1","email":"a@b.c"},"tables":{"saves":{},"naru_saves":None},"calls":[],"down":True}
    p,err=page(b,srv); e=p.evaluate; p.wait_for_timeout(800)
    e("FREE.start(1,false)"); e("__v50.ffill({total:200})"); p.wait_for_timeout(1200)
    T('연결 실패: 기록은 이 기기에 남고 오류 없음',e("JSON.parse(localStorage.getItem('sdk2-rec')).hist.length")==1 and not err,err[:2])
    e("SETTINGS.open()"); T('연결 실패를 설정에 알린다',"연결" in e("document.querySelector('#acc').innerText"))
    p.context.close()
    # F. 로그인 화면에서 로그인
    p,err=page(b,{"user":None,"tables":{"saves":{},"naru_saves":None},"calls":[],"down":False}); e=p.evaluate
    e("SETTINGS.open()"); p.fill('#acc [data-em]','me@x.com'); p.fill('#acc [data-pw]','secret1'); p.locator('#acc [data-in]').click(); p.wait_for_timeout(1200)
    T('로그인하면 계정이 보인다',"me@x.com" in e("document.querySelector('#acc').innerText") or e("!!SYNC.Y.user"))

    # ───── v54.1 데이터 보호 ─────
    K='sdk3-naru-preview54'
    def naru(ng,games=0):
        return json.dumps({"v":2,"ng":ng,"games":[{"k":"x"}]*games,"seen":{"intro":1,"r51":1}})
    def boot(srv,local,sess=None):
        ctx=b.new_context(viewport=dict(width=390,height=844)); ctx.add_init_script(FAKE); p=ctx.new_page(); err=[]; p.on('pageerror',lambda x:err.append(str(x)))
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(200)
        p.evaluate("([s,l,ss])=>{localStorage.clear();sessionStorage.clear();sessionStorage.setItem('__fakesrv',JSON.stringify(s));for(const k in l) localStorage.setItem(k,l[k]);for(const k in (ss||{})) sessionStorage.setItem(k,ss[k]);}",[srv,local,sess])
        p.reload(); p.wait_for_timeout(1800); return p,err
    def S(p): return p.evaluate("__srv.get()")
    def srvng(p): return json.loads(S(p)['tables']['naru_saves']['u1']['data']['keys'][K])['ng']
    R0="2026-12-18T00:00:00.000Z"; R1="2026-12-20T00:00:00.000Z"
    U={"id":"u1","email":"a@b.c"}
    def row(ng,at,games=0): return {"data":{"v":1,"savedAt":1,"keys":{K:naru(ng,games)}},"updated_at":at}
    # G. 동시 수정: 서버는 다른 기기가 올린 75년(R1), 이 기기는 R0 때의 12년에서 더 진행 → 덮지 않고 고르게 한다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(75,R1,9)}},"calls":[],"down":True}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False})}); e=p.evaluate
    e("(()=>{const S=UI.st.S;S.ng=13;UI.st.set(S)})()")
    e("(()=>{const s=__srv.get();s.down=false;__srv.set(s)})()")
    e("SYNC.push(SYNC.CH.naru)"); p.wait_for_timeout(800)
    T('동시 수정: 예전 기기의 올리기가 서버 75년을 덮지 않는다',srvng(p)==75,srvng(p))
    T('동시 수정: 덮지 않고 충돌로 묻는다',e("!!SYNC.CH.naru.conflict"))
    T('동시 수정: 이 기기 진행도 그대로',e("UI.st.S.ng")==13)
    e("SETTINGS.open()"); p.wait_for_timeout(200)
    T('동시 수정: 설정에 양쪽 요약(내공) 표시',"75" in e("document.querySelector('#acc').innerText") or "칠십" in e("document.querySelector('#acc').innerText") or e("document.querySelectorAll('#acc [data-res]').length")==2)
    p.locator('#acc [data-res][data-w="there"]').click(); p.wait_for_timeout(2200); e=p.evaluate
    T('서버 기록을 고르면 75년으로 바뀌고, 이 기기 13년은 백업에 남는다',e("UI.st.S.ng")==75 and e(f"LEG.backups().some(x=>JSON.parse(x.keys['{K}']||'{{}}').ng===13)"))
    T('바꾼 뒤 다시 올리지 않았다 (서버 그대로)',srvng(p)==75)
    p.context.close()
    # G2. 같은 상황에서 이 기기가 아무것도 안 바꿨으면: 충돌 없이 서버 75년을 받는다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(75,R1,9)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False})}); p.wait_for_timeout(1500); e=p.evaluate
    T('안 바꾼 예전 기기는 서버 75년을 받는다',e("UI.st.S.ng")==75 and not e("SYNC.CH.naru.conflict"))
    T('받은 뒤 서버를 덮지 않는다',srvng(p)==75 and not any(c['op']=='up' and c['table']=='naru_saves' for c in S(p)['calls']))
    p.wait_for_timeout(5000)
    T('다시 열어도 저장만으로는 변경으로 세지 않는다 (올리기 없음)',not any(c['op']=='up' and c['table']=='naru_saves' for c in S(p)['calls']) and not e("SYNC.meta(SYNC.CH.naru).dirty"),[c for c in S(p)['calls'] if c['table']=='naru_saves'])
    p.context.close()
    # H. 완주 기록 없이 진행 중인 자유 스도쿠 판만 있는 기기 → 서버 기록을 받아도 그 판은 남는다
    srv={"user":U,"tables":{"saves":{"u1":{"data":{"v":1,"savedAt":1,"keys":{"sdk2-rec":json.dumps(REC2)}},"updated_at":R1}},"naru_saves":{"u1":row(40,R1,3)}},"calls":[],"down":False}
    ctx=b.new_context(viewport=dict(width=390,height=844)); ctx.add_init_script(FAKE); p=ctx.new_page(); e=p.evaluate
    p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(200)
    e("(s)=>{localStorage.clear();sessionStorage.clear();sessionStorage.setItem('__fakesrv',JSON.stringify(Object.assign({},s,{user:null})))}",srv)
    p.reload(); p.wait_for_timeout(1500)
    e(f"localStorage.setItem('{K}',JSON.stringify(Object.assign(GROW.fresh(),{{seen:{{intro:1,r51:1}}}})))"); p.reload(); p.wait_for_timeout(1500)
    e("FREE.start(2,false)"); p.wait_for_timeout(300); i=e("__v50.F.puz.findIndex(v=>!v)"); e(f"FREE.select({i})"); e("FREE.press(__v50.F.sol[%d])"%i); e("FREE.save()"); fg=e("localStorage.getItem('sdk3-free-game')")
    e("(s)=>{const x=__srv.get();x.user=s;__srv.set(x)}",U); p.reload(); p.wait_for_timeout(2500); e=p.evaluate
    T('완주 기록 없는 기기: 서버 기록(강호 진행·풀이 기록)을 받는다',e("UI.st.S.ng")==40 and e("JSON.parse(localStorage.getItem('sdk2-rec')).hist.length")==1)
    T('완주 기록 없는 기기: 진행 중인 자유 스도쿠 판은 그대로 남는다',fg is not None and (lambda a,b:a['puz']==b['puz'] and a['val']==b['val'])(json.loads(fg),json.loads(e("localStorage.getItem('sdk3-free-game')")or'null') or {'puz':0,'val':0}))
    T('진행 중인 판은 서버에 올리지 않는다',all(not k.endswith('-game') for c in S(p)['calls'] if c['op']=='up' for k in c['keys']))
    ctx.close()
    # I. 백업 저장 실패: 기존 백업도, 이 기기 기록도 그대로. 서버 기록으로 바꾸지 않는다
    old_bk=json.dumps([{"at":1,"why":"예전 백업","keys":{K:naru(5)}}])
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(75,R1,9)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False}),"sdk54-backup":old_bk},{"failbackup":"1"}); p.wait_for_timeout(1200); e=p.evaluate
    T('백업 실패: 기존 백업을 지우지 않는다',e("localStorage.getItem('sdk54-backup')")==old_bk)
    T('백업 실패: 서버 기록으로 바꾸지 않는다 (12년 유지)',e("UI.st.S.ng")==12)
    T('백업 실패: 서버도 그대로',srvng(p)==75)
    e("SETTINGS.open()"); p.wait_for_timeout(200)
    T('백업 실패를 설정에 알린다',"저장 공간" in e("document.querySelector('#acc').innerText"))
    T('백업 실패: 가져오기도 하지 않는다',e("(()=>{try{LEG.importData({app:'sudoku',rec:{hist:[]}});return 'imported'}catch(e){return e.keep?'kept':'other'}})()")=='kept')
    p.context.close()
    # I2. 충돌에서 '이 기기'를 골랐는데 서버 기록 백업이 실패하면 올리지 않는다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(75,R1,9)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":True}),"sdk54-backup":old_bk},{"failbackup":"1"}); p.wait_for_timeout(1200); e=p.evaluate
    e("SETTINGS.open()"); p.wait_for_timeout(200); p.locator('#acc [data-res][data-w="here"]').click(); p.wait_for_timeout(800)
    T('충돌 · 이 기기 선택 + 백업 실패: 서버 75년을 덮지 않는다',srvng(p)==75 and e("localStorage.getItem('sdk54-backup')")==old_bk)
    p.context.close()
    # J. 올리는 동안 생긴 입력도 다시 올린다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(12,R0,2)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False})}); e=p.evaluate
    e("(()=>{const s=__srv.get();s.lag=900;__srv.set(s)})()")
    e("(()=>{const S=UI.st.S;S.ng=20;UI.st.set(S);SYNC.push(SYNC.CH.naru)})()"); p.wait_for_timeout(300)
    e("(()=>{const S=UI.st.S;S.ng=21;UI.st.set(S)})()"); p.wait_for_timeout(1200)
    T('올리는 중 입력: 첫 올리기 뒤에도 "안 올린 변경"으로 남는다',e("SYNC.CH.naru.dirty") or srvng(p)==21)
    p.wait_for_timeout(3500)
    T('올리는 중 입력: 결국 서버에 마지막 값(21)이 올라간다',srvng(p)==21,srvng(p))
    p.context.close()
    # K. 받는 동안 생긴 입력: 덮지 않고 묻는다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(12,R0,2)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False})}); e=p.evaluate
    e(f"(()=>{{const s=__srv.get();s.tables.naru_saves.u1={json.dumps(row(75,R1,9))};s.lag=900;__srv.set(s)}})()")
    e("void SYNC.pullAll()"); p.wait_for_timeout(300); e("(()=>{const S=UI.st.S;S.ng=14;UI.st.set(S)})()"); p.wait_for_timeout(1500)
    T('받는 중 입력: 이 기기 입력(14년)을 지우지 않는다',e("UI.st.S.ng")==14 and e(f"JSON.parse(localStorage.getItem('{K}')).ng")==14)
    T('받는 중 입력: 충돌로 묻는다',e("!!SYNC.CH.naru.conflict"))
    p.context.close()
    # L. 오프라인에서 진행 → 다시 연결되면 올린다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(12,R0,2)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False})}); e=p.evaluate
    e("(()=>{const s=__srv.get();s.down=true;__srv.set(s)})()")
    e("(()=>{const S=UI.st.S;S.ng=30;UI.st.set(S)})()"); e("SYNC.push(SYNC.CH.naru)"); p.wait_for_timeout(600)
    T('오프라인: 이 기기에 남고 안 올린 변경으로 표시',e("UI.st.S.ng")==30 and e("SYNC.meta(SYNC.CH.naru).dirty"))
    e("(()=>{const s=__srv.get();s.down=false;__srv.set(s)})()"); e("window.dispatchEvent(new Event('online'))"); p.wait_for_timeout(1500)
    T('다시 연결: 서버에 30년이 올라간다',srvng(p)==30 and not e("SYNC.meta(SYNC.CH.naru).dirty"))
    T('다시 연결: 페이지 오류 없음',not err,err[:2])
    p.context.close()
    # L2. 오프라인 동안 다른 기기도 올렸으면: 다시 연결될 때 덮지 않고 묻는다
    srv={"user":U,"tables":{"saves":{},"naru_saves":{"u1":row(12,R0,2)}},"calls":[],"down":False}
    p,err=boot(srv,{K:naru(12,2),"sdk3-sync":json.dumps({"remote":R0,"dirty":False})}); e=p.evaluate
    e("(()=>{const s=__srv.get();s.down=true;__srv.set(s)})()"); e("(()=>{const S=UI.st.S;S.ng=30;UI.st.set(S)})()"); e("SYNC.push(SYNC.CH.naru)"); p.wait_for_timeout(500)
    e(f"(()=>{{const s=__srv.get();s.down=false;s.tables.naru_saves.u1={json.dumps(row(75,R1,9))};__srv.set(s)}})()"); e("window.dispatchEvent(new Event('online'))"); p.wait_for_timeout(1500)
    T('오프라인 중 다른 기기가 올림: 덮지 않고 충돌',srvng(p)==75 and e("!!SYNC.CH.naru.conflict") and e("UI.st.S.ng")==30)
    p.context.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
