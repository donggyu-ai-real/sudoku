/* 대결 중 입력. 기본은 "칸을 고르고 숫자"이고, 숫자 먼저·큰 숫자판·메모 정리·제출 확인·어두운 판은 설정에서 켠다.
   손가락을 떼기를 기다리지 않고 닿는 순간 받는다. click 만 쓰면 살짝 미끄러지거나 두 엄지로 겹쳐 누른 입력이 사라진다. 키보드·보조 기술은 click 으로 온다. */
const INPUTS={
 digit:['숫자 먼저 누르기','숫자를 고른 뒤 빈칸을 눌러 이어서 넣어요. 같은 숫자를 다시 누르면 풀려요.'],
 big:['큰 숫자판','숫자를 두 줄로 크게 보여 줘요.'],
 clean:['메모 자동 정리','숫자를 놓으면 같은 줄과 구역에서 그 메모를 지워요. 다음 판부터 적용돼요.'],
 confirm:['제출 두 번 누르기','제출을 한 번 더 눌러야 채점해요.'],
 dark:['어두운 판','판과 숫자판을 어둡게 해요.']
}
function cleanInput(x){return Object.fromEntries(Object.keys(INPUTS).map(k=>[k,!!(x&&x[k]===true)]))}
let pen=0,touchedAt=-1e9,armedAt=-1e9
const heard={el:null,at:-1e9},pressed=new Set()
function dress(){
 const {big,dark}=db.input,keys=$('.keys'),wipe=$('.keys .wipe');root.classList.toggle('big',big);root.classList.toggle('dark',dark)
 if(keys&&big&&!wipe)keys.insertAdjacentHTML('beforeend','<button class="wipe" data-k="0">지우기</button>');else if(!big&&wipe)wipe.remove()
}
function inputSheet(){
 modal(`<b>입력과 화면</b>${Object.entries(INPUTS).map(([k,[a,b]])=>`<button class="opt" role="switch" aria-checked="${db.input[k]}" onclick="flip('${k}')"><span><b>${a}</b><small>${b}</small></span><i>${db.input[k]?'켬':'끔'}</i></button>`).join('')}${btn('돌아가기','closeBox();info()')}`)
}
function flip(k){db.input[k]=!db.input[k];if(k==='digit')pen=0;save();dress();if(mode==='play')draw();inputSheet()}

function cellTap(i){
 sel=i
 if(db.input.digit){
  if(pen&&!g[i])return put(pen)
  if(p[i])pen=g[i]          // 주어진 숫자를 누르면 그 숫자를 집는다. 내가 넣은 칸은 고르기만 해서 덮어쓰지 않는다
 }
 draw()
}
function act(b){
 touchedAt=clock();disarm()
 if(b.dataset.cell)return cellTap(+b.dataset.cell)
 const k=b.dataset.k
 if(k==='undo')undo();else if(k==='memo')memo();else if(+k&&db.input.digit){pen=pen===+k?0:+k;draw()}else put(+k)
}
/** 누른 자리의 단추. 숫자판은 단추 사이 틈을 눌러도 가장 가까운 숫자로 친다 */
function aim(e){
 const b=e.target.closest('[data-cell],[data-k]');if(b)return b
 const pad=e.target.closest('.keys');if(!pad||!e.clientX)return null
 let best=null,near=1e9
 for(const k of pad.children){const r=k.getBoundingClientRect();if(!r.width)continue;const d=Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-e.clientY,0,e.clientY-r.bottom));if(d<near){near=d;best=k}}
 return best
}
function listen(box){
 pressed.clear();pen=0
 box.addEventListener('pointerdown',e=>{
  if(e.isPrimary)pressed.clear()
  if(e.button>0||paused!==null||clock()-shownAt<350)return
  if(document.scrollingElement.scrollHeight>innerHeight+1)return   // 화면을 밀어야 하는 작은 창에서는 뗄 때(click) 받는다
  const b=aim(e);if(!b)return
  pressed.add(b);const now=performance.now()
  if(heard.el===b&&now-heard.at<60)return                          // 화면이 튀어 두 번 들어온 접촉
  heard.el=b;heard.at=now;act(b)
 })
 box.addEventListener('click',e=>{const b=aim(e);if(!b)return;if(e.detail&&pressed.delete(b))return;act(b)})
}
/* 제출은 틀리면 바로 지는 단추인데 숫자판 바로 위에 있다. 방금(0.3초) 칸이나 숫자를 누른 손가락은 채점하지 않고 한 번 더 묻는다 */
function disarm(){if(armedAt>0){armedAt=-1e9;const b=$('#submit');if(b)b.textContent='제출'}}
function submit(){
 const t=clock();if(t-armedAt<150)return
 if(t-touchedAt<300||(db.input.confirm&&t-armedAt>2500)){armedAt=t;$('#submit').textContent='한 번 더';setTimeout(()=>{if(clock()-armedAt>2500)disarm()},2600);return}
 armedAt=-1e9;finish()
}
