# 원화 교체 검사: python3 tests/art_swap.py
# 임시 폴더에 프로젝트를 복사하고, v52 원화 자리에 대역 파일을 넣은 뒤 build.py 만 다시 돌린다.
# 코드를 바꾸지 않고 그림이 바뀌는지(손님·낙관·차림·방문록 종이·사부 결투 자세) 확인한다.
from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil, tempfile, subprocess, sys, time
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
d=Path(tempfile.mkdtemp())
try:
    for n in ['src','assets','tests']: shutil.copytree(ROOT/n,d/n)
    for n in ['build.py','gallery.html']: shutil.copy(ROOT/n,d/n)
    A=d/'assets'
    shutil.copy(A/'fig/oneArm-idle.webp',A/'fig/v_tea-idle.webp'); shutil.copy(A/'fig/oneArm-face.webp',A/'fig/v_tea-face.webp')
    for f in (A/'fig').glob('v_tea-*'):
        if f.name.startswith('v_tea-av'): f.unlink()   # v53: 노파 전용 초상을 빼서 '전신에서 자르기' 대체 경로를 검사
    shutil.copy(A/'fig/s_long.webp',A/'fig/outfit_regular.webp')
    shutil.copy(A/'fig/master-face.webp',A/'fig/master-duel.webp')
    (A/'fx').mkdir(exist_ok=True)
    Image.new('RGBA',(256,256),(168,50,43,255)).save(A/'fx/seal-1.png'); Image.new('RGB',(1080,1440),(60,50,40)).save(A/'fx/guestbook-paper.webp')
    subprocess.run([sys.executable,'build.py'],cwd=d,check=True,capture_output=True)
    srv=subprocess.Popen([sys.executable,'-m','http.server','8773','--bind','127.0.0.1'],cwd=d,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    ST="(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20});S.sch.kwae.dan=3;S.master.met=1;S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:80};S.deep={oneArm:{tier:1,tries:[0,1,0,0],wins:[0,1,0,0],best:[null,80,null,null],first:[null,1,null,null],title:0}};S.outfits=['outfit_regular'];return S})()"
    with sync_playwright() as pw:
        b=pw.chromium.launch(args=['--no-sandbox']); p=b.new_page(viewport=dict(width=390,height=844)); e=p.evaluate; err=[]; p.on('pageerror',lambda x:err.append(str(x)))
        p.goto('http://127.0.0.1:8773/index.html'); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('sdk3-naru',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(2500)
        T('손님 원화를 넣으면 지도 손님이 그림으로',p.locator('.scene .who-guest img').count()==1 and p.locator('.scene .who-guest canvas').count()==0)
        e("REGION.guest('v_tea')"); p.wait_for_timeout(1200)
        T('손님 상반신도 그림',e("document.querySelector('#sheet canvas[data-av]').dataset.art")=='1')
        e("UI.sheetOff();PLACE.prep('oneArm',1)"); p.wait_for_timeout(1200)
        T('낙관 원화(fx/seal-1.png)를 넣으면 붓 문양 대신 그림',p.locator('.tiers .inkseal.art img').count()>=1)
        e("GEAR.open()"); p.wait_for_timeout(1200)
        T('차림 원화를 넣으면 "원화 준비 중"이 사라짐',e("!document.querySelector('.fits [data-id=outfit_regular][data-tmp]')"))
        e("BOOK.open()"); p.wait_for_timeout(800)
        T('방문록 종이 원화',e("document.querySelector('.scr.book').classList.contains('paper')"))
        e("PLACE.exam('kwae')"); p.wait_for_timeout(1500)
        T('사부 결투 자세 원화',e("document.querySelector('.vs canvas.r').dataset.pose")=='duel' and e("document.querySelector('.vs canvas.r').dataset.art")=='1')
        T('오류 없음',not err,err[:2])
        b.close()
    srv.terminate()
finally:
    shutil.rmtree(d,ignore_errors=True)
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
