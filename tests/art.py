# 원화 연결 검증: python3 tests/art.py
# 임시 폴더에 index.html 과 '자리 표시용' 그림을 만들어 넣고, 그림이 있으면 그림을, 없거나 깨지면 코드 그림을 쓰는지 본다.
# 자리 표시용 그림은 ART_MANIFEST 의 좌표에 상자를 그려서, 터치 영역과 인물 자리가 그림과 맞는지 눈으로도 확인할 수 있다.
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image, ImageDraw
import json, re, shutil, tempfile, sys, subprocess
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'tests'/'shots'; OUT.mkdir(exist_ok=True)
man=subprocess.run(['node','-e',"eval(require('fs').readFileSync(process.argv[1],'utf8').replace('var ART_MANIFEST=','globalThis.M='));console.log(JSON.stringify(M))",str(ROOT/'src/art/manifest.js')],capture_output=True,text=True,check=True)
M=json.loads(man.stdout)
tmp=Path(tempfile.mkdtemp()); shutil.copy(ROOT/'index.html',tmp/'index.html'); A=tmp/'assets'
def save(rel,im):
    p=A/rel; p.parent.mkdir(parents=True,exist_ok=True); im.save(p)
for kind in ['m','w']:
    sp=M['region']['naru'][kind]; W,H=sp['size']
    sky=Image.new('RGB',(W,H),(24,28,36)); d=ImageDraw.Draw(sky)
    for y in range(H): d.line([(0,y),(W,y)],fill=(20+int(y/H*20),24+int(y/H*16),34))
    save(sp['file'].replace('{layer}','sky'),sky)
    inn=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(inn)
    for k,v in sp['spots'].items():
        x0,y0,x1,y1=[int(a*b) for a,b in zip(v['rect'],[W,H,W,H])]; d.rectangle([x0,y0,x1,y1],outline=(200,170,110,255),width=6)
    for k,v in sp['cast'].items():
        fx,fy=int(v['foot'][0]*W),int(v['foot'][1]*H); d.ellipse([fx-14,fy-6,fx+14,fy+6],fill=(180,80,70,255))
    save(sp['file'].replace('{layer}','inn'),inn)
    # front 는 일부러 깨진 파일 → 그 레이어만 빠져야 한다
    p=A/sp['file'].replace('{layer}','front'); p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(b'not an image')
