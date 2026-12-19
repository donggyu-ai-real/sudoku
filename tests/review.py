# 복기 비무 화면: python3 tests/review.py  (qa.html 필요)
# 원래 입력을 보여주지 않는지, 확정되는 수면 무엇이든 받는지, 틀린 뒤에만 풀이 근거가 열리는지, 기록·내공과 따로인지.
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
ROOT=Path(__file__).resolve().parent.parent
FIX=json.loads((ROOT/'tests/fixtures/puzzles-l2.json').read_text())[3]
ok=bad=0
def T(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox'])
    for w,h in [(360,780),(1280,800)]:
        p=b.new_page(viewport=dict(width=w,height=h)); err=[]; p.on('pageerror',lambda x:err.append(str(x)))
        p.goto((ROOT/'qa.html').as_uri()); p.wait_for_timeout(400); e=p.evaluate
        e('__v50.reset()'); p.reload(); p.wait_for_timeout(400)
        # 판의 일부를 채운 국면을 만든다(원래 입력은 맞는 칸 몇 개)
        rv=e('''(f=>{const puz=[...f.puz].map(Number),sol=[...f.sol].map(Number),g=puz.slice();let n=0;for(let i=0;i<81&&n<12;i++) if(!g[i]){g[i]=sol[i];n++}
          const S=UI.st.S;S.reviews=[{id:'t1',puz:puz.join(''),g:g.join(''),at:222,gap:47,foe:'oneArm',who:'외팔 검객',rsec:18,tries:0,cleared:0,best:null}];S.school='jeong';S.sch.jeong.dan=1;S.master.met=1;UI.st.set(S);
          return {g:g.join(''),ng:S.ng,games:S.games.length}})'''+f'({json.dumps(FIX)})')
        e("TRAINUI.review(UI.st.S.reviews[0])"); p.wait_for_timeout(400)
        T(f'{w} 머리글: 시각·막힌 시간·가상 기록 표시','47초' in p.inner_text('.rvhead') and '가상 기록' in p.inner_text('.rvhead'))
        T(f'{w} 원래 입력 칸을 따로 표시하지 않음 (사용자 칸은 한 가지 모양)',e('document.querySelectorAll("#board .bad,#board .hint,#board .orig").length')==0)
        T(f'{w} 처음엔 풀이 근거 버튼 숨김',p.locator('[data-peek]').is_hidden())
        # 확정되지 않는 수 하나
        wrong=e('''(()=>{const g=TRAINUI.R.g;for(let i=0;i<81;i++) if(!g[i]) for(let d=1;d<=9;d++) if(!REVIEW.check(g,i,d)) return [i,d];})()''')
        p.locator(f'#board [data-i="{wrong[0]}"]').dispatch_event('pointerdown'); p.locator(f'[data-d="{wrong[1]}"]').click(); p.wait_for_timeout(200)
        T(f'{w} 근거 없는 수 → 받지 않고 틀림 1',e('TRAINUI.R.miss')==1 and e(f'TRAINUI.R.g[{wrong[0]}]')==0)
        T(f'{w} 틀린 뒤 풀이 근거 버튼',p.locator('[data-peek]').is_visible())
        # 확정되는 수 중 '첫 번째가 아닌' 것을 둔다 → 여러 정답 허용
        mv=e('TRAIN.moves(TRAINUI.R.g)'); m=mv[-1]
        T(f'{w} 확정되는 수가 둘 이상',len(mv)>=2,len(mv))
        p.locator(f'#board [data-i="{m["i"]}"]').dispatch_event('pointerdown'); p.locator(f'[data-d="{m["d"]}"]').click(); p.wait_for_timeout(300)
        T(f'{w} 다른 확정 수도 정답','찾았다' in p.inner_text('#veil'))
        T(f'{w} 기록·내공과 따로',e('UI.st.S.ng')==rv['ng'] and e('UI.st.S.games.length')==rv['games'] and '따로' in p.inner_text('#veil'))
        T(f'{w} 복기 완료 저장',e('UI.st.S.reviews[0].cleared')==1)
        # 풀이 근거를 보면 완료로 치지 않음
        p.locator('#veil button').last.click(); p.wait_for_timeout(200)
        e("(()=>{const S=UI.st.S;S.reviews[0].cleared=0;UI.st.set(S)})()"); e("TRAINUI.review(UI.st.S.reviews[0])"); p.wait_for_timeout(300)
        p.locator(f'#board [data-i="{wrong[0]}"]').dispatch_event('pointerdown'); p.locator(f'[data-d="{wrong[1]}"]').click(); p.locator('[data-peek]').click(); p.wait_for_timeout(200)
        pk=e('TRAINUI.R.peek'); T(f'{w} 풀이 근거: 칸과 이유',pk and len(pk['why'])>5)
        p.locator(f'[data-d="{pk["d"]}"]').click(); p.wait_for_timeout(300)
        T(f'{w} 근거를 본 뒤 찾으면 미완료',e('UI.st.S.reviews[0].cleared')==0 and '근거를 보고' in p.inner_text('#veil'))
        T(f'{w} 순간 장면 우선순위: 정복이면 없음 · 경지 > 단',e("MOMENT.pick([{k:'conq'},{k:'rank',r:2}])")==None and e("MOMENT.pick([{k:'dan',school:'jeong',dan:2},{k:'rank',r:2}]).k")=='rank' and e("MOMENT.pick([{k:'dan',school:'jeong',dan:1}])")==None)
        p.locator('#veil button').last.click(); p.wait_for_timeout(200)
        e("MOMENT.show({k:'rank',r:2})"); p.wait_for_timeout(400); p.locator('#moment').click(); p.wait_for_timeout(400)
        T(f'{w} 순간 장면: 누르면 바로 닫힘',p.locator('#moment').count()==0)
        e("MOMENT.show({k:'dan',school:'jeong',dan:2})"); p.wait_for_timeout(2900)
        T(f'{w} 순간 장면: 2.5초 안에 저절로 닫힘',p.locator('#moment').count()==0)
        T(f'{w} 가로 넘침 없음',e('document.documentElement.scrollWidth')<=w+1)
        T(f'{w} 페이지 오류 없음',not err,err[:2])
        p.close()
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
