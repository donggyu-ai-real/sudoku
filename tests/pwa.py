# 설치형 웹앱·오프라인·업데이트 검사: python3 tests/pwa.py [v41 루트 폴더]
# 1) v41 이 설치·캐시된 상태에서 v54 로 바뀌면: 새 서비스 워커가 설치되고, 옛 캐시(numnote-*)가 지워지고, 알림이 뜨고, sdk2 기록이 그대로다
# 2) v54 는 한 번 연 뒤 네트워크가 끊겨도 열리고, 본 원화는 캐시에서 나온다
# 3) 원화 목록(index.json)과 화면(index.html)은 네트워크 먼저라 바뀐 내용이 바로 반영된다
from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,time,shutil,tempfile,json,os
ROOT=Path(__file__).resolve().parent.parent
import re
VER=re.search(r'const VER = "([^"]+)"',(ROOT/'sw.js').read_text()).group(1)
V41=Path(sys.argv[1]) if len(sys.argv)>1 else None
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1; print('통과 ·',n)
    else: bad+=1; print('✗',n,i)
d=Path(tempfile.mkdtemp()); site=d/'site'
subprocess.run([sys.executable,str(ROOT/'release.py'),str(d/'rel')],check=True,stdout=subprocess.DEVNULL)
def serve(src):
    if site.exists(): shutil.rmtree(site)
    shutil.copytree(src,site)
srv=None
try:
    if V41: serve(V41)
    else: serve(d/'rel')
    srv=subprocess.Popen([sys.executable,'-m','http.server','8790','--bind','127.0.0.1'],cwd=site,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    U='http://127.0.0.1:8790/'
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=['--no-sandbox']); ctx=b.new_context(viewport=dict(width=390,height=844)); p=ctx.new_page(); e=p.evaluate
        p.route('**/*supabase.co/**',lambda r:r.abort())
        if V41:
            p.goto(U); p.wait_for_timeout(2500)
            e("navigator.serviceWorker.register('sw.js')"); p.wait_for_timeout(1500)
            e("localStorage.setItem('sdk2-rec',JSON.stringify({lv5:1,2:{n:3,best:400,sum:1500,top:88,clean:1,pts:900},hist:[{d:'12/1 10:00',l:2,t:500,m:0,h:0,s:88,g:'A',p:1056,ts:1764550000000}]}));localStorage.setItem('sdk2-mr',JSON.stringify({v:2,ng:180}));localStorage.setItem('sdk2-fresh31','1');localStorage.setItem('ink-auth',JSON.stringify({access_token:'x.y.z',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+86400*30,refresh_token:'r',user:{id:'u-test',email:'me@example.com'}}))")
            p.reload(); p.wait_for_timeout(2000)
            mr0=e("localStorage.getItem('sdk2-mr')")   # v41 자신이 내공 단위를 옮겨 쓴 뒤의 값
            T('v41 서비스 워커 작동·캐시 numnote-*',e("caches.keys().then(k=>k.some(x=>x.startsWith('numnote')))") and e("!!navigator.serviceWorker.controller"))
            # v54.1: 필수 파일(원화 목록)이 빠진 배포가 나가도 v41 과 그 캐시가 그대로 남는다
            shutil.rmtree(site); shutil.copytree(d/'rel',site); (site/'assets/index.json').unlink()
            p.reload(); p.wait_for_timeout(4000)
            T('필수 파일 실패: 새 워커가 자리를 잡지 않고 옛 캐시(numnote-*)가 남는다',e("caches.keys().then(k=>k.some(x=>x.startsWith('numnote'))&&!k.includes('"+VER+"'))"),e("caches.keys()"))
            ctx.set_offline(True); p.reload(); p.wait_for_timeout(2500)
            T('필수 파일 실패 뒤에도 오프라인에서 빈 화면 없이 열린다 (옛 워커의 캐시)',len(e("document.body.innerText"))>20,e("document.title"))
            ctx.set_offline(False)
            # 파일을 v54 로 바꾼다 (같은 주소)
            shutil.rmtree(site); shutil.copytree(d/'rel',site)
            p.reload(); p.wait_for_timeout(3500)
            T('v54 로 바뀐 뒤 새 화면이 뜬다 (네트워크 먼저)',e("typeof NAV")=='object',e("document.title"))
            p.wait_for_timeout(2500)
            T('새 서비스 워커 활성 · 옛 캐시 삭제',e("caches.keys().then(k=>k.includes('"+VER+"')&&!k.some(x=>x.startsWith('numnote')))"),e("caches.keys()"))
            T('v41 기록 그대로 (sdk2-rec 풀이 기록 · sdk2-mr 무협 진행 한 글자도 안 바뀜)',e("JSON.parse(localStorage.getItem('sdk2-rec')).hist.length")>=1 and e("localStorage.getItem('sdk2-mr')")==mr0)
            T('v41 로그인 정보(ink-auth) 그대로: 같은 계정으로 이어진다',e("(JSON.parse(localStorage.getItem('ink-auth')||'{}').user||{}).id")=='u-test')
            T('v41 기록이 기록 탭에 보인다',e("NAV.go('rec'),STATS.history(),document.querySelector('.tt.hist tbody').innerText.includes('이전 기록')"))
        else:
            p.goto(U); p.wait_for_timeout(3500)
        p.reload(); p.wait_for_timeout(2500)
        T('v54 서비스 워커가 화면을 맡는다',e("!!navigator.serviceWorker.controller"))
        e("(()=>{const S=GROW.fresh();S.seen.intro=1;S.seen.r51=1;UI.st.set(S)})()"); e("NAV.go('kang')"); p.wait_for_timeout(3500)
        used=e("caches.open('"+VER+"').then(c=>c.keys()).then(ks=>ks.map(r=>r.url).filter(u=>u.includes('/assets/')&&u.includes('?v=')).length)")
        T('본 원화가 해시 주소로 캐시된다',used>0,used)
        ctx.set_offline(True); p.reload(); p.wait_for_timeout(3500)
        T('네트워크 없이도 열린다',e("typeof NAV")=='object' and e("!!document.querySelector('.scr')"))
        T('오프라인에서 본 원화가 그대로 나온다 (지도 그림)',e("[...document.querySelectorAll('.scene img')].filter(i=>i.complete&&i.naturalWidth>0).length")>0,e("[UI.cur,document.querySelectorAll('.scene img').length]"))
        ctx.set_offline(False)
        # 원화 목록을 바꾸면 다음 로드에 새 목록을 받는다
        ix=json.loads((site/'assets/index.json').read_text()); ix['files'].append('fig/__probe.webp'); (site/'assets/index.json').write_text(json.dumps(ix))
        p.reload(); p.wait_for_timeout(2500)
        T('바뀐 원화 목록(index.json)이 바로 반영된다',e("fetch('assets/index.json').then(r=>r.json()).then(j=>j.files.includes('fig/__probe.webp'))"))
        m=e("fetch('manifest.webmanifest').then(r=>r.json())")
        T('매니페스트: 범위·시작 주소 유지(설치 앱이 그대로 이어짐)',m['start_url']=='./' and m['scope']=='./' and m['display']=='standalone')
        T('운영 빌드에 검사 장치 없음',e("typeof window.__v50")=='undefined')
        b.close()
finally:
    if srv: srv.terminate()
    shutil.rmtree(d,ignore_errors=True)
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
