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
    const s=load(); const st={table,filter:null};
    const miss=()=>({data:null,error:{code:"PGRST205",message:"Could not find the table 'public."+table+"' in the schema cache"}});
    const api={
      upsert(row){ st.row=row; return api; }, select(){ return api; }, eq(k,v){ st.filter=v; return api; },
      async single(){ const s=load(); if (s.down) throw new Error("network"); if (s.tables[table]==null) return miss(); const at=new Date(Date.now()+1).toISOString(); s.tables[table][st.row.user_id]={data:st.row.data,updated_at:at}; s.calls.push({op:"up",table,keys:Object.keys(st.row.data.keys||{})}); save(s); return {data:{updated_at:at},error:null}; },
      async maybeSingle(){ const s=load(); if (s.down) throw new Error("network"); if (s.tables[table]==null) return miss(); s.calls.push({op:"get",table}); save(s); return {data:s.tables[table][st.filter]||null,error:null}; }
    };
    return api;
  }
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
    e("(s)=>{localStorage.clear();sessionStorage.setItem('__fakesrv',JSON.stringify(s));localStorage.setItem('sdk3-naru-preview54',JSON.stringify(Object.assign(GROW.fresh(),{seen:{intro:1,r51:1}})));localStorage.setItem('sdk2-rec',JSON.stringify({lv5:1,1:{n:1,best:300,sum:300,top:80,clean:1,pts:800},hist:[{d:'12/3 10:00',l:1,t:300,m:0,h:0,s:80,g:'B',p:800,ts:1764720000000}]}));localStorage.setItem('sdk2-sync',JSON.stringify({remote:'2026-12-16T00:00:00.000Z',local:Date.now()}))}",srv)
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
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
