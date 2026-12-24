'use strict'
/* 100층 게임 화면. 판정·정산·저장은 엔진이 하고 여기서는 보여 주기만 한다. tools/build-app.mjs 가 엔진·데이터·그림과 묶는다.
   묶을 때 들어오는 이름: setup fid createSound createStageView createDuel floors scenes cueRules images chapters content (그림은 garden.js 의 art 로 쓴다) */
const $=q=>document.querySelector(q),root=$('main'),dlg=$('dialog'),clock=()=>performance.now(),tm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),exact=s=>tm(s)+'.'+String(Math.round(s*1000)%1000).padStart(3,'0')
let db={quiet:true,zoneIntro:false,drill:0,practice:{},input:{}}
const {tower,repo,saved,upcoming,spend}=setup(floors,{practiced:f=>db.practice[f]||0,peerNotes:()=>db.input.clean})
let duel,roundID,trial=false,game,plan,g,p,m,sel,pencil,mode='',afterStory=()=>{},retry=false,paused=null,elapsed=0,number=1,zone=false,latest,busy=false
// 독립판(twr1.ascent-ui-v1)에서 쓰던 설정은 처음 한 번만 읽어 온다
try{Object.assign(db,saved.settings?.ascent||JSON.parse(localStorage.getItem('twr1.ascent-ui-v1')||'{}'))}catch{}
db.practice??={};db.input=cleanInput(db.input);db.log=cleanLog(db.log);
// 콘텐츠 판마다 열람 기록을 따로 둔다. 옛 판(record 없음)의 기록은 새 판에서도 지우지도 고치지도 않는다
const oldStory=saved.settings?.story,stories=saved.settings?.stories
db.story=cleanStory(content.record?stories?.[content.record]:oldStory)
const sound=createSound(()=>!db.quiet),stage=createStageView({rules:cueRules,root,audio:sound,now:clock})
tower.on(stage.handle)
tower.on(e=>{if(e.type==='save.failed')warning()})
function sync(){db.top=tower.summary().highest;db.active=tower.active()}
sync()
function warning(){$('#warn').textContent=repo.readOnly?'더 새로운 버전에서 저장한 기록이라 이 화면에서는 저장하지 않습니다.':'이 브라우저에서 저장할 수 없어요. 창을 닫으면 진행이 사라집니다.'}
function flush(){if(repo.pending().length&&!repo.flush().ok)warning();else if(!repo.readOnly)$('#warn').textContent=''}
function save(){let {music,quiet,zoneIntro,drill,practice,log,input}=db;if(!repo.saveSettings({...saved.settings,ascent:{music,quiet,zoneIntro,drill,practice,log,input},...(content.record?{stories:{...stories,[content.record]:db.story}}:{story:db.story})}).ok)warning()}
const row=(a,b)=>'<div class="row">'+a+b+'</div>',btn=(s,f,c='minor')=>`<button class="${c}" onclick="${f}">${s}</button>`,go=(a,b)=>btn(a+'<span>→</span>',b,'go')
const worlds=['','해 뜨는 정원','잠긴 회랑','나무의 도서관','청동 종탑','밤의 서고','공중 온실','설원의 결투장','백각의 문','유리 다리','별의 관측소','건너편 바다']
const first=()=>tower.active()?.no||Math.min(100,tower.summary().highest+1)
function state(f,practice){
 let r=floors[f-1],a=tower.active(),active=a&&a.no===f
 let k=active?a.round:0,set=active?a.points:[0,0],next=upcoming(f,k,practice)
 let d=active?r.deck.find(x=>x.z===tower.activeState.rounds[k].puzzle)||next:next
 return {r,set,k,d,q:r.rounds[k],need:Math.ceil(r.seq.length/2)}
}
function position(f){
 let s=scenes[fid(f)];number=f
 document.body.style.setProperty('--blur','url('+art['w'+s.region]+')');root.style.setProperty('--cover','url('+art[s.scene]+')')
 root.style.setProperty('--land','url('+art['w'+s.region]+')')
 root.style.setProperty('--fight','url('+art.strip+')')
 root.style.setProperty('--win','url('+art[s.win]+')')
}
/** 루미의 작은 얼굴. 장면과 같은 표정 목록(actors.json)을 쓴다 */
const lumiFace=k=>{let f=chapter.actors.actors.lumi.faces;return art[f[k]||f.default]}
/** 루미를 만났는가. 새 판에서는 첫 층을 돌파하기 전까지 이름을 쓰지 않는다. 돌파 기록에서 계산하고 따로 저장하지 않는다 */
const metLumi=()=>content.id==='old'||tower.floor(fid(chapter.scenes.chapter.floors[0])).cleared,named=(a,b)=>metLumi()?a:b
function emblem(f){return `<img alt="" class="icon" src="${art[scenes[fid(f)].face]}">`}
// 화면이 바뀌면 단추가 같은 자리에 겹친다(제출 → 다음 층 → 대결 시작 → 숫자판). 이어서 누른 두 번째 터치는 버린다
let shownAt=-1e9
root.addEventListener('click',e=>{if(clock()-shownAt<350){e.stopPropagation();e.preventDefault()}},true)
function view(name,html){if(mode){shownAt=clock();requestAnimationFrame(()=>{shownAt=clock()})}stopGarden();if(playing){playing.destroy();playing=null}tune(name==="home"?number:0);mode=name;root.toggleAttribute('data-unmet',!metLumi());root.innerHTML=html;root.style.visibility='';window.scrollTo(0,0)}
function modal(html){clearInterval(drillTimer);dlg.innerHTML=html;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function closeBox(){clearInterval(drillTimer);dlg.close()}
function info(){
 if(dlg.open)return
 if(mode==='play'){tick();duel.pause();paused=clock();root.style.visibility='hidden';checkpoint()}
 let text=mode==='play'?`<b>${number}층　·　${tm(elapsed)} 경과</b><p>${rules(zone)}</p><p>메모를 켜고 후보 숫자를 누르세요. 모든 칸을 채우고 제출해야 결과가 나옵니다.</p>${btn('계속 풀기','back()')}${btn('입력과 화면','inputSheet()')}${btn(trial?'연습 끝내기':'저장하고 나가기','leave()')}${trial?'':btn('이번 판 포기','giveUp()')}`:`<b>마탑의 첫 별</b><p>백 층을 오르는 스도쿠 대결입니다. 층은 한 번 열면 닫히지 않아요. 10층마다, 그리고 76층에는 여러 판을 겨루는 관문이 있어요.</p><p>${rules(false)}<br>${rules(true)}</p><p>진행은 이 브라우저에만 저장돼요. 장치를 바꾸거나 파일을 옮기면 이어지지 않을 수 있어요.</p>${btn(db.quiet?'효과음 켜기':'효과음 끄기','toggleSound()')}${btn(db.music?'입구 음악 끄기':'입구 음악 켜기','toggleMusic()')}${btn('입력과 화면','inputSheet()')}${btn('등반 기록','records()')}${btn('완료 기록 내보내기','backup()')}${btn('완료 기록 합치기','importPrompt()')}${btn('닫기','back()')}`
 modal(text)
}
function toggleMusic(){db.music=!db.music;save();tune(tuned);closeBox();info()}
// 소리 장치는 누른 뒤에만 열린다. iOS 는 pointerdown 을 누른 것으로 치지 않아 click 을 쓰고, 전화 등으로 끊긴 뒤에도 다시 연다
document.addEventListener('click',()=>{if(db.music&&tuned)sound.music(tuned)},true)
document.addEventListener('visibilitychange',()=>{tune(tuned);if(document.hidden)sound.sleep()})
function toggleSound(){db.quiet=!db.quiet;save();closeBox();sound.play('on');info()}
function rules(z){return z?'구역전 · 3×3 구역을 상대보다 먼저 채우면 잠정 1점. 5곳 이상을 얻고 전부 맞히면 승리합니다. 수정하면 그 구역의 시간이 갱신됩니다.':'추월전 · 상대보다 먼저 전부 맞혀 제출하세요. 동시 제출은 상대 승리입니다.'}
function back(){if(paused!==null){duel.resume();paused=null;root.style.visibility=''}closeBox()}
function leave(){if(trial)tower.abandon();paused=null;closeBox();lobby()}
function giveUp(){modal('<b>이번 판을 포기할까요?</b><p>해당 판은 패배로 기록됩니다. 이전에 오른 층은 유지됩니다.</p>'+btn('계속 풀기','back()')+btn('포기','closeBox();finish(true)'))}
dlg.oncancel=e=>{e.preventDefault();back()}
// 브라우저가 cancel 없이 닫는 경우가 있다(누른 것 없이 Esc·뒤로). 가려진 판이 그대로 남지 않게 한다
dlg.onclose=()=>{if(dlg.open)return;clearInterval(drillTimer);if(mode==='play'&&paused!==null)back()}
// 다른 탭이 올린 층을 받아들인다
window.addEventListener('storage',e=>{if(e.key?.startsWith('twr1.progress@'+repo.owner)){repo.refresh();if(mode==='home'&&!busy&&!trial&&!retry&&!playing)lobby()}})
// again: 이미 돌파한 층에 기록을 남기며 다시 도전한다(루미와 돌파한 층의 단독 돌파)
function lobby(f=first(),practice=false,again=false){
 sync();position(f);trial=practice||!!tower.active()?.practice;retry=!trial&&f<=db.top&&(again||!!db.active)
 let {r,set,k,d,q,need}=state(f,trial),active=db.active&&db.active.no===f&&db.active.ready
 
 let z=q.mode==='zone',complete=db.top===100&&!practice&&!db.active&&!retry
 if(complete)return ending()
 let goal=z?'9구역 중 5곳을 먼저 채우고 전부 맞히세요.':tm(d.end)+'보다 먼저 전부 맞혀 제출하세요.'
 let known=tower.floor(fid(f)),title=trial?'연습　·　기록 제외':retry&&need===1?'단독 돌파 도전':need>1?`관문　${need}승 선취　 ·　 ${set[0]} : ${set[1]}`:`최고 돌파 ${db.top}층　 /　 100층`
 view('home',`<div class="hero"><div class="poster"></div>
 <div class="row topnav">${btn('층 지도','mapView()','badge')}${btn('여행자의 방','openRoom()','badge')}${btn('여행 수첩','journal()','badge')}${btn('설정','info()','badge')}</div>
 <button id="lb" aria-label="${named('루미의 연습실','연습실')}" onclick="catRoom()"><img src="${lumiFace(f%2?"default":"surprise")}"></button><section><div class="cap">${f===1&&!db.top?'첫 대결':title}</div><div class="title">${f}층　${f===3?'구리 바닥':f===2?'등불 회랑':worlds[r.region]}</div>
 <div class="foeline">${emblem(f)}<div><b>${r.name}　·　${z?'구역전':'추월전'}</b><br>${goal}</div></div>
 ${go(active?'이어 풀기':trial?'연습 시작':need>1?(k+1)+'번째 대결 시작':'대결 시작',active?'resume()':'prepare()')}
 ${trial||retry?`<div class="row">${trial&&!db.active&&known.lumi&&!known.solo?btn('단독 돌파 도전',`lobby(${f},false,true)`):''}${btn('등반으로 돌아가기','lobby()')}</div>`:db.top===0&&!db.active?btn(named('루미와 60초 훈련','60초 연습'),'catRoom()'):btn('등반 기록','records()')}</section></div>`)
 garden(".poster");arrive()
}
function prepare(){
 if(playing||visitNow())return   // 층에 오르자마자 눌러도 방문 장면을 먼저 본다
 let {r,k,q}=state(number,trial)
 if(q.mode==='zone'&&!db.zoneIntro){modal('<b>첫 구역전</b><p>'+rules(true)+'</p><p>상대보다 늦게 완주해도 됩니다. 같은 시각이면 상대가 구역을 가져가요. 보드 상단에서 나와 상대의 구역을 확인하세요.</p>'+btn('시작','closeBox();db.zoneIntro=true;start()')+btn('취소','back()'));return}
 start()
}
async function start(){
 if(mode!=='home'||busy||playing)return   // 장면이 나오는 동안에는 대결이 시작되지 않는다
 busy=true
 try{
   if(!tower.active()){
    let a=tower.enter(fid(number),{practice:trial})
    if(!a.ok)throw Error(a.code)
    if(trial){db.practice[number]=(db.practice[number]||0)+1;save()}
   }
   let out=await tower.prepareRound()
   if(!out.ok)throw Error(out.code)
   let a=tower.active();roundID={id:a.id,round:a.round};trial=a.practice;position(a.no)
   duel=createDuel({spec:out.spec,now:clock,saved:out.saved});duel.on(stage.handle)
   zone=out.spec.mode==='zone';plan={end:Math.round(out.spec.par*out.spec.rival.pace)}
   let r=floors[number-1]
   out.saved?.started?duel.resume():duel.start()
   mendLumi();lumiLeft=tower.lumi().left
   let v=duel.view();p=v.puzzle;g=v.board;m=v.notes;sel=g.indexOf(0);if(sel<0)sel=0;pencil=false;pen=0
   mount(r);checkpoint()
 }catch(e){
  if(e.code==='engine-mismatch'){tower.voidActive();lobby();modal('<b>이어 할 수 없는 판입니다.</b><p>게임이 바뀌기 전에 저장한 판이라 승패 없이 닫았어요. 오른 층은 그대로입니다.</p>'+btn('확인','back()'));return}
  console.error(e);modal('<b>판을 시작할 수 없습니다.</b><p>입구에서 다시 시도하거나 이 도전을 종료해 주세요.</p>'+btn('입구','back();lobby()')+btn('도전 종료','tower.abandon();back();lobby()'))}
 finally{busy=false}
}
function resume(){start()}
function mount(r){
 view('play',`<div class="match ${zone?'zone':''}"><div class="head"><div class="bar row"><button onclick="info()">Ⅱ　${trial?'연습 ':''}${number}층</button><strong id="gap"></strong><span id="time"></span></div>
 <div class="arena ${number===3?'ram':''}"><div class="theirs" data-side="rival">${emblem(number)}</div></div>
 <div class="score"><div class="meters">${['렌',r.name].map((s,i)=>'<div data-side="'+['player','rival'][i]+'">'+row('<span>'+s+'</span>','<b id="n'+i+'"></b>')+'<i><u id="p'+i+'"></u></i></div>').join('')}</div><div id="zones"></div></div></div>
 <div class="board"></div><div class="trackmsg" id="hint"></div><div class="input"><div class="tools"><button data-k="undo">되돌리기</button><button data-k="0">지우기</button><button id="memo" data-k="memo">메모</button><button id="lumi" onclick="askLumi()">${named('루미','도움')} <b></b></button><button id="submit" onclick="submit()">제출</button></div><div class="keys">${Array.from({length:9},(_,i)=>`<button data-k="${i+1}">${i+1}</button>`).join('')}</div></div></div>`)
 garden(".arena")
 for(let i=0;i<81;i++){let b=document.createElement('button');b.dataset.cell=i;$('.board').append(b)}
 listen($('.match'));dress();draw();paused=null;tick()
}

function draw(){
let aid=duel.view().assist,hot=pen||g[sel]
let all=$('.board').children
for(let i=0;i<81;i++){
let b=all[i],v=g[i]
b.className='cell'+(p[i]?' fixed':'')+(i===aid.cell?' magic':'')+(i===sel?' selected':v&&v===hot?' matching':(Math.floor(sel/9)===Math.floor(i/9)||sel%9===i%9||box(sel)===box(i))?' peer':'')
let html=v?String(v):m[i]?'<small>'+Array.from({length:9},(_,j)=>(m[i]&(2<<j)?(j+1===hot?'<span class="on">':'<span>')+(j+1):'<span>')+'</span>').join('')+'</small>':''
if(b.innerHTML!==html)b.innerHTML=html
b.setAttribute('aria-label',(Math.floor(i/9)+1)+'행 '+((i%9)+1)+'열 '+(v||'빈칸'))
}
$('#memo').classList.toggle('enabled',pencil);$('#memo').setAttribute('aria-pressed',pencil)
for(let b of $('.keys').children){let d=+b.dataset.k;b.className=d?(d===pen?'armed ':'')+(g.filter(v=>v===d).length>8?'done':''):'wipe'}
$('#submit').disabled=g.includes(0)
$('#lumi').disabled=aid.used||!!g[sel]||(!trial&&!lumiLeft);$('#lumi b').textContent=trial?'체험':lumiLeft
}

const box=i=>Math.floor(i/27)*3+Math.floor(i%9/3)
function checkpoint(){if(mode==='play'&&!duel.result()){tower.keep(duel.snapshot());flush()}}
function refresh(){let v=duel.view();g=v.board;m=v.notes;draw();tick();checkpoint()}
function memo(){pencil=!pencil;draw()}
function undo(){if(duel.undo().ok)refresh()}
/** n 은 숫자, 0 은 지우기. 늘 선택한 칸에 넣는다 */
function put(n){if(paused!==null||mode!=='play')return
 let x=!n?duel.erase(sel):pencil?duel.note(sel,n):duel.place(sel,n)
 if(x.ok)refresh()
}
function zones(z){return z.map((o,i)=>`<i class="${o||''}" aria-label="${i+1}구역">${o==='player'?'나':o==='rival'?'적':'·'}</i>`).join('')}
function tick(){
 if(mode!=='play'||paused!==null)return
 duel.tick();stage.frame()
 if(duel.result())return finish()
 let v=duel.view();elapsed=v.sec
 let me=v.filled,opp=v.rival.filled,n=v.total
 if(zone){
  me=v.zones.filter(x=>x==='player').length;opp=v.zones.filter(x=>x==='rival').length;n=9
  let z=zones(v.zones);if($('#zones').dataset.v!==z){$('#zones').innerHTML=z;$('#zones').dataset.v=z}
 }
 let gap=me-opp
 $('#gap').textContent=zone?'잠정 '+me+' : '+opp:v.locked?'상대 완주':gap?Math.abs(gap)+'칸 '+(gap>0?'앞섬':'뒤짐'):'동점'
 $('#time').textContent=tm(elapsed)+(zone?'':' / '+tm(plan.end))
 $('#hint').textContent=v.canSubmit?'전부 채웠어요. 확인 후 제출하세요.':v.locked?'상대가 앞섰어요. 끝까지 풀어도 돼요.':zone?'먼저 5구역 확보 후 전체 정답':'남은 칸 '+(n-me)+'　·　제출 후 채점'
 ;[me,opp].forEach((x,j)=>{$('#n'+j).textContent=x+' / '+n;$('#p'+j).style.width=(100*x/n)+'%'})
}
function finish(quit=false){
 if(mode!=='play')return
 const before=duel.view().board.slice();if(!duel.result()){
  if(quit){if(paused!==null)duel.resume();duel.forfeit()}else duel.submit()
 }
 let r=duel.result();if(!r)return
 mode='done';paused=null
 let s=tower.settleRound({...roundID,result:r})
 if(!s.ok){lobby();return}
 let of=floors[number-1].seq.length,turn=trial?db.practice[number]||1:tower.floor(fid(number)).tries
 db.log=addEntry(db.log,entryOf({id:roundID.id,at:Date.now(),floor:number,turn,round:roundID.round,bestOf:of,mode:zone?'zone':'race',practice:trial,excluded:s.outcome==='void',result:r,rivalSec:plan.end}));if(!trial&&s.outcome!=='void'){storyAfter(s,r);here=0}save()
 let v=duel.view(),bad=[],answer=duel.report().solution
 if(r.completed||v.filled===v.total)before.forEach((x,i)=>{if(x!==answer[i])bad.push({i,x,a:answer[i]})})
 let z=zone&&r.judge.zones?r.judge.zones.map(q=>q.mine?'player':q.rival<=r.endedAt?'rival':null):v.zones||[],mine=z.filter(x=>x==='player').length
 let win=s.done?s.outcome==='win':s.win,cleared=s.done&&win&&!trial,voided=s.outcome==='void'
 let title=voided?'기록 제외':trial?win?'연습 승리':'연습 종료':!s.done?r.win?'한 판 승리':'한 판 패배':win?!s.firstClear?number+'층 '+(s.firstSolo?'단독 돌파':'다시 돌파'):number===100?'100층 돌파':number+'층 돌파':number+'층 재도전'
 let delta=Math.abs(r.sec-plan.end)
 let why=voided?'입력 시간이 너무 짧아 도전 기록에서 제외됐어요.':quit?'기권했습니다.':bad.length?'틀린 칸 '+bad.length+'곳. 제출한 판에서 확인할 수 있어요.':zone?'내 구역 '+mine+'곳 · 상대 '+z.filter(x=>x==='rival').length+'곳':delta===0?'동시 제출은 상대 승리입니다.':(delta<1?Math.round(1000*delta)+'밀리초':tm(delta))+(r.win?' 먼저 제출했어요.':' 늦게 제출했어요.')
 if(r.win&&!win&&s.done&&!voided)why+=' 관문에서 필요한 승수를 채우지 못했어요.'
 latest={bad,board:before,z,times:!quit&&r.judge.zones||null,sec:r.endedAt,end:plan.end}
 let label=trial?'층 지도로':!s.done?'다음 판 준비':cleared&&!s.firstClear?'등반으로 돌아가기':cleared?number===100?'마지막 장 보기':(number+1)+'층으로 올라가기':'새 도전 준비'
 // 장의 마지막 관문은 최종 승리 → 장면 → 전리품 → 다음 층 순서로 보여 준다. 전리품은 이미 가진 것이라 여기서 꺼져도 잃지 않는다
 let later=cleared&&s.firstClear&&number===lib.scenes.chapter.floors[1]&&!!db.story.queue.length
 afterStory=()=>onward(()=>{let b=$('.result .go');if(!b)return;b.insertAdjacentHTML('beforebegin',gain(s));b.outerHTML=go(label,'lobby()')})
 sync();flush()
 view('done',`<div class="hero result ${win?'won':'lost'}"><div class="poster"></div><div>${btn('층 지도','mapView()','badge')}</div><section><img class="react" src="${lumiFace(win?'smile':quit?'calm':bad.length?'worry':'angry')}"><div class="cap">${floors[number-1].name}　·　${zone?'구역전':'추월전'}　${floors[number-1].seq.length>1?'전적 '+s.points.join(' : '):''}${!trial&&s.done&&s.aided?named('　루미와 함께','　도움 사용'):''}</div><div class="title">${title}</div><p>${why}</p>${later?'':gain(s)}${go(later?'계속':label,later?'afterStory()':trial?'mapView()':cleared&&!s.firstClear?'onward(()=>lobby())':cleared&&number===100?'onward(ending)':cleared&&number<=3?'onward(ascend)':s.done&&retry?'onward(()=>lobby(number,false,true))':'onward(()=>lobby())')}<div class="row">${btn('제출 기록','review()')}${btn(cleared&&chapters.some(c=>c[0]===number)?'새 이야기 읽기':'여행 수첩','journal()')}</div></section></div>`)
 garden(".poster",win?"won":"lost")
 if(cleared&&s.firstClear)warm(number+1)
}
function review(){
 let {bad,board,z,times,sec,end}=latest
 modal(`<h3>${number}층 경기 기록</h3><p>렌 ${exact(sec)}　·　상대 ${exact(end)}</p><div class="review">${board.map((v,i)=>`<b class="${bad.some(a=>a.i===i)?'wrong':''}">${v||'·'}</b>`).join('')}</div>${bad.map(o=>`<p>${Math.floor(o.i/9)+1}행 ${o.i%9+1}열　${o.x} → ${o.a}</p>`).join('')}${z.length?'<p>구역 소유</p><div class="zmap">'+zones(z)+'</div>':''}${times?timeline(times,sec):''}${btn('닫기','back()')}`)
}
function mapView(){
 sync();let a=tower.active()
 let rows=[...floors].reverse().map(r=>{
 let f=r.f,play=f<=db.top,cur=f===first(),locked=f>db.top+1
 return (f===100||floors[f].region!==r.region?`<h3>${worlds[r.region]}</h3>`:'')+`<button class="fl ${cur?'cur':''}" ${locked?'disabled':''} onclick="visit(${f})">${locked?`<span class="empty">${r.seq.length>1?"관":"·"}</span>`:emblem(f)} <b>${f}층　${r.name}</b><small>${locked?'잠김':play?(k=>k.lumi&&!k.solo?'루미와 돌파':'돌파 · 연습')(tower.floor(fid(f))):a?'진행 중':r.seq.length>1?'관문':'도전'}</small></button>`
 }).join('')
 modal(`<div class="sticky">${btn('닫기　·　최고 돌파 '+db.top+'층','back()')}</div><div class="trail">${rows}</div>`)
 if($('.cur'))$('.cur').scrollIntoView({block:'center'})
}
function visit(f){
 if(f>db.top+1)return
 if(tower.active()&&tower.active().no!==f){modal('진행 중인 도전을 먼저 마쳐 주세요.'+btn('진행 중인 층으로','closeBox();lobby()'));return}
 closeBox();lobby(f,f<=db.top)
}
// 혼자 한 도전과 도움받은 도전을 따로 센다
function tally(x,aided){let n=k=>aided?x.aided[k]:x[k]-x.aided[k];return `${n('tries')}회 도전 · ${n('wins')}승 ${n('losses')}패${n('voids')?' · 제외 '+n('voids'):''}${!aided&&x.fast&&x.bestOf===1?' · 최단 '+tm(x.fast.sec):''}`}
function records(){
 let a=tower.floors().filter(x=>x.tries),sum=tower.summary()
 modal(`<div class="sticky">${btn('닫기','back()')}</div><h2>최고 돌파 ${sum.highest}층</h2>${btn('최근 대결 복사','copyLog()')}<p>층별 도전 결과 · 관문은 한 세트로 집계합니다.</p>${a.reverse().map(x=>`<p><b>${x.no}층　${floors[x.no-1].name}</b>${x.cleared?'　'+[x.solo&&'단독 돌파',x.lumi&&'루미와 돌파'].filter(Boolean).join(' · '):''}<br>${x.aided.tries?'혼자　':''}${tally(x,false)}${x.aided.tries?'<br>'+named('루미와','도움받아')+'　'+tally(x,true):''}</p>`).join('')||'첫 도전을 기다리고 있어요.'}`)
}
/* 서버로 보내지 않는다. 사용자가 누를 때만 클립보드에 넣고, 막힌 브라우저에서는 보이는 글을 직접 복사하게 한다 */
async function copyLog(){
 let {count,text}=logText(db.log,tower.summary().history)
 if(!count)return modal('<b>최근 대결</b><p>아직 끝낸 대결이 없어요.</p>'+btn('돌아가기','records()'))
 modal('<b>최근 대결 '+count+'판</b><p id="copied" role="status">복사하는 중</p><textarea id="log" readonly rows="9" aria-label="최근 대결 기록"></textarea><p>이 기기에만 있는 기록이에요. 문제와 정답, 개인정보는 들어 있지 않아요.</p>'+btn('다시 복사','copyLog()')+btn('돌아가기','records()'))
 if(!metLumi())text=text.replaceAll('루미 도움','한 칸 도움')
 let box=$('#log'),ok=false;box.value=text
 try{await navigator.clipboard.writeText(text);ok=true}catch{if(box.isConnected){box.focus();box.select();try{ok=document.execCommand('copy')}catch{}}}
 if(box.isConnected)$('#copied').textContent=ok?'복사했어요. 대화창에 붙여 넣으세요.':'자동으로 복사하지 못했어요. 아래 글을 길게 눌러 모두 선택한 뒤 복사하세요.'
}
function backup(){
 let url=URL.createObjectURL(new Blob([repo.exportFile()],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ascent-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function ending(){
 position(100);root.style.setProperty('--cover','url('+art.w12+')')
 view('ending',`<div class="hero"><div class="poster"></div><div>${btn('층 지도','mapView()','badge')}</div><section><div class="cap">${esc(content.ending.cap)}</div><div class="title">${esc(content.ending.title)}</div><p>${esc(content.ending.text)}</p>${chapters.length?go('마지막 기록 읽기','journal('+(chapters.length-2)+')'):go('여행 수첩','journal()')}<div class="row">${btn('등반 기록','records()')}${btn('설정','info()')}</div></section></div>`)
}
function journal(which){
 if(!chapters.length)return sceneList()
 sync();let unlocked=chapters.filter(x=>x[0]<=db.top),ch=unlocked[which]||unlocked.at(-1)
 modal(`<div class="sticky">${btn('닫기','back()')}</div>${tabs('이야기')}<h3>여행 수첩　${unlocked.length} / ${chapters.length}</h3><select id="chap" onchange="journal(+this.value)">${unlocked.map((c,i)=>`<option value="${i}" ${c===ch?'selected':''}>${c[1]}</option>`).join('')}</select><div class="story">${ch[2].split('\n').filter(Boolean).map(t=>'<p>'+t+'</p>').join('')}</div>${ch!==unlocked.at(-1)?btn('다음 장','journal('+(unlocked.indexOf(ch)+1)+')'):''}${btn('돌아가기','back()')}`)
}
setInterval(tick,160);setInterval(checkpoint,5000)
window.addEventListener('pagehide',checkpoint)
document.onvisibilitychange=()=>{if(document.hidden&&mode==='play'&&!dlg.open)info()}
document.onkeydown=e=>{if(mode!=='play'||dlg.open||e.altKey||e.metaKey||(e.ctrlKey&&e.code!=='KeyZ'))return
let k=({KeyM:'m',KeyZ:'z'})[e.code]||e.key;if(/^[0-9]$/.test(k))put(+k);else if(k==='Backspace'||k==='Delete')put(0);else if(k==='Escape')info();else if(k==='m')memo();else if(k==='z')undo();else if(k.startsWith('Arrow')){let n=sel+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[k]);if(n>=0&&n<81&&(Math.abs(n-sel)===9||Math.floor(n/9)===Math.floor(sel/9))){sel=n;draw()}}else return;e.preventDefault()}


let drillTimer=null,practiceGrid,goal,good=0,miss=0,until=0,drillN=0
function importPrompt(){
 if(tower.active())return modal('진행 중인 도전을 마친 뒤 합칠 수 있어요.'+btn('닫기','back()'))
 modal('<b>완료 기록 합치기</b><p>현재 기기의 진행과 다른 기기에서 내보낸 마탑 완료 기록을 합칩니다. 진행 중인 판은 파일에 포함되지 않습니다.</p><input type="file" accept=".json" id="importer">'+btn('선택한 파일 합치기','mergeFile()')+btn('취소','back()'))
}
async function mergeFile(){
 let file=$('#importer').files[0];if(!file)return
 let t=await file.text()
 if(!$('#importer')||tower.active())return
 let res=repo.importFile(t,'merge')
 modal((res.ok?'완료 기록을 합쳤습니다.':'파일을 적용할 수 없습니다.')+btn('확인','back();lobby()'))
}
function catRoom(){
 let {q}=state(number,trial)
 let tip=q.mode==='zone'?'한 구역이 막히면 그 구역과 줄을 공유하는 다른 칸부터 확인해 봐.':q.tempo[0]>q.tempo[2]?'후반이 더 빠른 상대야. 마지막에 몰아서 쓰지 마.':q.tempo[0]<q.tempo[2]?'처음엔 빠른데 뒤로 갈수록 느려져.':q.tempo[1]<q.tempo[0]?'중간에 속도가 붙는 상대야.':'일정한 속도로 푸는 상대야.'
 modal(`<div class="catline"><img src="${lumiFace('default')}"><div><b>${named('루미','연습실')} · ${number}층</b><br>${named(tip,'후반이 더 빠른 상대예요. 마지막에 몰아서 쓰지 마세요.')}</div></div><p>훈련 최고 기록　${db.drill||0}개<br>${named('마법','도움')} 사용권　${tower.lumi().left}장</p>${btn('기법 배우기','learn()')}${btn(named('60초 훈련 시작','60초 연습 시작'),'drill()')}${btn('돌아가기','back()')}`)
}
function learn(){
 let texts=[
 ['박스에서 한 자리 찾기','3×3 박스에 7이 없다고 해 보자. 이미 7이 있는 가로줄과 세로줄을 지워. 빈자리가 하나 남으면 그곳이 7이야.'],
 ['한 칸의 유일한 후보','한 칸을 골라 가로, 세로, 박스의 숫자를 모아 봐. 1부터 9 중 4만 없다면 그 칸에는 4만 들어가. 60초 훈련은 이 방법을 써.'],
 ['포인팅','박스 안에서 5가 들어갈 후보가 한 가로줄에만 있으면 그 줄의 5는 박스 안에 있어. 줄을 따라 박스 밖의 5 후보를 지워. 세로도 같아.'],
 ['네이키드 페어','한 줄의 두 칸이 각각 2와 8만 후보라면 그 둘이 2와 8을 나눠 가져. 나머지 칸에서 2와 8을 지워. 박스에서도 가능해.'],
 ['엑스윙','두 가로줄에서 6 후보가 각각 두 곳이고 그 두 세로줄이 일치하면 직사각형이 돼. 그 세로줄의 다른 행에서 6을 지울 수 있어.']]
 modal('<h3>'+named('루미의 수첩','기법 배우기')+'</h3>'+texts.map(a=>'<details><summary>'+a[0]+'</summary><p>'+a[1]+'</p></details>').join('')+btn('유일한 후보 훈련','drill()')+btn('뒤로','catRoom()'))
}
function drill(){
 good=miss=0;until=clock()+60000;drillN=0
 modal('<div class="row"><b>빈칸에 들어갈 숫자</b><b id="left">60초</b></div><p id="feedback">노란 칸을 풀어 보세요.</p><div class="review drill"></div><div class="answers">'+Array.from({length:9},(_,j)=>btn(j+1,'answer('+(j+1)+')')).join('')+'</div>'+btn('훈련 종료','drillEnd()'))
 nextQuestion();drillTimer=setInterval(()=>{if(clock()>=until)return drillEnd();if($('#left'))$('#left').textContent=Math.ceil((until-clock())/1000)+'초'},150)
}
function nextQuestion(){
 if(!practiceGrid||!practiceGrid.includes(0)){
 // Separate, fixed training board, never the active duel.
 let base='530070000600195000098000060800060003400803001700020006060000280000419005000080079'
 let shift=(new Date().getDate()+drillN++)%9
 practiceGrid=Array.from(base,d=>+d?((+d-1+shift)%9)+1:0)
 }
 goal=null
 for(let i=0;i<81;i++)if(!practiceGrid[i]){
  let opts=new Set([1,2,3,4,5,6,7,8,9]);practiceGrid.forEach((v,j)=>{if(j%9===i%9||Math.floor(j/9)===Math.floor(i/9)||box(i)===box(j))opts.delete(v)})
  if(opts.size===1){goal={i,d:[...opts][0]};break}
 }
 if(!goal){practiceGrid=null;return nextQuestion()}
 $('.drill').innerHTML=practiceGrid.map((v,i)=>`<b class="${i===goal.i?'hl':box(i)===box(goal.i)?'unit':''}">${v||(i===goal.i?'?':'·')}</b>`).join('')
}
function answer(d){
 if(clock()>=until)return drillEnd()
 let hit=d===goal.d;if(hit){practiceGrid[goal.i]=d;good++;nextQuestion();sound.play('drill')}else miss++
 $('#feedback').textContent='정답 '+good+'　오답 '+miss+(hit?'':'　다시 확인해 봐.')
}
function drillEnd(){db.drill=Math.max(db.drill||0,good);save();modal(`<h3>정답 ${good}개 · 오답 ${miss}개</h3>${btn('한 번 더','drill()')}${btn('돌아가기','back()')}`)}
dress();lobby()
if(saved.code&&saved.code!=='blocked'&&!repo.readOnly)modal(saved.recovered?'<b>기록을 되살렸습니다.</b><p>저장본이 손상돼 가장 최근 백업으로 되돌렸어요.</p>'+btn('확인','back()'):'<b>기록을 읽지 못했습니다.</b><p>저장본이 손상돼 처음부터 시작합니다. 손상된 원본은 지우지 않았어요.</p>'+btn('확인','back()'))
else if(saved.code)warning()

function timeline(times,sec){
 let seq=times.map((v,i)=>({i,t:v.mine?v.player:v.rival,m:v.mine})).filter(a=>a.t!==null&&a.t<=sec).sort((a,b)=>a.t-b.t)
 let l=0,r=0
 return '<h3>구역을 가져간 순서</h3><p>왼쪽 위부터 오른쪽으로 1~9번</p>'+seq.map(a=>{
 if(a.m)l++;else r++
 return '<div class="row"><span>'+tm(a.t)+'　'+(a.i+1)+'번 · '+(a.m?'렌':'상대')+'</span><b>'+l+' : '+r+'</b></div>'
 }).join('')
}
