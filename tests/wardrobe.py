from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for w,h in [(390,844),(1280,800)]:
  p=b.new_page(viewport=dict(width=w,height=h));p.set_default_timeout(9000)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(Path('naru-complete.html').resolve().as_uri())
  assert p.evaluate("typeof window.__v50==='undefined'")
  p.locator('[data-go]').click()
  p.evaluate("""()=>{const s=JSON.parse(localStorage['sdk3-naru-preview54']);s.inv.push('s_long','b_knot');s.eq.sword='s_long';s.ng=30;delete s.outfit;localStorage['sdk3-naru-preview54']=JSON.stringify(s)}""")
  p.reload()
  p.wait_for_selector('.who-me[data-skin-id=s_long] img')
  p.click('#tabs [data-tab=hang]');p.click('[data-r=gear]')
  assert p.locator('.fits [data-id]:not(.lk)').count()==3
  p.click('[data-id=r_red]');assert 'r_red'!=p.evaluate("JSON.parse(localStorage['sdk3-naru-preview54']).outfit")
  assert '나루의 주인' in p.inner_text('[data-sub]') and not p.locator('.fig .pv').is_hidden()
  p.click('[data-id=rank2]');p.click('[data-belt=b_knot]')
  p.reload()
  p.wait_for_selector('.who-me[data-skin-id=rank2] img')
  assert p.locator('.scene .badge').inner_text()=='흰 매듭'
  assert p.evaluate("Object.keys(localStorage).every(k=>k.startsWith('sdk3-naru-preview54')||k.startsWith('sdk2-')||k==='sdk3-sync')")  # v54: 풀이 기록 저장소(sdk2-), v54.1: 동기화 상태(sdk3-sync)
  p.evaluate("""()=>{const s=JSON.parse(localStorage['sdk3-naru-preview54']);s.ng=300;s.inv=Object.keys(WORLD.ITEMS);localStorage['sdk3-naru-preview54']=JSON.stringify(s)}""")
  p.reload();p.click('#tabs [data-tab=hang]');p.click('[data-r=gear]')
  assert p.locator('.fits [data-id]:not(.lk)').count()==13
  for k in p.locator('.fits [data-id]:not(.lk)').evaluate_all('(ns)=>ns.map(x=>x.dataset.id)'):
   p.locator('[data-id='+k+']').evaluate('n=>n.click()')
   p.wait_for_selector('.fig canvas[data-skin-id='+k+'][data-art="1"]')
  p.click('[data-id=r_red]');p.evaluate('scrollTo(0,0)');p.wait_for_timeout(400)
  p.screenshot(path='tests/shots/'+str(w)+'-wardrobe.png')
  assert not errors,errors
  print(w,'legacy, lock, save, badge, isolated keys, 13 skins, no QA hooks passed',flush=True)
  p.close()
