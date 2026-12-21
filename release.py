# 운영용 루트 묶음 만들기: python3 release.py [출력 폴더, 기본 release/]
# 저장소 루트에 그대로 놓이는 모양이다(루트 주소에서 v54 가 실행된다).
# 검사 장치(__v50)·qa.html·실험 파일은 넣지 않는다.
import os,shutil,subprocess,sys
here=os.path.dirname(os.path.abspath(__file__)); out=os.path.abspath(sys.argv[1] if len(sys.argv)>1 else os.path.join(here,'release'))
subprocess.run([sys.executable,'build.py'],cwd=here,check=True,stdout=subprocess.DEVNULL)
if os.path.exists(out): shutil.rmtree(out)
os.makedirs(out)
for f in ['index.html','sw.js','manifest.webmanifest','config.js','netlify.toml','gallery.html']: shutil.copy(os.path.join(here,f),out)
for d in ['assets','icons','vendor']: shutil.copytree(os.path.join(here,d),os.path.join(out,d))
# 도감(gallery.html)은 src/world/wardrobe.js 를 읽는다
os.makedirs(os.path.join(out,'src','world')); shutil.copy(os.path.join(here,'src','world','wardrobe.js'),os.path.join(out,'src','world'))
h=open(os.path.join(out,'index.html'),encoding='utf-8').read()
assert 'window.__v50' not in h, '검사 장치가 운영 빌드에 들어갔다'
print('release:',out)
