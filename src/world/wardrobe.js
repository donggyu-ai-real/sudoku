// Inventory and combat stats are unchanged. A skin is an independent, reversible choice.
const ROBES=(()=>{
 const list=[
 ['base','떠돌이','첫 여정'],['s_long','나루의 검객','외팔 검객 첫 승리'],['h_veil','검은 그림자','검은 삿갓 첫 승리'],['r_red','강을 건넌 자','나루의 주인 첫 승리'],['h_black','달빛 나그네','혼자 풀기 첫 S'],
 ['s_twin','쾌검 문도','쾌검 3단'],['r_layer','정검 문도','정검 3단'],['s_dark','심검 문도','심검 3단'],
 ['rank2','먼 길의 검객','일류'],['rank3','학의 장포','절정'],['rank4','산수 장포','초절정'],['rank5','백발의 고수','화경'],['rank6','은둔 고수','현경'],
 ['outfit_regular','객잔 단골','방문록 넷'],['outfit_host','객잔의 얼굴','방문록 여덟'],
 ['kwae4','쾌검 사범','쾌검 사범 시험'],['jeong4','정검 사범','정검 사범 시험'],['sim4','심검 사범','심검 사범 시험']
 ].map(([id,name,from])=>({id,name,from,file:'fig/'+(id==='base'?'me-idle':id)+'.webp'}))
 const find=id=>list.find(r=>r.id===id)
 // v52: 방문록·사범 차림은 장비가 아니라 S.outfits 에 따로 둔다 (v51은 모르는 차림이라 무시)
 const has=(s,id)=>!!find(id)&&(id==='base'||(id.startsWith('rank')?s.ng>=WORLD.RANKS[+id.slice(4)].ng:(s.inv.includes(id)||(s.outfits||[]).includes(id))))
 function current(s){
  if(has(s,s.outfit))return s.outfit
  return [s.eq.robe,s.eq.hat,s.eq.sword].find(k=>has(s,k))||'base'
 }
 function wear(s,id){
  if(!has(s,id))return s
  return {...(WORLD.ITEMS[id]?GROW.equip(s,id):s),outfit:id}
 }
 // 원화가 아직 없으면 기본 그림 + '원화 준비 중' (파일을 넣으면 바뀐다)
 function load(root){
  root.querySelectorAll('[data-skin]').forEach(i=>ART.img(find(i.dataset.skin).file).then(p=>{if(p){i.src=p.src;return}
   ART.img('fig/me-idle.webp').then(q=>{ if(!q){i.hidden=true;return} i.src=q.src; i.classList.add('tmp'); const b=i.closest('button,.gift'); if(b) b.dataset.tmp='1' })}))
 }
 return {list,find,has,current,wear,load}
})()
