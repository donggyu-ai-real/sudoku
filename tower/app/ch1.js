/* 1장 화면: 장면을 언제 트는지, 전리품·상대 도감, 여행자의 방, 루미의 마법. 규칙은 story.js, 재생은 scene.js, 사용권 셈은 엔진(tower.useLumi)이 한다.
   game.js 와 한 덩어리로 묶인다. 저장하는 것은 본 장면(db.story)뿐이고, 가진 것은 늘 돌파 기록에서 계산한다. */
let playing=null,here=0,tuned=0,lumiCell=null,lumiLeft=0
const lib=chapter,sceneOf=id=>lib.scenes.scenes.find(s=>s.id===id),lootOf=f=>lib.collection.loot.find(l=>l.floor===f),byId=(k,id)=>lib.collection[k].find(x=>x.id===id),inChapter=f=>f>=lib.scenes.chapter.floors[0]&&f<=lib.scenes.chapter.floors[1]
function tune(n){tuned=n;sound.music(n&&db.music&&!document.hidden?n:0)}
/** skip: 없던 것으로 칠 층(이전 모습을 볼 때) */
function world(skip=[]){let fs=tower.floors().filter(f=>f.cleared&&!skip.includes(f.no));return makeWorld({cleared:new Set(fs.map(f=>f.no)),solo:new Set(fs.filter(f=>f.solo).map(f=>f.no)),seen:db.story.seen,loot:lib.collection.loot})}

/* ── 장면 ── 결과가 정해진 순간 틀 장면을 queue 에 적어 저장하고, 끝까지 보거나 건너뛰면 지운다. 도중에 꺼지면 다시 열 때 처음부터 튼다 */
function playStory(id,then=()=>{}){
 let s=sceneOf(id);if(playing||mode==='play')return
 if(!s)return then()
 let host=document.createElement('div'),under=[...root.children];host.className='scene';under.forEach(e=>e.inert=true);root.append(host);window.scrollTo(0,0)
 playing=playScene({host,scene:s,actors:lib.actors.actors,backgrounds:lib.scenes.backgrounds,art:k=>art[k],still:still.matches,sound:sound.play,music:k=>tune(k?MUSIC[k]:0),onEnd(){
  playing=null;shownAt=clock();host.remove();under.forEach(e=>e.inert=false);db.story.seen[id]??=Date.now();save();tune(mode==='home'?number:0);then()
 }})
}
const due=ctx=>pickScene(lib.scenes.scenes.filter(s=>!tooSoon(s)),ctx,db.story.seen)
/** 루미를 만나기 전에는 층을 가리지 않는 패배·재방문 장면(빈 의자, 잠든 루미, 비어 있는 자리)을 틀지 않는다. 본 것으로 치지도 밀어 두지도 않는다 */
const tooSoon=s=>!metLumi()&&['loss','visit'].includes(s.when?.on)&&!s.when.floor
function storyAfter(s,r){   // 정산 직후. 저장은 부르는 쪽이 한다
 let by=s.aided?'lumi':'solo',cause=r.win?null:r.cause,floor=number,x=tower.floor(fid(floor)),streak=0
 for(let h of tower.summary().history)if(h.no===floor){if(h.outcome==='win')break;if(h.outcome==='loss')streak++}
 let ctx=!s.done?{on:'round',floor,result:s.win?'win':'loss',score:s.points.join(':'),cause}:s.outcome==='win'?{on:'win',floor,by,first:s.firstClear,final:s.firstClear&&floor===lib.scenes.chapter.floors[1]}:s.outcome==='loss'?{on:'loss',floor,by,cause,first:x.losses===1,count:x.losses,streak}:null
 let pick=ctx&&due(ctx);if(pick)db.story.queue=[pick.id]
}
/** 밀린 장면을 튼 뒤 then */
function onward(then){let id=db.story.queue[0],s=id&&sceneOf(id);if(s&&tooSoon(s)){db.story.queue=[];save();id=null}if(!id)return then();playStory(id,()=>{db.story.queue=[];save();then()})}
/** 이 층에 막 도착했으면 방문을 센다. 장면을 틀면 true */
function visitNow(){
 let f=number;if(here===f||trial||retry||tower.active())return false
 here=f;let n=db.story.visits[f]||0,s=due({on:'visit',floor:f,first:!n&&!tower.floor(fid(f)).tries,count:n+1}),done=()=>{db.story.visits[f]=n+1;save()}
 if(s)playStory(s.id,done);else done()
 return !!s
}
function arrive(){let f=number;setTimeout(function wait(){
 if(mode!=='home'||number!==f||playing)return
 if(dlg.open||root.querySelector('.lastView'))return setTimeout(wait,200)
 if(db.story.queue.length)return onward(wait)
 visitNow()
})}
document.addEventListener('keydown',e=>{if(!playing||dlg.open)return;if([' ','Enter','ArrowRight'].includes(e.key)&&!e.target.closest('.skip')){e.preventDefault();playing.next()}else if(e.key==='Escape')playing.skip()})

