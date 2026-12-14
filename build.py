# index.html 만들기: python3 build.py
import os
here=os.path.dirname(os.path.abspath(__file__))
src=lambda f: open(os.path.join(here,'src',f),encoding='utf-8').read()
s=src('app2.html').replace('/*CORE*/',src('core.js')).replace('/*DATA*/',src('data.js'))
head='''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#f4f5f9">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<script src="config.js"></script>
<script src="vendor/supabase.js"></script>
'''
s=s.replace('<title>',head+'<title>',1)
sw='''<script>if("serviceWorker" in navigator && location.protocol==="https:"){ navigator.serviceWorker.register("sw.js").then(r=>{ r.addEventListener("updatefound",()=>{ const w=r.installing; w&&w.addEventListener("statechange",()=>{ if(w.state==="installed"&&navigator.serviceWorker.controller){ const b=document.createElement("button"); b.textContent="새 버전이 있어요 · 눌러서 새로고침"; b.style.cssText="position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:200;border:0;border-radius:99px;padding:10px 18px;background:#24263a;color:#fff;font:600 14px Gothic A1,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)"; b.onclick=()=>location.reload(); document.body.appendChild(b); } }); }); }).catch(()=>{}); }</script>
'''
s=s.replace('</body>',sw+'</body>',1)
open(os.path.join(here,'index.html'),'w',encoding='utf-8').write(s)
print("index.html 완료")
