from pathlib import Path
import base64,json
files=json.loads(Path('assets/index.json').read_text())['files']
images={f:'data:image/'+('svg+xml' if f.endswith('.svg') else f.split('.')[-1])+';base64,'+base64.b64encode(Path('assets',f).read_bytes()).decode() for f in files}
s=Path('index.html').read_text().replace('sdk3-naru','sdk3-naru-preview54').replace('let idx=null','const inlineArt='+json.dumps(images)+';let idx=null').replace('idxP=fetch(M.base','return Promise.resolve(new Set(Object.keys(inlineArt)));idxP=fetch(M.base').replace('im.src=M.base+rel;', 'im.src=inlineArt[rel];')
import re
s=re.sub(r"<link [^>]*>","",s)
Path('naru-complete.html').write_text(s)
g=Path('gallery.html').read_text().replace('<script src="src/world/wardrobe.js"></script>','<script>'+Path('src/world/wardrobe.js').read_text()+'</script>')
catalog={k:v for k,v in images.items() if k.startswith(('fig/','scene/','place/','fork/'))}
Path('naru-gallery.html').write_text(g.replace("url=k=>'assets/'+k",'catalog='+json.dumps(catalog)+',url=k=>catalog[k]'))
