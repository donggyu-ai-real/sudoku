from pathlib import Path
import base64,json
files=json.loads(Path('assets/index.json').read_text())['files']
images={f:'data:image/'+('svg+xml' if f.endswith('.svg') else f.split('.')[-1])+';base64,'+base64.b64encode(Path('assets',f).read_bytes()).decode() for f in files}
s=Path('index.html').read_text().replace('let idx=null','const inlineArt='+json.dumps(images)+';let idx=null').replace('idxP=fetch(M.base','return Promise.resolve(new Set(Object.keys(inlineArt)));idxP=fetch(M.base').replace('im.src=M.base+rel;', 'im.src=inlineArt[rel];')
Path('naru-complete.html').write_text(s)
g=Path('gallery.html').read_text().replace('<script src="src/world/data.js"></script>','<script>'+Path('src/world/data.js').read_text()+'</script>').replace('function im(key)', 'const catalog='+json.dumps(images)+';function im(key)').replace('src="assets/\'+key+', 'src="\'+catalog[key]+')
Path('naru-gallery.html').write_text(g)
