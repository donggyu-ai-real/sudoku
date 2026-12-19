# 실험판 한 파일 만들기: python3 build.py  →  dist/naru-v50.html
import os,glob
here=os.path.dirname(os.path.abspath(__file__))
rd=lambda p: open(os.path.join(here,p),encoding='utf-8').read()
JS=['src/engine/core.js','src/engine/rules.js','src/duel/rival.js','src/duel/verdict.js','src/duel/cond.js','src/duel/bout.js','src/duel/ghost.js','src/duel/match.js','src/duel/review.js',
    'src/legacy/v41data.js','src/world/data.js','src/world/visitors.js','src/world/train.js','src/world/growth.js','src/world/wardrobe.js','src/save/store.js','src/save/replays.js','src/save/legacy.js','src/free/coach.js','src/draw/ink.js','src/art/manifest.js','src/art/art.js']+sorted(glob.glob(os.path.join(here,'src/ui/*.js')))
js='\n'.join(rd(os.path.relpath(f,here)) for f in JS).replace('if (typeof module!=="undefined") module.exports=SV;','')
# v52-c: 오늘의 방문객 퍼즐 묶음을 번들에 넣는다 (웹판·독립 HTML 모두 네트워크 없이)
import json as _j
_bp=os.path.join(here,'assets','daily','l2.json')
if os.path.exists(_bp):
 _b=_j.load(open(_bp,encoding='utf-8')); _b.pop('gen',None)
 js='var DAILY_BANK='+_j.dumps(_b,separators=(',',':'))+';\n'+js
else:
 js='var DAILY_BANK=null;\n'+js
# QA only. Neither distributed page includes assisted input.
import sys
if '--qa' not in sys.argv:
 a=js.index('  window.__v50={')
 b=js.index('  boot();',a)
 js=js[:a]+js[b:]
css=rd('src/css/app.css')
html=rd('src/shell.html').replace('/*@CSS*/',css,1).replace('/*@JS*/',js,1)
os.makedirs(os.path.join(here,'dist'),exist_ok=True)
open(os.path.join(here,'dist','naru-v50.html'),'w',encoding='utf-8').write(html)
open(os.path.join(here,'index.html'),'w',encoding='utf-8').write(html)  # 미리보기 배포용: 옆의 assets/ 를 읽는다
print('dist/naru-v50.html',len(html)//1024,'KB')

# assets/index.json: 실제로 있는 그림 목록 (ART 가 없는 파일을 요청하지 않게)
import json
A=os.path.join(here,'assets'); files=[]
for root,_,fs in os.walk(A):
    for f in fs:
        if f.lower().endswith(('.png','.webp','.jpg','.jpeg','.svg')): files.append(os.path.relpath(os.path.join(root,f),A).replace(os.sep,'/'))
# v54: 파일마다 내용 해시를 붙인다. ART 가 ?v=해시 로 받아서, 같은 이름의 그림을 바꿔도 휴대폰 캐시가 새 그림을 받는다
import hashlib
ver={f:hashlib.sha256(open(os.path.join(A,f),'rb').read()).hexdigest()[:10] for f in files}
json.dump({"files":sorted(files),"v":ver},open(os.path.join(A,'index.json'),'w'),ensure_ascii=False)
print('assets/index.json',len(files),'files')
