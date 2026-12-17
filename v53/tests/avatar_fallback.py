# v53 준비: 전용 초상 폴백 검사 (python3 tests/avatar_fallback.py). 원본은 건드리지 않고 임시 사본에서 확인
from playwright.sync_api import sync_playwright
import json,shutil,sys
from pathlib import Path
R=Path(__file__).resolve().parent.parent; T=Path('/tmp/naru-avt'); 
if T.exists(): shutil.rmtree(T)
shutil.copytree(R,T,ignore=shutil.ignore_patterns('tests','dist','.git','docs'))
from PIL import Image
Image.new('RGBA',(512,512),(200,30,30,255)).save(T/'assets/fig/v_tea-av.webp')
ix=json.load(open(T/'assets/index.json')); ix['files'].append('fig/v_tea-av.webp'); json.dump(ix,open(T/'assets/index.json','w'))
import subprocess; subprocess.run(['python3','qa.py'],cwd=T,check=True,capture_output=True)
ok=0;bad=0
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--no-sandbox','--allow-file-access-from-files']); p=b.new_page(viewport=dict(width=390,height=844))
    req=[]; p.on('request',lambda r:req.append(r.url))
    p.goto((T/'qa.html').as_uri()); p.wait_for_timeout(1500)
    r=p.evaluate("""(async()=>{const a=document.createElement('canvas'),c=document.createElement('canvas');a.style.cssText=c.style.cssText='width:40px;height:40px';document.body.append(a,c);
      await ART.avatar(a,'v_tea','behind'); await ART.avatar(c,'v_monk'); await new Promise(r=>setTimeout(r,600));
      const px=a.getContext('2d').getImageData(a.width/2,a.height/2,1,1).data;return {a:a.dataset.art,m:a.dataset.mood,c:c.dataset.art,px:[...px]}})()""")
    print(r)
    good = r['a']=='2' and r['m']=='behind' and r['c']=='1' and r['px'][0]>150 and r['px'][1]<80
    miss=[u for u in req if 'v_monk-av' in u or 'v_tea-av-behind' in u]
    print('전용 초상 사용·없는 파일 요청 없음', 'passed' if good and not miss else 'FAILED', miss); sys.exit(0 if good and not miss else 1)
    b.close()
