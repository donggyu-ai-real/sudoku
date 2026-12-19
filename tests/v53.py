# v53 연출·원화 검사: python3 tests/v53.py  (qa.html 필요)
# 실사용 원화(40장)와 비무 연출(95-duelfx.js). 대체 경로는 tests/art_swap.py · tests/avatar_fallback.py 가 따로 본다.
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, json
ROOT=Path(__file__).resolve().parent.parent
K='sdk3-naru-preview54'
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
V=['v_tea','v_monk','v_courier','v_twins','v_scholar','v_drunk','v_nun','v_smith']
MO=['oneArm','blackHat','ferry','master']
NEW=[f'fig/{v}-{p}.webp' for v in V for p in ['win','lose']]+[f'fig/{w}-av.webp' for w in V+MO]+[f'fig/{w}-av-{m}.webp' for w in MO for m in ['focus','ahead','behind']]
ST="""(()=>{const S=Object.assign(GROW.fresh(),{seen:{intro:1,r51:1},school:'kwae',ng:20});S.sch.kwae.dan=1;S.master.met=1;S.day='x';
S.foes.oneArm={met:1,tries:1,wins:1,hist:[],firstWin:1,firstS:null,perfect:null,best:70};S.foes.blackHat={met:1,tries:0,wins:0,hist:[],firstWin:null,firstS:null,perfect:null,best:null};
const d=VISIT.dayNum(new Date());S.visit.day=d;const i=DAILY_BANK.ok.v_tea[0],s=DAILY_BANK.p[i];S.visit.wait=[{id:'v_tea',day:d,pi:i,puz:s.slice(0,81),sol:s.slice(81),seen:1}];return S})()"""
PZ="(()=>{const s=DAILY_BANK.p[7];return {puz:[...s.slice(0,81)].map(Number),sol:[...s.slice(81)].map(Number)}})()"
def run(reduce):
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        tag=f'{w}'+(' 움직임줄임' if reduce else '')
        p=b.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce' if reduce else 'no-preference'); err=[]; p.on('pageerror',lambda x:err.append(str(x))); e=p.evaluate
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(300)
        e(f"localStorage.clear();localStorage.setItem('{K}',JSON.stringify({ST}))"); p.reload(); p.wait_for_timeout(1400)
        clr=lambda: e("document.querySelector('#moment')&&document.querySelector('#moment').click()")
        e("window.__ev=[];document.addEventListener('naru:duel',x=>__ev.push(x.detail))")
        if not reduce:
            res=e("Promise.all("+json.dumps(NEW)+".map(f=>ART.img(f).then(im=>[f,im?im.naturalWidth:0])))")
            T(f'{tag} v53 원화 40장 모두 읽힘',len(NEW)==40 and all(n for f,n in res),[f for f,n in res if not n])
            # 손님 8명 결과 자세: 상대 자신의 승패 기준 그림, 대신 그리기(회색·기울임) 없음
            r=e("""Promise.all(%s.flatMap(v=>['win','lose'].map(pose=>new Promise(res=>{const c=document.createElement('canvas');c.style.cssText='width:200px;height:250px';document.body.appendChild(c);
              UI.portrait(c,BOUT.who(v).look,{full:1,flip:1,who:v,pose});setTimeout(()=>{res([v,pose,c.dataset.art,c.dataset.fell]);c.remove()},700)}))))"""%json.dumps(V))
            T(f'{tag} 손님 8명 × 승패 전용 자세 (대체 효과 없음)',all(a=='1' and f=='' for v,ps,a,f in r),r)
        # ── 노파 실제 판: 승리 → 결과(노파 lose 자세), 첫 승리 강조, 제목
        e("PLACE.visit('v_tea')"); p.wait_for_selector('[data-start]:not([disabled])')
        T(f'{tag} 대치 화면 손님은 전신',e("document.querySelector('.vs canvas.r').dataset.art")=='1')
        p.locator('[data-start]').click(); p.wait_for_timeout(120)
        nline=e("document.querySelectorAll('.n53-line').length"); p.wait_for_timeout(800)
        T(f'{tag} 판 위 노파 전용 초상',e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).every(c=>c.dataset.art==='2')"))
        T(f'{tag} 시작 사건 + 시작 선(움직임 줄이기에선 없음)',e("__ev.some(x=>x.k==='start'&&!x.resumed)") and nline==(0 if reduce else 1) and e("document.querySelectorAll('.n53-line').length")==0, nline)
        # 입력 방해 없음: 선이 떠 있는 동안 판 칸·숫자판 한가운데를 누르면 그 요소가 잡힌다
        hit=e("""(()=>{const pt=el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)};
          const c=[...document.querySelectorAll('#board>div')].find(x=>x.offsetParent), k=[...document.querySelectorAll('[data-d]')].find(x=>x.offsetParent);
          return pt(c)===c && pt(k)===k && [...document.querySelectorAll('.n53-line')].every(l=>getComputedStyle(l).pointerEvents==='none')})()""")
        T(f'{tag} 연출 중에도 판 칸·숫자판이 눌림',hit)
        before=e("PLAY.P.g.join('')"); i0=e("PLAY.P.puz.findIndex(v=>!v)"); s0=e(f"PLAY.P.sol[{i0}]")
        cell=p.locator(f'#board>div[data-i="{i0}"]'); cell.click(); p.locator(f'[data-d="{s0}"]:visible').first.click(); p.wait_for_timeout(100)
        T(f'{tag} 실제 클릭으로 숫자 입력됨',e(f"PLAY.P.g[{i0}]")==s0)
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*.5}}})"); p.wait_for_timeout(250); clr()
        T(f'{tag} 첫 승리 결과: 노파는 진 자세(전용 그림)',e("document.querySelector('.res .vs canvas.r').dataset.pose")=='lose' and e("document.querySelector('.res .vs canvas.r').dataset.fell")=='')
        T(f'{tag} 첫 승리 보상 강조',e("document.querySelector('.res').classList.contains('n53-prize')"))
        if not reduce:
            T(f'{tag} 결과 순차 연출 진행 중 (판정 줄이 아직 흐림)',e("document.getAnimations().filter(a=>a.effect&&a.effect.target&&a.effect.target.closest&&a.effect.target.closest('.res')&&a.playState==='running').length")>0)
            T(f'{tag} 연출 중에도 버튼은 즉시 보이고 눌림',e("(()=>{const b=document.querySelector('.btns .act');const r=b.getBoundingClientRect();return getComputedStyle(b).opacity==='1'&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2).closest('.act')===b})()"))
            p.mouse.click(5,h-5) if False else e("document.querySelector('.res').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
            p.wait_for_timeout(50)
            T(f'{tag} 한 번 누르면 순서 연출 바로 끝 (인장 표시)',e("DUELFX.active")==0 and e("document.querySelector('.res .vs').classList.contains('on')"))
        else:
            T(f'{tag} 움직임 줄이기: 결과에 순서 연출 없음',e("DUELFX.active")==0)
        if w<500 and not reduce:
            p.locator('details.more summary').click(); p.wait_for_timeout(900)
            T(f'{tag} 펼친 점수표가 아래 고정 버튼에 가려지지 않음',e("(()=>{const b=document.querySelector('.res .btns').getBoundingClientRect(),m=document.querySelector('details.more').getBoundingClientRect();return document.querySelector('details.more').open&&(m.bottom<=b.top+1||m.height>b.top)})()"))
            e("window.scrollTo(0,1e6)"); p.wait_for_timeout(300)
            T(f'{tag} 맨 아래로 내리면 버튼 줄과 내용이 겹치지 않음',e("document.querySelector('details.more').getBoundingClientRect().bottom<=document.querySelector('.res .btns').getBoundingClientRect().top+1"))
        T(f'{tag} 결과 제목은 "이겼다"',e("document.querySelector('.res .pad h1').innerText").endswith('이겼다'))
        # ── 노파 패배 (같은 대기 판 다시 시작 못 하므로 새 손님 판으로) → 노파 win 자세
        e("(()=>{const S=UI.st.S,d=VISIT.dayNum(new Date()),i=DAILY_BANK.ok.v_tea[1],s=DAILY_BANK.p[i];S.visit.wait=[{id:'v_tea',day:d,pi:i,puz:s.slice(0,81),sol:s.slice(81),seen:1}];UI.st.set(S)})()")
        e("PLACE.visit('v_tea')"); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(300)
        end=e("PLAY.P.plan.end"); e(f"__v50.fill({{total:{end*1.2}}})"); p.wait_for_timeout(300); clr()
        T(f'{tag} 패배 결과: 노파는 이긴 자세(전용 그림)',e("document.querySelector('.res .vs canvas.r').dataset.pose")=='win' and e("document.querySelector('.res .vs canvas.r').dataset.fell")=='')
        T(f'{tag} 패배는 보상 강조 없음',not e("document.querySelector('.res').classList.contains('n53-prize')"))
        # ── 외팔 검객 실제 추월전: 선두 변화 → 표정, 마지막 10칸 → 집중
        e("PLACE.prep('oneArm',0)"); p.wait_for_selector('[data-start]:not([disabled])'); p.locator('[data-start]').click(); p.wait_for_timeout(500)
        e("__ev=[]"); emp=e("PLAY.P.puz.filter(v=>!v).length")
        e("__v50.fill({count:1,total:1})"); p.wait_for_timeout(900)
        m1=e("[...document.querySelectorAll('.duel canvas.av.him')].map(c=>c.dataset.mood)")
        T(f'{tag} 내가 앞서면 외팔 검객 열세 표정 (움직임 줄이기에서도)',e("__ev.some(x=>x.k==='lead'&&x.to==='me')") and all(m=='behind' for m in m1),[m1,e("__ev.map(x=>x.k+':'+(x.to||''))")])
        e("__v50.adv(40)"); p.wait_for_timeout(900)
        T(f'{tag} 그가 앞서면 우세 표정',all(m=='ahead' for m in e("[...document.querySelectorAll('.duel canvas.av.him')].map(c=>c.dataset.mood)")))
        hud=' '.join(e("[...document.querySelectorAll('.hud')].map(x=>x.innerText)"))
        T(f'{tag} 알림에 이름이 한 번만 ("외팔 검객이 앞질렀다")','외팔 검객이 앞질렀다' in hud and '외팔 검객외팔' not in hud,hud[:80])
        T(f'{tag} 판 도중 문구에 "역전" 없음',all('역전' not in t for t in e("[...document.querySelectorAll('.hud')].map(x=>x.innerText)")))
        e(f"__v50.fill({{count:{emp-1-12},total:2}})"); p.wait_for_timeout(300)
        e("__v50.fill({count:3,total:1})"); p.wait_for_timeout(500)
        T(f'{tag} 마지막 10칸: 집중 표정 + 선(움직임 줄이기에선 없음)',e("__ev.some(x=>x.k==='last10')") and all(m=='focus' for m in e("[...document.querySelectorAll('.duel canvas.av.him')].map(c=>c.dataset.mood)")))
        T(f'{tag} 동시에 보이는 선은 하나 이하',e("document.querySelectorAll('.n53-line').length")<=(0 if reduce else 1))
        # 중단과 재개: 새로고침 → 이어 풀기는 등장 연출·선 없이 기본 얼굴
        p.reload(); p.wait_for_timeout(1300); e("window.__ev=[];document.addEventListener('naru:duel',x=>__ev.push(x.detail))")
        p.locator('#veil button').first.click(); p.wait_for_timeout(700)
        rs=[e("__ev.map(x=>x.k+(x.resumed?'(r)':''))"),e("document.querySelectorAll('.n53-line').length"),e("DUELFX.active")]
        T(f'{tag} 이어 풀기: resumed 시작, 선 없음, 남은 연출 없음',('start(r)' in rs[0]) and rs[1]==0 and rs[2]==0,rs)
        # 표정 바꾸기 직전에 판을 접고 다른 상대 판을 열어도 늦은 표정이 새 판에 남지 않음
        e("document.dispatchEvent(new CustomEvent('naru:duel',{detail:{k:'lead',to:'me',me:5,him:1}}))")
        e("PLAY.quit(true)"); p.wait_for_timeout(100)
        e(f"PLAY.bout(BOUT.make({{kind:'foe',id:'blackHat'}},{PZ}))"); p.wait_for_timeout(1200)
        T(f'{tag} 접은 판의 늦은 표정이 다음 판에 남지 않음',e("DUELFX.foe")=='blackHat' and all(m=='base' for m in e("[...document.querySelectorAll('.duel canvas.av.him')].map(c=>c.dataset.mood)")))
        # 검은 삿갓·나루의 주인·사부: 표정 파일 연결 (모의 사건)
        for who in ['blackHat','ferry','master']:
            e(f"document.dispatchEvent(new CustomEvent('naru:duel',{{detail:{{k:'start',foe:'{who}',resumed:true}}}}))")
            got=[]
            for k,ex in [("{k:'lead',to:'me',me:3,him:1}",'behind'),("{k:'lead',to:'him',me:3,him:5}",'ahead'),("{k:'tie44'}",'focus')]:
                e(f"document.dispatchEvent(new CustomEvent('naru:duel',{{detail:{k}}}))"); p.wait_for_timeout(800)
                got.append(e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).map(c=>c.dataset.mood).join()")==ex)
            T(f'{tag} {who}: 열세·우세·집중 표정 파일',all(got),got)
        # 잦은 교체: 0.6초 안에 뒤집히면 얼굴은 바뀌지 않는다 (깜빡임 없음)
        e("document.dispatchEvent(new CustomEvent('naru:duel',{detail:{k:'start',foe:'blackHat',resumed:true}}))"); p.wait_for_timeout(100)
        m0=e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).map(c=>c.dataset.mood)")
        e("for(let k=0;k<6;k++)document.dispatchEvent(new CustomEvent('naru:duel',{detail:{k:'lead',to:k%2?'him':'me',me:3,him:3}}))"); p.wait_for_timeout(300)
        T(f'{tag} 엎치락뒤치락 중엔 얼굴 고정',m0==e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).map(c=>c.dataset.mood)"))
        p.wait_for_timeout(600)
        T(f'{tag} 멈추면 마지막 상태로 (그가 앞섬 → 우세)',all(m=='ahead' for m in e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).map(c=>c.dataset.mood)")))
        # 기존 flash 와 중복 빛남 없음: 연출 모듈은 초상에 애니메이션을 걸지 않는다
        T(f'{tag} 초상 빛남은 기존 flash 하나뿐',e("document.getAnimations().filter(a=>a instanceof CSSAnimation===false&&a.effect&&a.effect.target&&a.effect.target.matches&&a.effect.target.matches('.duel .av')).length")==0)
        # 구역전 접전: 4 대 4·잠정 다섯 (나루의 주인 판, 모의 사건)
        e("PLAY.quit(true)"); e(f"PLAY.bout(BOUT.make({{kind:'foe',id:'ferry'}},{PZ}))"); p.wait_for_timeout(1500)
        e("document.dispatchEvent(new CustomEvent('naru:duel',{detail:{k:'tie44'}}))"); p.wait_for_timeout(700)
        T(f'{tag} 4 대 4: 나루의 주인 집중 표정',all(m=='focus' for m in e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).map(c=>c.dataset.mood)")))
        e("document.dispatchEvent(new CustomEvent('naru:duel',{detail:{k:'zone',box:4,to:'me',me:5,him:4}}))"); p.wait_for_timeout(700)
        T(f'{tag} 집중 이후엔 구역이 바뀌어도 집중 유지',all(m=='focus' for m in e("[...document.querySelectorAll('.duel canvas.av.him')].filter(c=>c.offsetParent).map(c=>c.dataset.mood)")))
        T(f'{tag} 구역 지도 칸 누르기 영향 없음 (연출 요소는 판 밖)',e("document.querySelectorAll('#board .n53-line, .zmap .n53-line').length")==0)
        e("PLAY.quit(true)"); p.wait_for_timeout(300)
        T(f'{tag} 지역으로 돌아오면 남은 연출·대기 표정 없음',e("DUELFX.active")==0 and e("DUELFX.pending")==None and e("DUELFX.foe")==None)
        T(f'{tag} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{tag} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
run(False); run(True)
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
