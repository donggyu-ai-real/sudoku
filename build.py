# index.html 만들기: python3 build.py
# 소스는 src/parts/ 에 나뉘어 있어요. 합친 결과를 src/app2.html(참고용)과 index.html로 씁니다.
import os,glob
here=os.path.dirname(os.path.abspath(__file__))
P=lambda *a: os.path.join(here,'src',*a)
rd=lambda f: open(f,encoding='utf-8').read()
def cat(pat):  # 파일 끝 줄바꿈 하나는 이어 붙일 때 뺌
    return '\n'.join(rd(f)[:-1] if rd(f).endswith('\n') else rd(f) for f in sorted(glob.glob(P('parts',pat))))
app=rd(P('parts','shell.html')).replace('/*@CSS*/',cat('css/*.css'),1).replace('/*@JS*/',cat('js/*.js'),1)
open(P('app2.html'),'w',encoding='utf-8').write(app)
s=app.replace('/*CORE*/',rd(P('core.js'))).replace('/*DATA*/',rd(P('data.js')))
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
