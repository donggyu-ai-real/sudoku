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
/* 칸마다 [기준점 x(0~192), 크기]. 시트의 그림이 칸에 꽉 차게 맞춰져 있어서 그대로 넘기면 발이 미끄러지고 크기가 튄다.
   서 있는 자세는 두 발의 가운데, 달리는 자세는 몸통, 크기는 렌의 머리와 루미의 별을 재어 맞췄다. 그림을 바꾸면 다시 잰다 */
const FEET={
 ren:[[123,1],[126,1],[122.5,1],[114.5,1],[119,.9],[121,.9],[115,.9],[112,.9],[103,1],[109,1],[107,1],[126.5,1]],
 lumi:[[110,.9],[116,1],[98,1],[94,1],[99,1.15],[99,1.08],[102,1.09],[101,1.03],[97.5,.95],[102,1],[97,.97],[96,1]],
 foes:[[99,1],[99,1],[97.5,1],[90,1],[97,1],[101,1],[104,1],[95,1],[98,1],[95.5,1],[107.5,1],[106.5,1]]
},BASE={ren:123,lumi:104,foes:98}
function garden(where,outcome=''){
 stopGarden()
 const box=root.querySelector(where)
 if(!box||number>3)return
 const floor=number,mini=where==='.arena',won=outcome==='won',lost=outcome==='lost'
 box.classList.add('garden','garden'+floor)
 box.innerHTML=`<div class="panorama"></div><div class="petals"></div><i class="sprite courier"></i><i class="sprite kitten"></i><i class="sprite enemy"></i>`
 const [ren,cat,foe]=box.querySelectorAll('i')
 for(const [node,key] of [[ren,'ren'],[cat,'lumi'],[foe,'foes']])node.style.backgroundImage='url('+art[key]+')'
 box.style.setProperty('--vista','url('+(art['terrace'+floor]||art.terrace)+')')
 if(!mini){
   box.closest('.hero').classList.add('living')
   if(!outcome){
    const crest=document.createElement('div')
    crest.className='crest'
    crest.innerHTML='<strong>마탑의 <em>첫 별</em></strong><span>스도쿠　·　100층 등반</span>'
    box.append(crest)
    const b=$('#lb')
    b.innerHTML='';b.title='루미의 연습실'
    b.onclick=()=>{sound.play('mew');catRoom()}
   }
   for(let j=0;j<9;j++){
    const d=document.createElement('i')
    d.style.cssText='left:'+((j*47)%89)+'%;animation-delay:-'+j*1.37+'s;animation-duration:'+(6+j%5)+'s'
    box.querySelector('.petals').append(d)
   }
 }
 let tickId,frame=0,hit='',until=0,climb=false
 const draw=(el,i,key)=>{if(el.dataset.n!=i){let [x,s]=FEET[key][i];el.style.transformOrigin=x/1.92+'% 100%';el.style.transform='translateX('+(BASE[key]-x)/1.92+'%) scale('+s+')';el.style.backgroundPosition=(i%4*100/3)+'% '+(Math.floor(i/4)*50)+'%';el.dataset.n=i}}
 function update(first){
   if(!first&&(!box.isConnected||dlg.open||playing||document.hidden))return
   const n=frame++,m=n%78,action=n<until?hit:''
   const moving=climb||(n<5&&!mini&&!outcome&&!still.matches)
   const happy=won&&n<10&&!still.matches
   const a=still.matches?0:m===34?2:m%22<6?1:m%22<13?0:3
   const c=still.matches?0:m===38?2:m>67?8:m>49&&m<56?10:m%29<5?1:0
   draw(ren,moving?4+n%4:lost?10:happy?9:won?11:action==='player'||action==='both'?8:a,'ren')
   draw(cat,moving?4+(n+1)%4:won?3:lost?9:action?9:c,'lumi')
   const wing=[0,1,2,1][Math.floor(n/(mini?4:2))%4]
   const pose=still.matches?0:action==='rival'||action==='both'||lost?2:floor===1?wing:floor===2?[0,1,0,2][Math.floor(n/8)%4]:m>60&&m<69?1:0
   draw(foe,4*(floor-1)+(won?3:pose),'foes')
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