def fig(who,pose,col):
    im=Image.new('RGBA',(1024,1536),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.ellipse([420,120,604,300],fill=col); d.rectangle([380,300,644,1480],fill=col); save(f'fig/{who}-{pose}.webp',im)
for pose in ['idle','face','win','lose']:
    fig('me',pose,(150,150,160,255)); fig('oneArm',pose,(120,60,55,255))
p_=A/f'wear/robe-r_short-idle.svg'; p_.parent.mkdir(parents=True,exist_ok=True); p_.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536"><rect x="340" y="380" width="344" height="720" fill="#8c2824"/></svg>')
save('place/hall.webp',Image.new('RGB',(1080,720),(60,50,40)))
(A/'item').mkdir(parents=True,exist_ok=True); (A/'item/s_iron.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><circle cx="128" cy="128" r="100" fill="#ccc"/></svg>')
files=[str(p.relative_to(A)).replace('\\','/') for p in A.rglob('*') if p.is_file()]
(A/'index.json').write_text(json.dumps({'files':sorted(files)}))
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
    print(('통과' if c else '실패')+' · '+n)
# file:// 에서는 fetch(index.json) 이 막히므로 간단한 로컬 서버로 연다
srv=subprocess.Popen([sys.executable,'-m','http.server','8765','--bind','127.0.0.1'],cwd=tmp,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
  import time; time.sleep(.8)
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    # 회귀: 폭 500px 모바일(장면 칸이 가로로 약간 넓음)에서도 모바일 그림을 써야 한다
    p=b.new_page(viewport=dict(width=500,height=900)); p.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
    p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_timeout(300)
    p.evaluate("localStorage.clear();localStorage.setItem('sdk3-naru',JSON.stringify(Object.assign(GROW.fresh(),{seen:{intro:1}})))"); p.reload(); p.wait_for_timeout(1200)
    T('500 폭 모바일도 모바일 원화 사용',p.evaluate('document.querySelector(".scene").classList.contains("hasart")')); p.close()
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x)))
        p.route(re.compile(r'^https?://(?!127\.0\.0\.1)'),lambda r:r.abort())
        p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_timeout(400)
        p.evaluate("localStorage.setItem('sdk3-naru',JSON.stringify(Object.assign(GROW.fresh(),{seen:{intro:1}})))"); p.reload(); p.wait_for_timeout(1200)
        e=p.evaluate
        T(f'{w} 지역: 원화 레이어 사용',e('document.querySelector(".scene").classList.contains("hasart")'))
        T(f'{w} 깨진 레이어(front)는 빠지고 나머지만',e('document.querySelectorAll(".scene .art .ly").length')==2)
        T(f'{w} 원화 좌표로 장소 4곳',p.locator('.scene .spot[data-p]').count()==4)
        inside=e('[...document.querySelectorAll(".scene .spot")].every(b=>{const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1})')
        T(f'{w} 장소 영역이 화면 안',inside)
        if w>=1000: T(f'{w} PC: 장소가 오른쪽 정보 패널에 가리지 않음',e('[...document.querySelectorAll(".scene .spot")].every(b=>b.getBoundingClientRect().right<=innerWidth-430+2)'))
        T(f'{w} 원화가 있는 인물(외팔 검객)만 세움',e('document.querySelectorAll(".scene .art .who-oneArm img").length')==1 and e('document.querySelectorAll(".scene .art .who-blackHat img").length')==0)
        T(f'{w} 주인공: 차림 원화 한 장(겹침 없음)',e('document.querySelectorAll(".scene .art .who-me img").length')==1)
        p.screenshot(path=str(OUT/f'art-{w}-region.png'))
        p.locator('.scene .spot[data-p="hall"]').click(force=True); p.wait_for_timeout(400)
        T(f'{w} 장소 시트: 상반신 원화',e('document.querySelector(\'#sheet canvas[data-av="oneArm"]\').dataset.art')=='1')
        p.locator('#sheet [data-detail]').click(); p.wait_for_timeout(800)
        T(f'{w} 장소 머리 그림',p.locator('.place img.hero').count()==1)
        T(f'{w} 장소 초상: 원화 있는 외팔 검객은 원화, 사부 없음',e('document.querySelector(\'canvas[data-lk="oneArm"]\').dataset.art')=='1')
        p.locator('[data-foe="oneArm"]').click(); p.wait_for_timeout(900)
        T(f'{w} 비무 전 대치: 원화 사용',e('document.querySelector("canvas.l").dataset.art')=='1' and e('document.querySelector("canvas.r").dataset.art')=='1')
        p.screenshot(path=str(OUT/f'art-{w}-prep.png'))
        p.goto('http://127.0.0.1:8765/index.html'); p.wait_for_timeout(600)
        p.locator('.scene .spot[data-p="bank"]').click(force=True); p.locator('#sheet [data-detail]').click(); p.wait_for_timeout(700)
        T(f'{w} 원화 없는 검은 삿갓은 코드 그림',e('document.querySelector(\'canvas[data-lk="blackHat"]\').dataset.art')=='')
        p.goto('http://127.0.0.1:8765/index.html?wear=1'); p.wait_for_timeout(1200)
        T(f'{w} 평면 장비 겹침은 폐기: ?wear=1 이어도 몸 한 장',e('document.querySelectorAll(".scene .art .who-me img").length')==1)
        p.goto('http://127.0.0.1:8765/index.html?art=0'); p.wait_for_timeout(1000)
        T(f'{w} ?art=0 이면 코드 그림만',not e('document.querySelector(".scene").classList.contains("hasart")') and p.locator('.scene .spot[data-p]').count()==4)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
finally:
    srv.terminate(); shutil.rmtree(tmp,ignore_errors=True)
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
