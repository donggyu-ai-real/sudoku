/* v41(숫자 노트) 풀이 기록 저장소. 형식은 v41 그대로 두고 v54가 이어 쓴다.
   - sdk2-rec(난이도별 통계·풀이 기록·레이팅·60초 드릴), sdk2-reps(최근 30판 코치 기록), sdk2-lastReport,
     sdk2-learned(익힌 기법), sdk2-opts(설정)를 읽고 쓴다.
   - v41 무협 진행(sdk2-mr), 잉크 친구(sdk2-pet) 등 이식하지 않는 데이터는 읽지도 지우지도 않는다.
   - v41 첫 실행 정리(sdk2-fresh31 이 없으면 sdk2-* 삭제)가 v41로 되돌렸을 때 기록을 지우지 않도록 표시를 남긴다.
   - set 은 계정 동기화(SYNC)에 바뀐 키를 알린다. */
var LEG=(function(){
  "use strict";
  const PX="sdk2-";
  const rd=k=>{ try{ const v=localStorage.getItem(PX+k); return v?JSON.parse(v):null; }catch(e){ return null; } };
  let onChange=null;
  function set(k,v){ try{ localStorage.setItem(PX+k,JSON.stringify(v)); }catch(e){ return false; } try{ onChange&&onChange(k); }catch(e){} return true; }
  function get(k,d){ const v=rd(k); return v==null?d:v; }
  try{ if (!localStorage.getItem("sdk2-fresh31")) localStorage.setItem("sdk2-fresh31","1"); }catch(e){}

  const LVN={1:"쉬움",2:"보통",3:"어려움",4:"고급",5:"전문가"};
  const TECHSUB={1:"크로스해칭",2:"하나만 남은 칸 입문",3:"하나만 남은 칸",4:"포인팅 · 페어",5:"X-Wing"};
  const NEED={1:"숫자 38개. 크로스해칭과 행·열 찾기만으로 끝까지 풀린다.",2:"숫자 34개. 하나만 남은 칸이 한두 번 필요하다.",3:"숫자 30개. 하나만 남은 칸과 행·열 찾기를 자주 섞어 써야 한다.",4:"숫자 26개. 포인팅이나 네이키드 페어가 필요하다. 막히면 후보를 적는다.",5:"X-Wing 이 꼭 필요한 판이다."};
  const PAR={1:360,2:480,3:600,4:900,5:1320};
  const MULT={1:10,2:12,3:15,4:22,5:30};
  // 설정: v41 기본값 + v54에서 더한 것(시간 숨김·움직임 줄이기). 이식하지 않는 v41 항목(skin 등)도 지우지 않고 그대로 둔다
  const ODEF={pos:false,err:true,peer:true,coach:true,dfirst:false,autoone:true,one:true,office:false,sound:true,casual:false,hideTime:false,fxlite:false};
  let opts=Object.assign({},ODEF,get("opts",{}));
  function setOpt(k,v){ opts[k]=v; set("opts",opts); }

  let rec=get("rec",{})||{};
  // 읽을 수 없는 기록(sdk2-rec)은 지우거나 덮지 않고 옆에 한 번 떠 둔다
  try{ const raw=localStorage.getItem("sdk2-rec"); if (raw&&rd("rec")==null&&!localStorage.getItem("sdk54-rec-raw")) localStorage.setItem("sdk54-rec-raw",raw); }catch(e){}
  (function migrate(){   // v41 과 같은 4→5단계 옮기기 (아주 예전 기록만 해당). 기록이 없으면 저장하지 않는다(처음 열 때 아무것도 쓰지 않게)
    if (rec.lv5) return;
    const sh=l=>l>=2?l+1:l;
    if (Object.keys(rec).length){ for (const k of [4,3,2]) if (rec[k]){ rec[k+1]=rec[k]; delete rec[k]; } (rec.hist||[]).forEach(h=>h.l=sh(h.l)); rec.lv5=1; set("rec",rec); }
    else rec.lv5=1;
  })();
  const reload=()=>{ rec=get("rec",{})||{}; opts=Object.assign({},ODEF,get("opts",{})); };

  /* ---- 레이팅 (v41 그대로) ---- */
  const TIERS=[[0,"입문"],[800,"초급"],[950,"중급"],[1150,"상급"],[1350,"고수"],[1550,"마스터"]];
  const LBASE={1:800,2:1000,3:1200,4:1450,5:1700};
  const perfOf=(l,s)=>Math.round(LBASE[l]+(s-70)*6);
  function tierOf(r){ let k=0; TIERS.forEach((t,j)=>{ if (r>=t[0]) k=j; }); return {i:k,name:TIERS[k][1],min:TIERS[k][0],next:TIERS[k+1]||null}; }
  function rateStep(R,p){ const n=R.hist.length; if (!n) return p; const w=n<3?.5:n<10?.3:.18; return Math.round(R.r+w*(p-R.r)); }
  function histTs(h){ return h&&h.ts||null; }
  function rating(){
    if (rec.rating) return rec.rating;
    const R={r:0,peak:0,hist:[]};
    (rec.hist||[]).slice().reverse().forEach(h=>{ const p=perfOf(h.l,h.s); R.r=rateStep(R,p); R.peak=Math.max(R.peak,R.r); R.hist.push({r:R.r,p,l:h.l,d:h.d,t:histTs(h)||undefined}); });
    rec.rating=R; return R;
  }
  /* 레이팅 초기 측정: 공식 판 10판까지는 한 판마다 크게 움직인다(rateStep 가중치). 그동안은 '측정 중'으로 보여 준다 */
  const PROV=10;
  function ratingState(){ const n=rating().hist.length; return {n,need:PROV,prov:n<PROV}; }
  function addRating(l,score){
    const R=rating(), before=R.hist.length?R.r:null, p=perfOf(l,score);
    R.r=rateStep(R,p); R.peak=Math.max(R.peak,R.r);
    const now=new Date(); R.hist.push({r:R.r,p,l,t:now.getTime(),d:(now.getMonth()+1)+"/"+now.getDate()});
    if (R.hist.length>1000) R.hist=R.hist.slice(-1000);
    return {before,after:R.r,p,n:R.hist.length,prov:R.hist.length<PROV};
  }
  const today=()=>{ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
  /* 판 하나를 기록에 남긴다 (v41 checkEnd 의 기록 부분).
     o={level,sec,mis,rev,hints,used,sc,puz,sol,log,src,foe,who}  src: free(자유 스도쿠 실전) · duel(공식 비무) */
  function record(o){
    const sc=o.sc, r=Object.assign({n:0,clean:0,best:0,sum:0,top:0,pts:0},rec[o.level]||{});
    const clean=!o.hints && !(o.rev||0);
    const isBestTime=!o.hints && sc.ind===30 && (!r.best || o.sec<r.best);
    const isTop=sc.total>r.top, pts=sc.total*MULT[o.level];
    r.n++; r.sum+=o.sec; r.pts+=pts; if (clean) r.clean++; if (isBestTime) r.best=o.sec; if (isTop) r.top=sc.total;
    rec[o.level]=r;
    rating();   // 레이팅 기록을 이번 판을 넣기 전의 풀이 기록으로 먼저 맞춘다 (첫 판이 두 번 세지지 않게)
    const now=new Date(), hist=rec.hist||[];
    hist.unshift({d:(now.getMonth()+1)+"/"+now.getDate()+" "+String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0"),
      l:o.level,t:o.sec,m:o.mis||0,h:o.hints||0,s:sc.total,g:sc.grade,p:pts,ts:now.getTime(),tm:sc.time,ac:sc.acc,in:sc.ind,k:o.src||"free",foe:o.who||undefined});
    rec.hist=hist.slice(0,400);
    const rt=addRating(o.level,sc.total);
    const rid=now.getTime();
    const R={rid,level:o.level,sec:o.sec,mis:o.mis||0,rev:o.rev||0,hints:o.hints||0,puz:o.puz,sol:o.sol,log:o.log,used:o.used||{},score:sc.total,grade:sc.grade,tm:sc.time,ac:sc.acc,ind:sc.ind,foe:o.who||"",src:o.src||"free"};
    hist[0].rid=rid;
    set("lastReport",R);
    const reps=get("reps",[]); reps.unshift(R); set("reps",reps.slice(0,30));
    set("rec",rec);
    return {isTop:isTop&&r.n>1, isBestTime:isBestTime&&r.n>1, rt, n:r.n, rid, pts};
  }
  // 자유 연습(기록 없음)도 코치 분석은 볼 수 있게 마지막 판만 따로 남긴다 (최근 30판 목록에는 넣지 않는다)
  function practice(o){
    const R={rid:Date.now(),level:o.level,sec:o.sec,mis:o.mis||0,rev:o.rev||0,hints:o.hints||0,puz:o.puz,sol:o.sol,log:o.log,used:o.used||{},score:o.sc.total,grade:o.sc.grade,tm:o.sc.time,ac:o.sc.acc,ind:o.sc.ind,foe:"",src:"practice"};
    set("lastReport",R); return R;
  }
  function drillDone(mode,score,avg,wrong,maxCombo){
    const dr=rec.drill||{}, r=dr[mode]||{best:0,plays:0,hist:[]};
    const isBest=score>r.best; r.plays++; if (isBest) r.best=score;
    r.hist=[{s:score,a:+avg.toFixed(1),w:wrong,c:maxCombo,t:Date.now()}].concat(r.hist||[]).slice(0,30);
    dr[mode]=r; rec.drill=dr; set("rec",rec); return {isBest,prev:r.hist[1]||null,r};
  }
  function learned(){ return get("learned",[])||[]; }
  function learn(id){ const l=learned(); if (l.indexOf(id)<0){ l.push(id); set("learned",l); return true; } return false; }
  function reps(){ return get("reps",[])||[]; }
  function repById(rid){ const l=get("lastReport",null); if (l&&l.rid===rid) return l; return reps().find(r=>r.rid===rid)||(get("keep",[])||[]).find(r=>r&&r.rid===rid)||null; }
  function streak(){
    const done=rec.daily||{}; let n=0; const d=new Date();
    const key=x=>x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0");
    if (!done[key(d)]) d.setDate(d.getDate()-1);
    for(;;){ if (!done[key(d)]) break; n++; d.setDate(d.getDate()-1); }
    return n;
  }
  /* 내보내기/가져오기: v41 파일과 같은 모양(app:"sudoku")에 v54 진행(naru)을 더한다. v41 파일도 그대로 읽는다 */
  function exportData(){
    const naru={}; try{ Object.keys(localStorage).filter(k=>k.indexOf("sdk3-")===0).forEach(k=>naru[k]=localStorage.getItem(k)); }catch(e){}
    return {app:"sudoku",v:10,from:"v54",at:new Date().toISOString(),rec,learned:learned(),opts,lastReport:get("lastReport",null),reps:reps(),naru};
  }
  function importData(d){
    if (!d||d.app!=="sudoku"||typeof d.rec!=="object") throw new Error("기록 파일이 아니다");
    if (!backup("가져오기 전")){ const e=new Error("저장 공간이 부족해 지금 기록을 백업하지 못했다. 가져오지 않았다."); e.keep=1; throw e; }
    rec=d.rec; set("rec",rec);
    if (Array.isArray(d.learned)) set("learned",d.learned);
    if (d.lastReport) set("lastReport",d.lastReport);
    if (Array.isArray(d.reps)) set("reps",d.reps);
    if (d.naru && typeof d.naru==="object") Object.entries(d.naru).forEach(([k,v])=>{ if (k.indexOf("sdk3-")===0 && typeof v==="string") localStorage.setItem(k,v); });
  }
  /* 덮어쓰기 전 자동 백업: 동기화로 다른 기기 기록을 받기 전, 가져오기 전. 동기화 대상이 아닌 키(sdk54-backup)에 최근 2개 */
  /* 백업은 "기존 백업 + 새 백업"을 한 번에 쓴다. 쓰기가 실패하면(저장 공간 부족 등) 기존 백업은 그대로 두고 false.
     호출하는 쪽은 false 면 덮어쓰기를 하지 않는다. keys 를 주면 그 내용(예: 버리는 서버 기록)을 백업한다. */
  function backup(why,keys){
    try{
      if (!keys){ keys={}; Object.keys(localStorage).filter(k=>(k.indexOf("sdk2-")===0||k.indexOf("sdk3-")===0)).forEach(k=>keys[k]=localStorage.getItem(k)); }
      let list=[]; const raw=localStorage.getItem("sdk54-backup");
      if (raw){ try{ list=JSON.parse(raw); }catch(e){ list=null; } if (!Array.isArray(list)){ localStorage.setItem("sdk54-backup-bad",raw); list=[]; } }
      list.unshift({at:Date.now(),why,keys});
      localStorage.setItem("sdk54-backup",JSON.stringify(list.slice(0,2))); return true;
    }catch(e){ return false; }
  }
  function backups(){ try{ return JSON.parse(localStorage.getItem("sdk54-backup")||"[]"); }catch(e){ return []; } }
  function restore(at){
    const b=backups().find(x=>x.at===at); if (!b) return false;
    if (!backup("되돌리기 전")) return false;
    Object.keys(localStorage).filter(k=>k.indexOf("sdk2-")===0||k.indexOf("sdk3-")===0).forEach(k=>{ if (k!=="sdk2-sync"&&k!=="sdk3-sync") localStorage.removeItem(k); });
    Object.entries(b.keys).forEach(([k,v])=>{ if (k!=="sdk2-sync"&&k!=="sdk3-sync") localStorage.setItem(k,v); });
    localStorage.setItem("sdk2-fresh31","1");
    return true;
  }
  return {get,set,reload,LVN,TECHSUB,NEED,PAR,MULT,TIERS,LBASE,perfOf,tierOf,rating,ratingState,addRating,PROV,record,practice,drillDone,learned,learn,reps,repById,streak,today,
    exportData,importData,backup,backups,restore,setOpt,
    get rec(){ return rec; }, get opts(){ return opts; }, set onChange(f){ onChange=f; }};
})();
if (typeof module!=="undefined") module.exports=LEG;
