from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 for width,height in [(390,844),(1280,800)]:
  p=b.new_page(viewport=dict(width=width,height=height));err=[];p.on("pageerror",lambda x:err.append(str(x)))
  p.goto(Path('naru-gallery.html').resolve().as_uri())
  assert p.locator("button").count()==18,err
  p.evaluate('''async()=>{for(let i=0;i<18;i++){document.querySelectorAll('button')[i].click();await Promise.all(Array.from(document.images).map(im=>im.decode()))}}''')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.get_by_text('쾌검 문도',exact=True).first.click()
  p.screenshot(path='tests/shots/'+str(width)+'-gallery.png')
  assert not err,err
  print(width,'18 passed')
