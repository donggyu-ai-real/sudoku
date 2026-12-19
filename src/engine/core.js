/* ===== 스도쿠 코어: 생성 · 논리 풀이 · 난이도 판정 ===== */
var SV = (function(){
  "use strict";
  const ROW = i => (i/9)|0, COL = i => i%9, BOX = i => ((ROW(i)/3)|0)*3 + ((COL(i)/3)|0);
  const UNITS = [];
  for (let r=0;r<9;r++){ const a=[]; for(let c=0;c<9;c++) a.push(r*9+c); UNITS.push({t:"row",n:r,cells:a}); }
  for (let c=0;c<9;c++){ const a=[]; for(let r=0;r<9;r++) a.push(r*9+c); UNITS.push({t:"col",n:c,cells:a}); }
  for (let b=0;b<9;b++){ const a=[]; const r0=((b/3)|0)*3, c0=(b%3)*3; for(let r=0;r<3;r++)for(let c=0;c<3;c++) a.push((r0+r)*9+c0+c); UNITS.push({t:"box",n:b,cells:a}); }
  const PEERS = [];
  for (let i=0;i<81;i++){
    const s=new Set();
    for (let j=0;j<81;j++) if (j!==i && (ROW(j)===ROW(i)||COL(j)===COL(i)||BOX(j)===BOX(i))) s.add(j);
    PEERS.push([...s]);
  }
  const pc = m => { let c=0; for(;m;m&=m-1) c++; return c; };
  const digitsOf = m => { const a=[]; for(let d=1;d<=9;d++) if(m&(1<<d)) a.push(d); return a; };
  function shuffle(a){ for(let i=a.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];} return a; }

  function candOf(g,i){ let m=0x3FE; for(const p of PEERS[i]) if(g[p]) m&=~(1<<g[p]); return m; }
  function basicCands(g){ const c=new Array(81).fill(0); for(let i=0;i<81;i++) if(!g[i]) c[i]=candOf(g,i); return c; }

  function countSolutions(g, limit){
    let best=-1,bm=0,bc=10;
    for (let i=0;i<81;i++){ if(g[i]) continue; const m=candOf(g,i), c=pc(m); if(!c) return 0; if(c<bc){best=i;bm=m;bc=c;if(c===1)break;} }
    if (best<0) return 1;
    let t=0;
    for (let d=1;d<=9;d++){ if(!(bm&(1<<d))) continue; g[best]=d; t+=countSolutions(g,limit-t); g[best]=0; if(t>=limit) break; }
    return t;
  }
  function fillGrid(g){
    let best=-1,bm=0,bc=10;
    for (let i=0;i<81;i++){ if(g[i]) continue; const m=candOf(g,i),c=pc(m); if(!c) return false; if(c<bc){best=i;bm=m;bc=c;} }
    if (best<0) return true;
    for (const d of shuffle([1,2,3,4,5,6,7,8,9]).filter(d=>bm&(1<<d))){ g[best]=d; if(fillGrid(g)) return true; }
    g[best]=0; return false;
  }
  function makeRaw(target){
    const sol=new Array(81).fill(0); fillGrid(sol);
    const puz=sol.slice(); let clues=81;
    for (const i of shuffle([...Array(81).keys()])){
      if (clues<=target) break;
      const k=puz[i]; puz[i]=0;
      if (countSolutions(puz.slice(),2)!==1) puz[i]=k; else clues--;
    }
    return {puz,sol};
  }

  /* ---- 기법 탐지: g=현재 판, c=후보 비트마스크 ---- */
  function hiddenSingle(g,c,types){
    for (const u of UNITS){
      if (types.indexOf(u.t)<0) continue;
      for (let d=1;d<=9;d++){
        let pos=-1,n=0,placed=false;
        for (const i of u.cells){ if(g[i]===d){placed=true;break;} if(c[i]&(1<<d)){n++;pos=i;} }
        if (!placed && n===1) return {k:"hidden", unit:u, cell:pos, d};
      }
    }
    return null;
  }
  function nakedSingle(g,c){
    for (let i=0;i<81;i++) if(!g[i] && pc(c[i])===1) return {k:"naked", cell:i, d:digitsOf(c[i])[0]};
    return null;
  }
  function pointing(g,c){
    for (let b=0;b<9;b++){
      const box=UNITS[18+b];
      for (let d=1;d<=9;d++){
        const cells=box.cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
        if (cells.length<2) continue;
        for (const lt of ["row","col"]){
          const f = lt==="row"?ROW:COL;
          if (!cells.every(i=>f(i)===f(cells[0]))) continue;
          const line=UNITS[(lt==="row"?0:9)+f(cells[0])];
          const elims=line.cells.filter(i=>BOX(i)!==b && !g[i] && (c[i]&(1<<d)));
          if (elims.length) return {k:"pointing", box, line, d, cells, elims:elims.map(i=>[i,d])};
        }
      }
    }
    return null;
  }
  function nakedPair(g,c){
    for (const u of UNITS){
      const two=u.cells.filter(i=>!g[i]&&pc(c[i])===2);
      for (let a=0;a<two.length;a++) for (let b=a+1;b<two.length;b++){
        if (c[two[a]]!==c[two[b]]) continue;
        const m=c[two[a]], ds=digitsOf(m);
        const elims=[];
        for (const i of u.cells){ if(i===two[a]||i===two[b]||g[i]) continue; for(const d of ds) if(c[i]&(1<<d)) elims.push([i,d]); }
        if (elims.length) return {k:"pair", unit:u, cells:[two[a],two[b]], ds, elims};
      }
    }
    return null;
  }
  function xwing(g,c){
    for (let d=1;d<=9;d++){
      for (const base of ["row","col"]){
        const off = base==="row"?0:9, cross=base==="row"?COL:ROW;
        const lines=[];
        for (let n=0;n<9;n++){
          const cs=UNITS[off+n].cells.filter(i=>!g[i]&&(c[i]&(1<<d)));
          if (cs.length===2) lines.push({n,cs});
        }
        for (let a=0;a<lines.length;a++) for (let b=a+1;b<lines.length;b++){
          const A=lines[a],B=lines[b];
          if (cross(A.cs[0])!==cross(B.cs[0]) || cross(A.cs[1])!==cross(B.cs[1])) continue;
          const coff = base==="row"?9:0;
          const elims=[];
          for (const k of [cross(A.cs[0]),cross(A.cs[1])])
            for (const i of UNITS[coff+k].cells){
              if (A.cs.indexOf(i)>=0||B.cs.indexOf(i)>=0||g[i]) continue;
              if (c[i]&(1<<d)) elims.push([i,d]);
            }
          if (elims.length) return {k:"xwing", base, d, lines:[A.n,B.n], corners:[...A.cs,...B.cs], elims};
        }
      }
    }
    return null;
  }

  const LEVEL = {hidden:1, naked:2, pointing:3, pair:3, xwing:4};
  // 가장 쉬운 다음 단계 하나
  function nextStep(g,c){
    return hiddenSingle(g,c,["box"]) || hiddenSingle(g,c,["row","col"]) || nakedSingle(g,c)
        || pointing(g,c) || nakedPair(g,c) || xwing(g,c);
  }
  function applyStep(g,c,s){
    if (s.k==="hidden"||s.k==="naked"){
      g[s.cell]=s.d; c[s.cell]=0;
      for (const p of PEERS[s.cell]) c[p]&=~(1<<s.d);
    } else for (const [i,d] of s.elims) c[i]&=~(1<<d);
  }
  function rate(puz){
    const g=puz.slice(), c=basicCands(g); let lv=0, steps=0;
    while (g.indexOf(0)>=0){
      const s=nextStep(g,c); if(!s) return 0;
      lv=Math.max(lv,LEVEL[s.k]); applyStep(g,c,s); if(++steps>500) return 0;
    }
    return lv;
  }

  const TARGET={1:38,2:30,3:26,4:24};
  function generate(level, tries){
    tries=tries||400;
    let best=null;
    for (let t=0;t<tries;t++){
      const r=makeRaw(TARGET[level]); const lv=rate(r.puz);
      if (lv===level) return r;
      if (lv && lv<level && (!best||lv>best.lv)) best={...r,lv};
    }
    return best;
  }

  return {ROW,COL,BOX,UNITS,PEERS,pc,digitsOf,candOf,basicCands,countSolutions,makeRaw,
          hiddenSingle,nakedSingle,pointing,nakedPair,xwing,nextStep,applyStep,rate,generate,LEVEL};
})();
if (typeof module!=="undefined") module.exports=SV;
// 풀이 경로 상세: 가장 쉬운 기법부터 쓸 때 각 기법이 몇 번 필요한지
SV.rateDetail = function(puz){
  const g=puz.slice(), c=SV.basicCands(g); let lv=0, steps=0; const cnt={hidden:0,naked:0,pointing:0,pair:0,xwing:0};
  while (g.indexOf(0)>=0){
    const s=SV.nextStep(g,c); if(!s) return {lv:0,cnt};
    cnt[s.k]++; lv=Math.max(lv,SV.LEVEL[s.k]); SV.applyStep(g,c,s); if(++steps>600) return {lv:0,cnt};
  }
  return {lv,cnt};
};
