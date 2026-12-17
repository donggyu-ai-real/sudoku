# 그림 대체 경로 검사 (python3 tests/avatar_fallback.py). 원본은 건드리지 않고 임시 사본에서 일부 원화를 빼고 확인한다.
#  - 표정 파일 없음 → 기본 전용 초상
#  - 전용 초상 없음 → 전신 idle 에서 자르기 (v52 방식)
#  - 승·패 자세 없음 → idle 을 회색·기울임(패배) / 밝게(승리)
#  - 목록(index.json)에 없는 파일은 요청하지 않음
from playwright.sync_api import sync_playwright
import json,shutil,sys,subprocess
from pathlib import Path
R=Path(__file__).resolve().parent.parent; T=Path('/tmp/naru-avt')
if T.exists(): shutil.rmtree(T)
shutil.copytree(R,T,ignore=lambda d,n:[x for x in n if x in ('tests','dist','.git','docs','naru-complete.html','naru-gallery.html','qa.html')])
for f in ['fig/v_monk-av.webp','fig/v_monk-lose.webp','fig/v_monk-win.webp']: (T/'assets'/f).unlink()
subprocess.run([sys.executable,'build.py'],cwd=T,check=True,capture_output=True)
subprocess.run([sys.executable,'qa.py'],cwd=T,check=True,capture_output=True)
ok=bad=0
def C(n,c,i=''):
    global ok,bad
    if c: ok+=1
    else: bad+=1; print('✗',n,i)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox']); p=b.new_page(viewport=dict(width=390,height=844))
    req=[]; p.on('request',lambda r:req.append(r.url))
    p.goto((T/'qa.html').as_uri()); p.wait_for_timeout(1500)
    r=p.evaluate("""(async()=>{const mk=()=>{const c=document.createElement('canvas');c.style.cssText='width:40px;height:40px';document.body.append(c);return c};
      const a=mk(),c=mk(),d=mk(),f=mk();
      await ART.avatar(a,'v_tea','behind'); await ART.avatar(c,'v_monk'); await ART.avatar(d,'oneArm','behind'); await ART.avatar(f,'v_monk','behind');
      const L=document.createElement('canvas'),W=document.createElement('canvas');[L,W].forEach(x=>{x.style.cssText='width:200px;height:250px';document.body.append(x)});
      UI.portrait(L,BOUT.who('v_monk').look,{full:1,flip:1,who:'v_monk',pose:'lose'}); UI.portrait(W,BOUT.who('v_tea').look,{full:1,flip:1,who:'v_tea',pose:'lose'});
      await new Promise(r=>setTimeout(r,900));
      return {tea:[a.dataset.art,a.dataset.mood],monk:c.dataset.art,arm:[d.dataset.art,d.dataset.mood],monkMood:f.dataset.art,monkLose:L.dataset.fell,teaLose:W.dataset.fell}})()""")
    print(r)
    C('표정 파일 없는 손님 → 기본 전용 초상',r['tea']==['2','base'])
    C('표정 파일 있는 상대 → 그 표정',r['arm']==['2','behind'])
    C('전용 초상 없음 → 전신에서 자르기',r['monk']=='1' and r['monkMood']=='1')
    C('패배 자세 없음 → idle 대신 + 회색·기울임',r['monkLose']=='1')
    C('패배 자세 있음 → 그 그림 그대로 (대신 효과 없음)',r['teaLose']=='')
    miss=[u for u in req if 'v_monk-av' in u or 'v_monk-lose' in u or 'v_tea-av-behind' in u]
    C('목록에 없는 파일은 요청하지 않음',not miss,miss)
    b.close()
print(f'\n통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
