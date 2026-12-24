/* 그림은 파일 안에 base64 로 들어 있다. 수백 KB 문자열을 스타일에 넣으면 화면을 바꿀 때마다 느려서, 처음 쓸 때 짧은 blob 주소로 바꾼다.
   그림마다 한 번만 만들어 끝까지 쓰므로 쌓이지 않는다 */
const art=new Proxy({},{get(made,k){
 if(!made[k]&&images[k]?.startsWith('art/'))made[k]=images[k]   // 배포용 빌드: 파일 주소를 그대로 쓴다
 if(!made[k]&&images[k]){let s=atob(images[k]),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);made[k]=URL.createObjectURL(new Blob([b],{type:'image/webp'}));images[k]=null}
 return made[k]
}})
/** 다음 층 그림을 결과 화면에서 미리 풀어 둔다. 올라가는 첫 장면이 끊기지 않는다 */
function warm(f){
 const s=scenes[fid(f)];if(!s)return
 setTimeout(()=>{for(const k of ['terrace'+f,s.scene,s.face])if(art[k]){const im=new Image();im.src=art[k];im.decode().catch(()=>{})}},400)
}
// Only public presentation events reach the arena. No board or solution access.
let stopGarden=()=>{}
const still=matchMedia('(prefers-reduced-motion: reduce)')
/* 배우는 data/ch1/actors.json 의 시트·줄 수·발 위치·자세 이름으로 그린다. 장면·방과 같은 데이터라 그림을 바꿔도 여기는 고치지 않는다.
   0~3번 칸은 어느 시트나 숨쉬기 줄이다. 상대는 idle 첫 칸부터 네 칸(대기 둘·행동·쓰러짐)을 쓴다. BASE 는 화면에서 발이 놓이는 자리 */
const BASE={ren:123,lumi:104,foe:98},troupe=chapter.actors.actors
function garden(where,outcome=''){
 stopGarden()
 const box=root.querySelector(where)
 const plain=chapter.backdrops?.[number]   // 인물이 없는 새 배경(art.json 의 backdrops). 있으면 인물이 그려진 옛 그림 대신 배경 + 인물로 그린다
 if(!box||(number>3&&!plain))return
 const floor=number,mini=where==='.arena',won=outcome==='won',lost=outcome==='lost'
 box.classList.add('garden','garden'+floor)
 box.innerHTML=`<div class="panorama"></div><div class="petals"></div><i class="sprite courier"></i><i class="sprite kitten"></i><i class="sprite enemy"></i>`
 const [ren,cat,foe]=box.querySelectorAll('i')
 const who={ren:troupe.ren,lumi:troupe.lumi,foe:floor<4?troupe['foe0'+floor]:null}
 for(const [node,key] of [[ren,'ren'],[cat,'lumi'],[foe,'foe']]){const d=who[key];if(!d){node.remove();continue}node.style.backgroundImage='url('+art[d.sheet]+')';node.style.backgroundSize=d.cols*100+'% '+d.rows*100+'%'}
 if(plain){
  box.classList.add('plain');box.style.cssText+=`;--iw:${plain.w};--ih:${plain.h};--ground:${plain.ground}`
  if(mini&&!who.foe)box.insertAdjacentHTML('beforeend','<div class="theirs" data-side="rival">'+emblem(floor)+'</div>')
 }
 box.style.setProperty('--vista','url('+(plain?art[plain.art]:art['terrace'+floor]||art.terrace)+')')
 if(!mini){
   box.closest('.hero').classList.add('living')
   if(!outcome){
    const crest=document.createElement('div')
    crest.className='crest'
    crest.innerHTML='<strong>마탑의 <em>첫 별</em></strong><span>스도쿠　·　100층 등반</span>'
    box.append(crest)
    const b=$('#lb')
    b.innerHTML='';b.title=named('루미의 연습실','연습실')
    b.onclick=()=>{sound.play('mew');catRoom()}
   }
   for(let j=0;j<9;j++){
    const d=document.createElement('i')
    d.style.cssText='left:'+((j*47)%89)+'%;animation-delay:-'+j*1.37+'s;animation-duration:'+(6+j%5)+'s'
    box.querySelector('.petals').append(d)
   }
 }
 let tickId,frame=0,hit='',until=0,climb=false
 const cell=(key,pose,n=0)=>{const f=(who[key].poses[pose]||who[key].poses.idle).frames;return f[n%f.length]},foe0=who.foe?cell('foe','idle'):0
 const draw=(el,i,key)=>{if(el.dataset.n!=i){const d=who[key],[x,s]=Array.isArray(d.foot[0])?d.foot[i]:d.foot;el.style.transformOrigin=x/1.92+'% 100%';el.style.transform='translateX('+(BASE[key]-x)/1.92+'%) scale('+s+')';el.style.backgroundPosition=(d.cols>1?i%d.cols*100/(d.cols-1):0)+'% '+(d.rows>1?Math.floor(i/d.cols)*100/(d.rows-1):0)+'%';el.dataset.n=i}}
 function update(first){
   if(!first&&(!box.isConnected||dlg.open||playing||document.hidden))return
   const n=frame++,m=n%78,action=n<until?hit:''
   const moving=climb||(n<5&&!mini&&!outcome&&!still.matches)
   const happy=won&&n<10&&!still.matches
   const a=still.matches?0:m===34?2:m%22<6?1:m%22<13?0:3
   const c=still.matches?0:m===38?2:m>67?cell('lumi','lick'):m>49&&m<56?cell('lumi','wink'):m%29<5?1:0
   draw(ren,moving?cell('ren','run',n):lost?cell('ren','sad'):happy?cell('ren','cheer'):won?cell('ren','look'):action==='player'||action==='both'?cell('ren','cast'):a,'ren')
   draw(cat,moving?cell('lumi','run',n+1):won?cell('lumi','happy'):lost||action?cell('lumi','alert'):c,'lumi')
   const wing=[0,1,2,1][Math.floor(n/(mini?4:2))%4]
   const pose=still.matches?0:action==='rival'||action==='both'||lost?2:floor===1?wing:floor===2?[0,1,0,2][Math.floor(n/8)%4]:m>60&&m<69?1:0
   if(who.foe)draw(foe,foe0+(won?3:pose),'foe')
 }
 box.addEventListener('pulse',e=>{if(!still.matches){hit=e.detail;until=frame+5}})
 box.addEventListener('depart',()=>{climb=true;box.classList.add('depart')})
 update(true)
 if(!still.matches)tickId=setInterval(()=>update(),110)
 stopGarden=()=>clearInterval(tickId)
}
function ascend(){
 const box=root.querySelector('.won .garden')
 if(!box||still.matches)return lobby()
 const stopOld=stopGarden
 stopGarden=()=>{}
 box.dispatchEvent(new Event('depart'));sound.play('rise')
 lobby()
 const host=root.querySelector('.hero')
 if(!host){stopOld();return}
 box.classList.add('lastView')
 host.prepend(box)
 setTimeout(()=>{stopOld();box.remove()},1150)
}
