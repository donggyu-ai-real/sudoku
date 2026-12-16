from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for x,y in [(390,844),(1280,800)]:
  p=b.new_page(viewport=dict(width=x,height=y))
  p.goto(Path('qa.html').resolve().as_uri())
  p.click('[data-go]');p.click('[data-p=hall]');p.click('[data-foe=oneArm]');p.click('[data-start]')
  p.wait_for_timeout(700)
  p.evaluate('__v50.fill({total:120})')
  p.wait_for_selector('.rewards [data-wear=s_long]')
  p.wait_for_timeout(800);p.screenshot(path=f'tests/shots/{x}-firstwin.png')
  p.click('[data-wear=s_long]');p.click('[data-home]')
  p.wait_for_selector('.who-me[data-skin-id=s_long] img')
  p.reload();p.wait_for_selector('.who-me[data-skin-id=s_long] img')
  print(x,'unlock -> equip -> map -> reload passed',flush=True)
  p.close()
