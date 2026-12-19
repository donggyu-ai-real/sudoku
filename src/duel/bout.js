/* 한 판의 비무를 만든다 (순수 함수). 화면과 시뮬레이션이 같은 함수를 쓴다.
   spec: {kind:"foe"|"deep"|"exam"|"visit"|"ghost", id, tier, school, declared:[구역3], replay}
   결과: {kind,id,tier,mode,who,foe,puz,sol,par,plan,opt:{cond,mid,hide},keep}
   조건이 이 퍼즐로 '찍기 없이' 풀리지 않으면 null (부르는 쪽이 다른 퍼즐을 고른다). */
var BOUT=(function(){
  "use strict";
  const {BOX}=SV;
  const DEF_ORDER=[4,0,1,2,3,5,6,7,8];
  function who(id){
    const W=WORLD;
    if (id==="master") return {id,n:W.MASTER.n,look:W.MASTER.look};
    if (id==="me") return {id:"me",n:"그때의 나",look:null,ghost:1};
    if (W.FOES[id]) return {id,n:W.FOES[id].n,look:W.FOES[id].look};
    if (W.VISITORS&&W.VISITORS[id]) return {id,n:W.VISITORS[id].n,look:W.VISITORS[id].look};
    return {id,n:"손님",look:{hat:"none",robe:"long"}};
  }
  // 겨룰 상대의 원래 값 + 덮어쓰기
  function def(spec){
    const W=WORLD;
    if (spec.kind==="foe"){ const f=W.FOES[spec.id]; return {mode:f.mode,foe:f,cond:[],mid:0,hide:0}; }
    if (spec.kind==="deep"){ const f=W.FOES[spec.id], t=W.TIERS[spec.id][spec.tier];
      return {mode:f.mode,foe:Object.assign({},f,t.foe||{}),cond:(t.cond||[]).map(c=>Object.assign({},c)),mid:t.mid|0,hide:t.hide|0,t}; }
    if (spec.kind==="exam"){ const e=W.EXAMS[spec.school];
      return {mode:e.mode,foe:Object.assign({n:W.MASTER.n,look:W.MASTER.look},e.foe),cond:(e.cond||[]).map(c=>Object.assign({},c)),mid:e.mid|0,hide:0,t:e}; }
    if (spec.kind==="visit"){ const v=W.VISITORS[spec.id];
      return {mode:v.mode,foe:Object.assign({n:v.n,look:v.look},v.foe),cond:(v.cond||[]).map(c=>Object.assign({},c)),mid:0,hide:v.hide|0,t:v}; }
    throw Error("알 수 없는 비무 "+spec.kind);
  }
  const h=(puz,salt)=>puz.reduce((a,d,i)=>RIVAL.h32(a,d,i),salt|0);
  const emptiesIn=(puz,b)=>puz.filter((v,i)=>!v&&BOX(i)===b).length;
  // 그가 선포할 구역 셋: 빈칸 4개 이상인 구역 중 판마다 정해진 순서
  function hisBoxes(puz){
    const cand=[0,1,2,3,4,5,6,7,8].filter(b=>emptiesIn(puz,b)>=4).sort((a,b)=>RIVAL.h32(h(puz,71),a)-RIVAL.h32(h(puz,71),b));
    return cand.length>=3?cand.slice(0,3):null;
  }
  function resolve(cond,puz,spec){
    const out=[]; let keep=null;
    for (const c of cond){
      if (c.k==="digitSeal" && c.d==="auto"){
        // 빈칸이 가장 많은 숫자부터(주어진 칸이 적은 숫자). 정답표가 아니라 문제만 본다
        const giv=Array(10).fill(0); puz.forEach(v=>giv[v]++);
        const ds=[1,2,3,4,5,6,7,8,9].sort((a,b)=>giv[a]-giv[b]||RIVAL.h32(h(puz,5),a)-RIVAL.h32(h(puz,5),b));
        const d=ds.find(d=>COND.feasible(puz,[{k:"digitSeal",d,n:c.n}]).ok); if (!d) return null;
        out.push({k:"digitSeal",d,n:c.n}); continue;
      }
      if (c.k==="keepBoxes"){
        const boxes=c.boxes==="his"?hisBoxes(puz):c.boxes==="mine"?(spec.declared||null):c.boxes;
        if (!boxes||boxes.length!==3) return null;
        keep={boxes:boxes.slice(),who:c.boxes==="mine"?"me":"him"}; out.push({k:"keepBoxes",boxes:boxes.slice(),need:c.need}); continue;
      }
      out.push(c);
    }
    if (!COND.feasible(puz,out).ok) return null;
    return {cond:out,keep};
  }
  function make(spec,pz){
    const d=def(spec), puz=pz.puz, par=RULES.parOf(puz,2);
    const r=resolve(d.cond,puz,spec); if (!r) return null;
    const foe=Object.assign({},d.foe);
    // 구역을 지정하는 단계: 그는 그 구역부터 노린다(미리 알려 준다). 판 도중 플레이어의 수를 보고 바꾸지 않는다
    if (r.keep){ const o=r.keep.boxes.concat((foe.order||DEF_ORDER).filter(b=>r.keep.boxes.indexOf(b)<0)); foe.order=o; foe.sel="target"; }
    const plan=d.mode==="steps"?null:RIVAL.plan(puz,foe,par);
    return {kind:spec.kind,id:spec.id||null,tier:spec.tier||0,school:spec.school||null,vid:spec.vid||null,mode:d.mode,
      who:who(spec.kind==="exam"?"master":spec.id),foe:{n:foe.n,pace:foe.pace,tempo:foe.tempo,sel:foe.sel},
      puz,sol:pz.sol,par,plan,opt:{cond:r.cond,mid:d.mid,hide:d.hide},keep:r.keep};
  }
  /* 판을 고른다: 조건에 맞는 퍼즐이 나올 때까지(최대 40판) */
  function pick(spec,gen){
    for (let k=0;k<40;k++){ const pz=gen(), b=make(spec,pz); if (b) return b; }
    return null;
  }
  return {who,def,make,pick,hisBoxes};
})();
if (typeof module!=="undefined") module.exports=BOUT;