/* ── 수첩: 장면·전리품·상대 ── */
const tabs=now=>`<div class="tabs" style="--n:${2+!!chapters.length+!!(lib.scenes.scenes.length||!chapters.length)}">${[...(chapters.length?[['이야기','journal()']]:[]),...(lib.scenes.scenes.length||!chapters.length?[['장면','sceneList()']]:[]),['전리품','lootList()'],['상대','foeList()']].map(([s,f])=>`<button class="${s===now?'on':''}" onclick="${f}">${s}</button>`).join('')}</div>`
/** 전리품 그림. 전용 그림(art.json 의 icons)이 있으면 그것을, 없으면 지금처럼 icon 을 쓴다 */
const lootArt=l=>art[lib.icons?.[l.id]||l.icon]
/** 읽은 카드는 본 장면과 같은 자리(db.story.seen)에 id 로 남긴다. 저장 모양은 그대로고, 옛 코드는 모르는 id 를 지나친다 */
const readCard=id=>{if(!db.story.seen[id]){db.story.seen[id]=Date.now();save()}},unread=id=>!db.story.seen[id]
/** 가장 최근에 얻은 전리품. 처음 돌파하는 순서는 늘 층 순서다 */
const newestLoot=()=>{let w=world();return lib.collection.loot.filter(l=>w.loot.has(l.id)).sort((a,b)=>b.floor-a.floor)[0]}
const sheet=(tab,html)=>modal(`<div class="sticky">${btn('닫기','back()')}</div>${tabs(tab)}${html}`)
const canSee=id=>{let s=sceneOf(id);return !!s&&canReplay(s,{cleared:world().cleared,seen:db.story.seen})}
function replay(id,back='sceneList'){if(!canSee(id)||playing||mode==='play')return;closeBox();playStory(id,()=>back&&window[back]())}
function sceneList(){
 let list=lib.scenes.scenes.filter(s=>canSee(s.id))
 sheet('장면',`<h3>다시 보기　${list.length}</h3>${list.map(s=>`<button class="fl" onclick="replay('${s.id}')"><b>${esc(s.title)}</b><small>보기</small></button>`).join('')||'<p>아직 본 장면이 없어요.</p>'}`)
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
function lootList(){
 let w=world(),cell=l=>{let on=w.loot.has(l.id);return `<button class="${on?'':'off'} ${l.kind}" onclick="lootCard('${l.id}')"><img alt="" src="${on?lootArt(l):art[l.icon]}"><span>${on?esc(l.name):'???'}</span>${on&&unread(l.id)?'<em>새것</em>':''}</button>`},top=newestLoot(),of=k=>lib.collection.loot.filter(l=>l.kind===k)
 sheet('전리품',`<h3>전리품　${w.loot.size} / ${lib.collection.loot.length}</h3>${top?`<button class="recent" onclick="lootCard('${top.id}')"><img alt="" src="${lootArt(top)}"><span><small>최근에 얻은 것</small><b>${esc(top.name)}</b>${esc(top.desc)}</span></button>`:''}<div class="loots">${of('normal').map(cell).join('')}</div><h3>관문 전리품</h3><div class="loots">${of('boss').map(cell).join('')}</div>`)
}
function lootCard(id){
 let l=byId('loot',id),on=world().loot.has(id),f=byId('foes',l.foe);if(on)readCard(id)
 sheet('전리품',`<div class="card ${on?'':'off'} ${l.kind}"><img alt="" src="${on?lootArt(l):art[l.icon]}"><h3>${on?esc(l.name):'???'}</h3></div>${on?`<p>${esc(l.desc)}</p>`:''}<p class="how">${esc(l.how)}</p>${on?btn(esc(f.name),`foeCard('${f.id}')`):''}${l.scene&&canSee(l.scene)?btn('이야기 다시 보기',`replay('${l.scene}','lootList')`):''}${btn('전리품 목록','lootList()')}`)
}
const metFoe=f=>f.floor<=tower.summary().highest+1
function foeList(){
 let w=world(),list=lib.collection.foes
 sheet('상대',`<h3>상대　${list.filter(f=>w.cleared.has(f.floor)).length} / ${list.length}</h3>${list.map(f=>`<button class="fl" ${metFoe(f)?'':'disabled'} onclick="foeCard('${f.id}')">${metFoe(f)?`<img alt="" class="icon" src="${art[f.art]}">`:'<span class="empty">?</span>'}<b>${f.floor}층　${metFoe(f)?esc(f.name):'???'}</b><small>${w.cleared.has(f.floor)?unread(f.id)?'새 이야기':'돌파':metFoe(f)?'도전 중':'잠김'}</small></button>`).join('')}`)
}
function foeCard(id){
 let f=byId('foes',id);if(!metFoe(f))return
 let on=world().cleared.has(f.floor),l=byId('loot',f.loot);if(on)readCard(id)
 sheet('상대',`<div class="card face"><img alt="" src="${art[f.art]}"><h3>${f.floor}층　${esc(f.name)}</h3></div><p>${on?esc(f.desc):'돌파하면 이야기가 열려요.'}</p>${btn('전리품　'+(on?esc(l.name):'???'),`lootCard('${l.id}')`)}${f.scene&&canSee(f.scene)?btn('이야기 다시 보기',`replay('${f.scene}','foeList')`):''}${btn('상대 목록','foeList()')}`)
}
function gain(s){   // 결과 화면의 획득 줄
 let l=s.firstClear&&lootOf(number);if(!l)return ''
// 관문 전리품은 첫 층 전리품 곁(책상)에 놓인다. 놓인 곳과 열린 이야기를 여기서 알려 주고 따로 창을 띄우지 않는다
 let boss=l.kind==='boss',first=boss&&lootOf(lib.scenes.chapter.floors[0]),pic=k=>`<img alt="" src="${lootArt(k)}">`
 return `<button class="gain ${boss?'boss':''}" onclick="lootCard('${l.id}')">${first?pic(first):''}${pic(l)}<span>전리품　<b>${esc(l.name)}</b><small>${boss?'방 책상':'방 선반'}에 놓음 · 새 상대 이야기</small>${boss?`<small class="magic">${lib.icons?.magic?`<img alt="" src="${art[lib.icons.magic]}">`:''}루미의 마법 +1</small>`:''}</span></button>`
}

/* ── 여행자의 방 ── */
let roomShape=''
/** 화면 낭독기가 읽는 이름. 전리품이 놓인 가구는 물건 이름까지, 만나기 전의 루미는 이름 없이 */
function says(o){let l=o.open?.loot&&byId('loot',o.open.loot);return l&&o.state&&l.name!==o.label?`${o.label}, ${l.name}`:o.actor==='lumi'?named(o.label,'검은 고양이'):o.label}
function openRoom(past=false){
 let mine=[...world().cleared].filter(inChapter),last=Math.max(0,...mine);roomShape=layoutOf(root.clientWidth,root.clientHeight)
 let seen=resolveRoom(lib.room,world([...world().cleared].filter(f=>!db.story.room.includes(f))),roomShape),now=resolveRoom(lib.room,world(past?[last]:[]),roomShape),fresh=past?[]:changed(seen,now)
 view('room',`<div class="room"><div class="row roomnav">${btn('돌아가기','lobby()','badge')}${last?btn(past?'지금 모습':'이전 모습',`openRoom(${!past})`,'badge'):''}</div>${now.map(o=>{
  if(o.backdrop)return `<img class="wall" alt="" src="${art[o.art]}" style="z-index:${o.z}">`
  let at=`style="--x:${o.x};--y:${o.y};--w:${o.w};z-index:${o.z}" data-id="${o.id}"`,own=o.open?.loot&&byId('loot',o.open.loot),body=o.art?`<img alt="" src="${own&&o.art===own.icon?lootArt(own):art[o.art]}">`:'',c=`thing ${o.actor?'live':''} ${fresh.includes(o.id)?'fresh':''}`
  return o.open?`<button class="${c}" aria-label="${esc(says(o))}" onclick="touch('${o.id}')" ${at}>${body}</button>`:`<div class="${c}" ${at}>${body}</div>`}).join('')}</div>`)
 let live=now.filter(o=>o.actor).map(o=>{let d=lib.actors.actors[o.actor],s=createSprite(d,art[d.sheet]);root.querySelector(`[data-id="${o.id}"]`).append(s.el);return {s,o}}),t0=clock()
 let beat=first=>{if(!first&&(dlg.open||document.hidden||playing))return;for(let {s,o} of live){s.pose(o.pose,still.matches?0:clock()-t0,o.dir);s.el.style.transform=`translateX(${50-s.fx*100}%) `+s.turn(o.dir)}}
 beat(true);if(live.length&&!still.matches){let t=setInterval(beat,130);stopGarden=()=>clearInterval(t)}
 if(!past&&mine.join()!==db.story.room.join()){db.story.room=mine;save()}
}
function touch(id){
 let o=lib.room.objects.find(x=>x.id===id).open;if(!o)return
 if(o.loot)lootCard(o.loot);else if(o.foe)foeCard(o.foe);else if(o.scene&&lib.scenes.scenes.length)canSee(o.scene)?replay(o.scene,''):sceneList();else journal()
}
window.addEventListener('resize',()=>{if(mode==='room'&&!playing&&layoutOf(root.clientWidth,root.clientHeight)!==roomShape)openRoom()})

/* ── 루미의 마법 ── 순서: 판 저장 → 쓴 기록 저장 확인 → 채움 → 판 저장. 앞이 실패하면 뒤로 가지 않는다 */
const cellName=i=>`${Math.floor(i/9)+1}행 ${i%9+1}열`
function hold(html){if(paused===null){tick();if(mode!=='play')return;duel.pause();paused=clock();root.style.visibility='hidden';checkpoint()}modal(html)}
function askLumi(){
 if(mode!=='play'||paused!==null||duel.canAssist(sel)||(!trial&&!lumiLeft))return
 lumiCell=sel
 hold(`<b>${named('루미의 마법','한 칸 도움')}</b><p><b>${cellName(sel)}</b> 빈칸을 정답으로 채울까요?</p><p>${trial?'연습에서는 한 판에 한 번 무료예요.':`사용권 ${lumiLeft}장 → ${lumiLeft-1}장. 채운 칸은 바꿀 수 없고, 지거나 그만둬도 사용권은 돌아오지 않아요.`}</p>${trial?'':`<p>이번 도전은 <b>${named('루미와 돌파','도움받은 돌파')}</b>로 남고, 다음 층과 전리품은 똑같이 열려요. 단독 기록은 나중에 다시 도전할 수 있어요.</p>`}${btn('이 칸 채우기','useLumi()')}${btn('취소','back()')}`)
}
function useLumi(){
 let i=lumiCell,d=duel;lumiCell=null;if(i===null||mode!=='play'||paused===null)return
 // 자물쇠를 얻는 동안(보통 몇 ms) 판은 멈춘 채다. 그사이 취소했거나 판이 바뀌었으면 쓰지 않는다
 return trial?cast(i,true):spend(free=>duel===d&&mode==='play'&&paused!==null?cast(i,free):null)
}
function cast(i,free){
 back();if(duel.canAssist(i))return
 if(!trial){
  if(!free)return void hold('<b>다른 창에서 '+named('루미의 마법을','한 칸 도움을')+' 쓰는 중이에요.</b><p>사용권은 줄지 않았어요. 잠시 뒤에 다시 눌러 주세요.</p>'+btn('계속 풀기','back()'))
  let kept=tower.keep(duel.snapshot()),r=kept.ok?tower.useLumi({...roundID,cell:i}):{ok:false,code:'save'}
  if(!r.ok){lumiLeft=tower.lumi().left;return void hold('<b>'+named('루미의 마법을','한 칸 도움을')+' 쓰지 못했어요.</b><p>'+({save:'이 기기에 기록을 저장할 수 없어요. 사용권은 줄지 않았어요.',none:'남은 사용권이 없어요. 다른 창에서 먼저 썼을 수 있어요.',used:'이 판에서는 다른 창에서 이미 썼어요.'}[r.code]||'다른 창에서 이 도전을 마쳤어요.')+'</p>'+btn('계속 풀기','back()'))}
 }
 duel.assist(i);lumiLeft=tower.lumi().left;sel=i;pencil=false;refresh();sound.play('rise');return {ok:true}
}
/** 값을 치른 뒤 채우기 전에 꺼진 판을 되살린다 */
function mendLumi(){let x=trial?null:tower.lumiAt(roundID.id,roundID.round);if(x&&!duel.view().assist.used)duel.assist(x.cell,{force:true})}
