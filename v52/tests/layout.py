from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for w,h in [(360,780),(390,844),(500,890),(768,1024),(999,900),(1000,900),(1280,800),(1440,900),(1920,1080)]:
  p=b.new_page(viewport=dict(width=w,height=h));errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',lambda r:r.abort() if r.request.url.startswith('http') else r.continue_())
  p.goto(Path('naru-complete.html').resolve().as_uri())
  p.locator('[data-go]').click(timeout=20000)
  p.wait_for_selector('.who-me img',timeout=16000)
  p.wait_for_timeout(250)
  print(w,p.evaluate('''()=>{const r=document.querySelector(".scene").getBoundingClientRect();return [document.documentElement.scrollWidth,[...document.querySelectorAll(".spot")].map(x=>{const b=x.getBoundingClientRect();return [x.dataset.p,Math.round(b.left),Math.round(b.width),Math.round(b.height),document.elementFromPoint(b.x+b.width*.5,b.y+b.height*.5)?.closest(".spot")===x]})]}'''),errors,flush=True)
  if w in (1000,1280,1920):p.screenshot(path="tests/shots/width-"+str(w)+".png")
  p.close()
