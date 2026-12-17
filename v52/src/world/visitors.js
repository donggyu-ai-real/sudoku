/* v52-c 오늘의 방문객 (순수 함수 + 손님 표).
   대기 규칙 (docs/V52-CONTENT.md 4절)
   - 마지막 도착과 다른 날짜에 켜면 손님 한 명이 온다. 하루에 한 명. 켜지 않은 날은 순서가 진행되지 않는다.
   - 기다리는 손님은 최대 셋. 가득 차면 도착도 순서도 멈춘다(그날 자리가 나면 그날 도착할 수 있다).
   - 기다리는 손님은 사라지지 않는다. 진 손님은 같은 퍼즐로 다시 겨룬다.
   - '나중에'를 고르면 대기에서 빠지고 손님 순서의 바로 다음으로 간다(다음 도착 때 새 퍼즐로).
   - 첫 승리 보상은 한 번. 퍼즐은 도착할 때 정해 대기 항목에 저장한다(자정을 넘겨도 같은 판).
   날짜 번호 = floor(Date.UTC(연,월,일)/86400000), 기준일 2027-01-01. 나머지는 ((x%n)+n)%n. */
var VISIT=(function(){
  "use strict";
  const V={
    v_tea:{n:"찻잎 파는 노파",mode:"race",kind:"추월전",foe:{pace:1.0,tempo:[1.1,1,.9],sel:"plain",seed:101},cond:[],
      look:{hat:"none",robe:"plain",build:"old",weapon:"none",beh:"still"},
      arrive:"문간에 찻잎 냄새가 먼저 들어온다. 등에 바구니를 진 노파가 빈자리를 찾는다.",
      win:"그보다 먼저, 틀린 칸 없이 끝낸다",about:"서두르지 않는 손님이다. 이 판의 보통 풀이 시간 그대로 끝낸다.",
      line1:"찻물 식기 전에 한 판 하겠나.",lineWin:"허, 손이 빠르구먼. 차는 내가 사지.",lineLose:"늙은이 손도 아직 쓸 만하지?",
      story:"노파는 삼십 년째 이 나루를 오가며 찻잎을 판다. 젊을 적엔 뱃사공의 아내였다고 했다. 남편이 돌아오지 않은 날부터 판을 풀기 시작했다고, 찻잔을 내려놓으며 덧붙였다."},
    v_monk:{n:"탁발승",mode:"clean",kind:"정확성 비무",foe:{pace:1.2,tempo:[1,1,1],sel:"digit",seed:103},cond:[{k:"noMemo"}],
      look:{hat:"none",robe:"plain",weapon:"none",beh:"still"},
      arrive:"바리때를 든 스님이 처마 밑에 선다. 시주 대신 판 한 장을 청한다.",
      win:"메모 없이, 제한 안에, 제출 오답 없이",about:"스님도 아무것도 적지 않는다. 제한 시간은 넉넉하다(보통 풀이의 1.2배).",
      line1:"적지 말고, 마음에 두시오.",lineWin:"비운 자리가 넓었구려.",lineLose:"적고 싶은 마음부터 내려놓으시오.",
      story:"스님은 경전을 외지 않는다고 했다. 적힌 것을 믿으면 눈앞의 것을 놓친다는 것이다. 그래서 판도 적지 않고 푼다. 떠나며 바리때에 남은 쌀을 객잔 부엌에 두고 갔다."},
    v_courier:{n:"파발꾼",mode:"race",kind:"추월전",foe:{pace:.82,tempo:[1,1,1],sel:"sweep",seed:107},cond:[{k:"startRows",rows:[6,7,8],n:5}],
      look:{hat:"bamboo",robe:"short",weapon:"plain",beh:"step"},
      arrive:"말발굽 소리가 문 앞에서 멎는다. 붉은 깃발을 꽂은 파발꾼이 숨을 고르며 들어온다.",
      win:"처음 다섯 수는 아래 세 줄에. 그보다 먼저 끝낸다",about:"그도 아래 세 줄에서 시작한다. 이 조건으로 찍기 없이 풀리는 판만 가져온다.",
      line1:"길은 발밑부터 닦는 법이오. 아래 세 줄부터.",lineWin:"다음 역참까지 이 얘기를 하겠소.",lineLose:"파발은 늦으면 안 되오. 판도 마찬가지요.",
      story:"그는 하루에 역참 다섯을 지난다. 말이 지치면 걷고, 걸음이 지치면 판을 편다고 했다. 아래에서 위로 푸는 버릇은 산길을 오르며 생긴 것이라 한다."},
    v_twins:{n:"쌍둥이 자객",mode:"zone",kind:"구역전",foe:{pace:.90,tempo:[.9,1,1.1],sel:"target",seed:109},cond:[{k:"keepBoxes",boxes:"his",need:2}],
      look:{hat:"heuk",robe:"plain",weapon:"plain",beh:"sway"},
      arrive:"검은 옷 둘이 동시에 문지방을 넘는다. 누가 형이고 누가 아우인지 알 수 없다.",
      win:"그들이 지키는 구역 셋 중 둘을 포함해 다섯 구역",about:"둘이 지킬 구역 셋을 먼저 알려 준다. 그 구역부터 노린다. 판 도중 네 수를 보고 바꾸지 않는다.",
      line1:"우리가 지키는 곳은 셋. 둘을 가져가 보게.",lineWin:"…둘을 내줬군. 형님 탓이오.",lineLose:"셋 중 하나로는 모자라지.",
      story:"둘은 한날한시에 태어나 한 스승 밑에서 칼을 배웠다. 맡은 구역을 나눠 지키는 것이 그들의 법이다. 이번에 진 것이 누구 탓인지는 끝내 정하지 못하고 떠났다."},
    v_scholar:{n:"낙방 서생",mode:"clean",kind:"정확성 비무",foe:{pace:1.15,tempo:[1,1,1],sel:"focus",order:[0,1,2,3,4,5,6,7,8],seed:113},cond:[{k:"fixMax",n:2}],
      look:{hat:"crown",robe:"long",weapon:"none",beh:"still"},
      arrive:"두루마리를 옆구리에 낀 서생이 들어와 붓부터 꺼낸다. 과거에 또 떨어졌다고, 묻지도 않은 말을 한다.",
      win:"고치기 두 번까지. 제한 안에, 제출 오답 없이",about:"지우기·덮어쓰기·되돌리기 모두 고치기로 센다. 두 번을 쓰면 더는 고칠 수 없다.",
      line1:"고쳐 쓴 답안은 두 번까지. 시관이 그리 정했소.",lineWin:"이리 단정한 답안이면 붙었을 텐데.",lineLose:"먹이 번진 답안은 아무도 읽지 않소.",
      story:"서생은 과거에 일곱 번 떨어졌다. 답은 맞았는데 고친 자국이 많아서라고 믿는다. 다음 과거에는 붓을 한 번만 대겠다며, 객잔 탁자에 연습 답안을 접어 두고 갔다."},
    v_drunk:{n:"술 취한 검객",mode:"race",kind:"추월전",foe:{pace:.84,tempo:[1.4,.7,1.1],sel:"plain",seed:127},cond:[],
      look:{hat:"topknot",robe:"layer",weapon:"long",beh:"sway"},
      arrive:"호리병을 든 검객이 문틀에 어깨를 부딪치며 들어온다. 비틀거리는데 칼집은 한 번도 흔들리지 않는다.",
      win:"그보다 먼저, 틀린 칸 없이 끝낸다",about:"걸음이 크게 흔들린다. 처음엔 느리고 가운데서 몰아친다. 앞서거니 뒤서거니 하는 판이 된다.",
      line1:"한 잔 하고 한 판. 내가 비틀대면 그때 따라잡게.",lineWin:"취한 놈을 이겨서 좋겠구먼. 아니, 좋은 판이었네.",lineLose:"술이 깨면 더 빠르다네. 다음엔 깨고 오지.",
      story:"그는 한때 큰 문파의 수석이었다고 한다. 왜 그만두었는지는 술이 들어갈 때마다 다르게 말했다. 판 위에서만은 한 번도 수를 무르지 않았다."},
    v_nun:{n:"떠돌이 비구니",mode:"zone",kind:"구역전",foe:{pace:.88,tempo:[1,1,1],sel:"focus",order:[4,1,3,5,7,0,2,6,8],seed:131},cond:[],hide:1,
      look:{hat:"none",robe:"plain",weapon:"none",beh:"still"},
      arrive:"회색 장삼의 비구니가 지팡이를 문 옆에 세운다. 말없이 판 가운데를 손가락으로 짚는다.",
      win:"구역 정보 없이, 다섯 구역을 먼저 채우고 판을 맞힌다",about:"그녀가 어느 구역을 언제 끝낼지 보이지 않는다. 가운데부터 채운다는 것만 알려 준다.",
      line1:"어디를 먼저 채우는지는 보여 드리지 않겠습니다.",lineWin:"가운데를 비워 둔 것이 제 잘못이었군요.",lineLose:"보이지 않는 것을 세는 연습을 하셔야겠습니다.",
      story:"그녀는 산문을 떠나 삼 년째 걷고 있다. 길에서 만난 사람마다 한 판씩 두고, 이긴 사람이 있으면 지팡이에 금을 하나 긋는다고 했다. 떠나기 전 지팡이에 새 금이 하나 늘었다."},
    v_smith:{n:"대장장이",mode:"clean",kind:"정확성 비무",foe:{pace:1.15,tempo:[1,1,1],sel:"digit",seed:137},cond:[{k:"digitSeal",d:9,n:20}],
      look:{hat:"none",robe:"short",weapon:"plain",build:"big",beh:"heavy"},
      arrive:"그을린 팔뚝의 대장장이가 들어오자 쇠 냄새가 번진다. 앉자마자 망치를 탁자에 내려놓는다.",
      win:"숫자 9는 다른 칸 스물을 채운 뒤에. 제한 안에, 제출 오답 없이",about:"그도 9를 마지막에 쓴다. 9 없이도 논리로 스무 칸을 채울 수 있는 판만 가져온다.",
      line1:"아홉은 마지막 담금질이오. 다른 것을 다 두드린 뒤에.",lineWin:"쇠를 아는 손이군.",lineLose:"서두르면 쇠가 갈라지오.",
      story:"그는 나루 건너 마을에서 칼과 호미를 함께 만든다. 아홉 번 두드린 쇠만 판다는 것이 고집이다. 이겼다는 말을 듣고는 대장간 문에 걸던 작은 쇠패를 하나 주고 갔다."}
  };
  const ROSTER=["v_tea","v_monk","v_courier","v_twins","v_scholar","v_drunk","v_nun","v_smith"];
  const WAIT_MAX=3, BASE=Date.UTC(2027,0,1)/864e5, FIRST_NG=3, OUTFITS={4:"outfit_regular",8:"outfit_host"};
  const mod=(a,n)=>((a%n)+n)%n;
  // 기기의 지역 날짜 → 날짜 번호 (시각은 버린다)
  const dayNum=d=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
  const dayIdx=n=>n-BASE; // 2027-01-01 = 0, 그 전은 음수
  function fresh(){ return {q:0,day:null,wait:[],book:{},used:{},next:[]}; }
  function st(S){ S.visit=Object.assign(fresh(),S.visit||{}); return S.visit; }
  const entry=(Vs,id)=>Vs.book[id]||(Vs.book[id]={met:0,tries:0,wins:0,best:null,bestSec:null,perfect:0,first:null,last:null,puz:null,sol:null});
  // 다음 손님: '나중에' 미룬 손님 → 첫 바퀴는 정해진 순서 → 그 뒤엔 못 이긴 손님, 오래 못 본 손님
  function nextId(Vs){
    const waiting=new Set(Vs.wait.map(w=>w.id));
    while (Vs.next.length){ const id=Vs.next[0]; if (!waiting.has(id)) return {id,from:"next"}; Vs.next.shift(); }
    if (Vs.q<ROSTER.length) return {id:ROSTER[Vs.q],from:"q"};
    const c=ROSTER.filter(id=>!waiting.has(id)); if (!c.length) return null;
    c.sort((a,b)=>{ const A=Vs.book[a]||{}, B=Vs.book[b]||{};
      return ((A.wins?1:0)-(B.wins?1:0))||((A.last||0)-(B.last||0))||(ROSTER.indexOf(a)-ROSTER.indexOf(b)); });
    return {id:c[0],from:"cycle"};
  }
  /* 퍼즐 고르기: 그 손님에게 맞는 판 중에서, 그 손님이 아직 받지 않은 판 */
  function assign(Vs,id,day,bank){
    const ok=bank.ok[id]||[]; if (!ok.length) return null;
    const used=new Set(Vs.used[id]||[]), k0=mod(dayIdx(day)*7+ROSTER.indexOf(id)*37+(Vs.used[id]||[]).length*13,ok.length);
    for (let j=0;j<ok.length;j++){ const pi=ok[mod(k0+j,ok.length)]; if (used.has(pi)&&used.size<ok.length) continue;
      const s=bank.p[pi], puz=[...s.slice(0,81)].map(Number);
      if (!COND.feasible(puz,resolveCond(id,puz)).ok) continue; // 한 번 더 검증
      return {pi,puz:s.slice(0,81),sol:s.slice(81,162)}; }
    return null;
  }
  function resolveCond(id,puz){ return V[id].cond.filter(c=>c.k!=="keepBoxes"); }
  /* 켤 때 부른다: 도착이 있으면 ev 에 {k:"arrive",id} */
  function arrive(S0,day,bank){
    const S=JSON.parse(JSON.stringify(S0)), Vs=st(S), ev=[];
    if (Vs.day===day) return {S,ev};
    if (Vs.wait.length>=WAIT_MAX) return {S,ev};       // 가득: 도착도 순서도 멈춤 (날짜도 남기지 않는다)
    const n=nextId(Vs); if (!n) return {S,ev};
    const a=assign(Vs,n.id,day,bank); if (!a) return {S,ev};
    if (n.from==="next") Vs.next.shift(); else if (n.from==="q") Vs.q++;
    (Vs.used[n.id]=Vs.used[n.id]||[]).push(a.pi);
    Vs.wait.push({id:n.id,day,pi:a.pi,puz:a.puz,sol:a.sol,seen:0});
    Vs.day=day; entry(Vs,n.id).last=day; ev.push({k:"arrive",id:n.id});
    return {S,ev};
  }
  function meet(S0,id){ const S=JSON.parse(JSON.stringify(S0)), Vs=st(S); entry(Vs,id).met=1; const w=Vs.wait.find(x=>x.id===id); if (w) w.seen=1; return S; }
  // 나중에: 대기에서 빼고 손님 순서의 바로 다음으로
  function later(S0,id){ const S=JSON.parse(JSON.stringify(S0)), Vs=st(S); const k=Vs.wait.findIndex(x=>x.id===id); if (k<0) return S;
    Vs.wait.splice(k,1); Vs.next=[id].concat(Vs.next.filter(x=>x!==id)); return S; }
  /* 판 결과 (GROW.game 안에서 부른다). g.rematch: 방문록에서 다시 겨룬 판 → 기록만 */
  function result(S,g,ev){
    const Vs=st(S), id=g.vid, b=entry(Vs,id), win=!!(g.v&&g.v.win), perfect=win&&!!g.v.perfect; // 완승 = 판정의 perfect (v52.1 모든 방식 같은 정의)
    b.met=1; b.tries++;
    if (win){ b.wins++; if (b.best==null||g.sc.total>b.best) b.best=g.sc.total; if (b.bestSec==null||g.sec<b.bestSec) b.bestSec=Math.round(g.sec);
      if (perfect && !b.perfect){ b.perfect=1; ev.push({k:"visitPerfect",id}); }
      if (!perfect && !b.perfect) b.pmiss={slips:g.slips|0,when:g.when||0}; // 방문록에서 '무엇이 모자랐나' 보여 주기
      if (perfect) delete b.pmiss;
      if (!g.rematch){ const w=Vs.wait.find(x=>x.id===id); if (w){ b.puz=w.puz; b.sol=w.sol; } Vs.wait=Vs.wait.filter(x=>x.id!==id); }
      if (b.first==null){ b.first=g.when||1; ev.push({k:"visitFirst",id});
        const n=ROSTER.filter(x=>Vs.book[x]&&Vs.book[x].first!=null).length;
        if (OUTFITS[n]){ S.outfits=S.outfits||[]; if (S.outfits.indexOf(OUTFITS[n])<0){ S.outfits.push(OUTFITS[n]); ev.push({k:"outfit",id:OUTFITS[n],why:"방문록 "+n+"칸"}); } }
        return FIRST_NG; } }
    return 0;
  }
  const firstWins=S=>ROSTER.filter(id=>S.visit&&S.visit.book[id]&&S.visit.book[id].first!=null).length;
  return {V,ROSTER,WAIT_MAX,BASE,FIRST_NG,OUTFITS,mod,dayNum,dayIdx,fresh,st,nextId,assign,arrive,meet,later,result,firstWins,entry};
})();
WORLD.VISITORS=VISIT.V;
if (typeof module!=="undefined") module.exports=VISIT;
