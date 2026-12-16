# 실제 원화 사용 검사: python3 tests/art_real.py [기준 주소]
#   기준 주소를 주지 않으면 이 폴더를 로컬 서버로 연다. 미리보기 주소(…/v51/)를 주면 네트워크 경로·대소문자까지 본다.
# art.py 는 '가짜 그림'으로 대체 동작을 보는 검사이고, 이 파일은 실제 assets 가 화면마다 쓰이는지 본다.
from playwright.sync_api import sync_playwright
from pathlib import Path
import re, sys, subprocess, time, json
ROOT=Path(__file__).resolve().parent.parent
base=sys.argv[1] if len(sys.argv)>1 else None
srv=None
if not base:
    srv=subprocess.Popen([sys.executable,'-m','http.server','8771','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    base='http://127.0.0.1:8771/'
ok=bad=0; rows=[]
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
WHO=['me','oneArm','blackHat','ferry','master']; POSE=['idle','face','win','lose']
ALL="(()=>{let S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'jeong',ng:60});S.master.met=1;S.sch.jeong.dan=2;S.sch.jeong.tr=2;S.unlock.ferry=1;for(const k of ['oneArm','blackHat','ferry'])S.foes[k]=Object.assign({},S.foes[k]||{},{met:1,tries:1,wins:0,hist:[]});return S})()"
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); bad_req=[]; err=[]
        p.on('response',lambda r:bad_req.append(r.url) if r.status>=400 and '/assets/' in r.url else None)
        p.on('pageerror',lambda x:err.append(str(x)))
        p.goto(base+'index.html'); p.wait_for_timeout(300); e=p.evaluate
        key=e("Object.keys(localStorage).find(k=>k.startsWith('sdk3-naru'))") or 'sdk3-naru'
        e(f"localStorage.clear();localStorage.setItem('sdk3-naru',JSON.stringify({ALL}))"); p.reload(); p.wait_for_timeout(2500)
        # 1) 인물 원화 20장이 모두 실제로 읽히는지 (파일명 대소문자 포함)
        res=e("Promise.all("+json.dumps([f'fig/{a}-{b}.webp' for a in WHO for b in POSE])+".map(f=>ART.img(f).then(im=>[f,!!im&&im.naturalWidth])))")
        miss=[f for f,n in res if not n]
        T(f'{w} 인물 원화 {len(res)}장 읽힘',not miss,miss)
        # 2) 지도: 장소에 서 있는 인물
        for who in ['oneArm','blackHat','ferry','me']:
            T(f'{w} 지도에 {who} 원화',e(f'document.querySelectorAll(".scene .art .who-{who} img").length')>=1)
        # 3) 장소 시트 상반신
        for pid,who in [('hall','oneArm'),('bank','blackHat'),('pier','ferry'),('back','master')]:
            p.locator(f'.scene .spot[data-p="{pid}"]').click(force=True); p.wait_for_selector('#sheet canvas[data-av]'); p.wait_for_timeout(900)
            T(f'{w} 시트 {pid}: {who} 상반신 원화',e(f'(document.querySelector(\'#sheet canvas[data-av="{who}"]\')||{{dataset:{{}}}}).dataset.art')=='1')
            e('UI.sheetOff()')
        # 4) 장소 화면 초상
        for pid,who in [('bank','blackHat'),('back','master')]:
            e(f"PLACE.open('{pid}')"); p.wait_for_timeout(900)
            T(f'{w} 장소 {pid}: {who} 초상 원화',e(f'(document.querySelector(\'canvas[data-lk="{who}"]\')||{{dataset:{{}}}}).dataset.art')=='1')
        # 5) 준비 화면 대치, 판 위 상반신, 결과 화면
        for foe in ['oneArm','blackHat','ferry']:
            e(f"PLACE.prep('{foe}')"); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(900)
            T(f'{w} 준비 {foe}: 양쪽 원화',e('document.querySelector("canvas.l").dataset.art')=='1' and e('document.querySelector("canvas.r").dataset.art')=='1')
            p.locator('[data-start]').click(); p.wait_for_timeout(1200)
            T(f'{w} 판 {foe}: 양쪽 상반신 원화',e('[...document.querySelectorAll(".duel canvas.av")].filter(c=>c.offsetParent).every(c=>c.dataset.art==="1")') and e('[...document.querySelectorAll(".duel canvas.av")].filter(c=>c.offsetParent).length')>=2)
            e('PLAY.quit&&PLAY.quit()'); p.wait_for_timeout(300)
            if p.locator('#veil button',has_text='그만둔다').count(): p.locator('#veil button',has_text='그만둔다').click(); p.wait_for_timeout(300)
        T(f'{w} 원화 요청 실패 없음',not bad_req,bad_req[:5])
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
finally:
    if srv: srv.terminate()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
