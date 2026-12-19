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
        # Netlify 배포 미리보기에만 끼워지는 협업 막대(Netlify Drawer)가 하단 버튼을 덮는다. 게임과 무관하므로 숨긴다
        p.add_init_script("addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='[data-netlify-deploy-id],iframe[title=\"Netlify Drawer\"]{display:none!important}';document.head.appendChild(st)})")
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
            T(f'{w} 시트 {pid}: {who} 전용 초상 원화(v53)',e(f'(document.querySelector(\'#sheet canvas[data-av="{who}"]\')||{{dataset:{{}}}}).dataset.art')=='2')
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
            T(f'{w} 판 {foe}: 양쪽 상반신 원화',e('[...document.querySelectorAll(".duel canvas.av")].filter(c=>c.offsetParent).every(c=>c.dataset.art===(c.classList.contains("me")?"1":"2"))') and e('[...document.querySelectorAll(".duel canvas.av")].filter(c=>c.offsetParent).length')>=2)
            e('PLAY.quit&&PLAY.quit()'); p.wait_for_timeout(300)
            if p.locator('#veil button',has_text='그만둔다').count(): p.locator('#veil button',has_text='그만둔다').click(); p.wait_for_timeout(300)
        # ── v52 원화 38개: 파일이 모두 읽히고 실제 화면에 쓰이는지 (임시 그림·'원화 준비 중'이 남지 않는지)
        V=['v_tea','v_monk','v_courier','v_twins','v_scholar','v_drunk','v_nun','v_smith']
        files=[f'fig/{v}-{p_}.webp' for v in V for p_ in ['idle','face']]+[f'fig/{o}.webp' for o in ['outfit_regular','outfit_host','kwae4','jeong4','sim4','master-duel']]+\
              [f'fx/seal-{k}.png' for k in ['1','2','3','kwae','jeong','sim']+V]+['fx/guestbook-paper.webp','scene/exam.webp']
        res=e("Promise.all("+json.dumps(files)+".map(f=>ART.img(f).then(im=>[f,!!im&&im.naturalWidth])))")
        T(f'{w} v52 원화 {len(files)}장 모두 읽힘',len(files)==38 and all(n for f,n in res),[f for f,n in res if not n])
        e("(()=>{const S=UI.st.S,d=VISIT.dayNum(new Date());S.visit.day=d;S.visit.q=8;S.visit.wait=['v_courier','v_twins','v_tea'].map(id=>{const i=DAILY_BANK.ok[id][0],s=DAILY_BANK.p[i];return {id,day:d,pi:i,puz:s.slice(0,81),sol:s.slice(81),seen:1}});S.outfits=['outfit_regular','outfit_host','kwae4','jeong4','sim4'];S.sch.kwae.dan=3;S.sch.sim.dan=3;S.exam={kwae:{tries:1,pass:1,first:1,best:90}};S.foes.oneArm.wins=1;S.foes.oneArm.firstWin=1;S.deep.oneArm={tier:3,tries:[0,1,1,1],wins:[0,1,1,1],best:[null,80,80,80],first:[null,1,1,1],title:1};for(const id of V)S.visit.book[id]={met:1,tries:1,wins:1,best:80,bestSec:300,perfect:id==='v_tea'?1:0,first:1,last:1,puz:null,sol:null};UI.st.set(S)})()".replace('V)','["v_tea","v_monk","v_courier","v_twins","v_scholar","v_drunk","v_nun","v_smith"])').replace("id==='v_tea'","id==='v_tea'"))
        e("REGION.render()"); p.wait_for_timeout(2500)
        T(f'{w} 지도 손님 3명 모두 원화(코드 그림 없음)',e("document.querySelectorAll('.scene .who-guest img').length")==3 and e("document.querySelectorAll('.scene .who-guest canvas').length")==0)
        hit=e("[...document.querySelectorAll('.spot.gspot')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
        ov=any(not(a[2]<=b[0] or b[2]<=a[0] or a[3]<=b[1] or b[3]<=a[1]) for i,a in enumerate(hit) for b in hit[i+1:])
        T(f'{w} 손님 터치 영역끼리 겹치지 않고 44px 이상',len(hit)==3 and not ov and all(r[2]-r[0]>=44 and r[3]-r[1]>=44 for r in hit),hit)
        T(f'{w} 손님 이름표는 한 개',e("document.querySelectorAll('.spot.gspot .lb').length")==1)
        for v in V:
            e(f"(()=>{{const S=UI.st.S,d=VISIT.dayNum(new Date()),i=DAILY_BANK.ok['{v}'][0],s=DAILY_BANK.p[i];S.visit.wait=[{{id:'{v}',day:d,pi:i,puz:s.slice(0,81),sol:s.slice(81),seen:1}}];UI.st.set(S)}})()")
            e(f"PLACE.visit('{v}')"); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(700)
            okv=e("document.querySelector('canvas.r').dataset.art")=='1'  # 대치는 전신
            p.locator('[data-start]').click(); p.wait_for_timeout(900)
            oka=e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).every(c=>c.dataset.art==='2')")  # v53 전용 초상
            e("PLAY.quit(true)"); p.wait_for_timeout(200)
            T(f'{w} {v}: 대치 전신·판 위 전용 초상 원화',okv and oka)
        e("PLACE.prep('oneArm',3)"); p.wait_for_selector('[data-start]:not([disabled])'); p.wait_for_timeout(900)
        T(f'{w} 심화 낙관 1~3단 원화',e("document.querySelectorAll('.tiers .inkseal.art img').length")==3)
        e("BOOK.open()"); p.wait_for_timeout(1300)
        T(f'{w} 방문록: 종이 원화·손님 낙관 8개 원화·완승 테두리',e("document.querySelector('.scr.book').classList.contains('paper')") and e("document.querySelectorAll('.bcard .inkseal.art img').length")==8 and e("document.querySelectorAll('.bcard .inkseal.perfect.art').length")==1)
        e("TRAINUI.open()"); p.wait_for_timeout(900)
        T(f'{w} 사범 시험 버튼 문파 낙관 원화',e("document.querySelectorAll('[data-mexam] .inkseal.art img').length")>=1)
        e("PLACE.exam('kwae')"); p.wait_for_timeout(1500)
        T(f'{w} 사범 시험: 장면 원화(폭 맞춤 16:9) + 붓 든 사부',e("!!document.querySelector('.exscene img')") and e("document.querySelector('.vs canvas.r').dataset.pose")=='duel' and e("document.querySelector('.vs canvas.r').dataset.art")=='1')
        e("GEAR.open()"); p.wait_for_timeout(1300)
        T(f'{w} 행장: 차림 5벌 원화, 원화 준비 중 표시 없음',e("document.querySelectorAll('[data-tmp],img.tmp').length")==0 and all(e(f"!!document.querySelector('.fits [data-id={o}] img:not([hidden])')") for o in ['outfit_regular','outfit_host','kwae4','jeong4','sim4']))
        T(f'{w} 남은 붓 문양 SVG 낙관 없음(원화 있는 자리)',e("document.querySelectorAll('.inkseal:not(.art) svg').length")==0)
        T(f'{w} 원화 요청 실패 없음',not bad_req,bad_req[:5])
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
finally:
    if srv: srv.terminate()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
