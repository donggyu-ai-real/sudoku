/* 판 저장 (v52-a~): 과거의 나와 대결·막힘 비교에 쓴다.
   - 진행 상태(sdk3-naru)와 다른 키(sdk3-naru-replays). 여기서 저장이 실패해도 진행·보상은 그대로다.
   - 한 판: {id, when, kind, mode, foe, tier, vid, puz(81자), log(압축), sec, score, win}
   - 보관: 최근 RECENT판 + 겨룬 상대·모드별 최고 판 1개씩, 합계 CAP_N판, 직렬화 CAP_B바이트 이하.
   - 넘치면 가장 오래된 '최근' 판부터 뺀다. 저장이 실패하면 오래된 판부터 하나씩 빼며 다시 시도한다.
   - 깨진 항목은 버리고 나머지를 쓴다. */
var REPLAYS=(function(){
  "use strict";
  const K="sdk3-naru-replays", RECENT=6, CAP_N=16, CAP_B=16000;
  const b36=(n,w)=>{ const s=n.toString(36); return s.length>w?null:("0".repeat(w)+s).slice(-w); };
  /* 기록 압축: 종류 1자 + 시간차(0.1초) + 칸 2자 + 숫자 1자
     시간차는 두 자리(최대 129.5초)로 쓰고, 넘으면 '~' + 네 자리 */
  function enc(log){
    let out="", last=0;
    for (const e of log){
      const ds=Math.max(0,Math.round(e.t*10)), dt=ds-last; last=ds;
      const t2=b36(dt,2), tt=t2!==null?t2:"~"+b36(Math.min(dt,1679615),4);
      if (e.a==="p") out+="p"+tt+b36(e.i,2)+e.d;
      else if (e.a==="e") out+="e"+tt+b36(e.i,2);
      else if (e.a==="n") out+="n"+tt+b36(e.i,2)+e.d;
      else if (e.a==="sub") out+="s"+tt+b36(e.bad.length,2)+e.bad.map(i=>b36(i,2)).join("");
      else if (e.a==="end") out+="x"+tt;
    }
    return out;
  }
  function dec(s){
    const log=[]; let k=0, ds=0;
    const rt=()=>{ if (s[k]==="~"){ const v=parseInt(s.substr(k+1,4),36); k+=5; return v; } const v=parseInt(s.substr(k,2),36); k+=2; return v; };
    while (k<s.length){
      const a=s[k++]; ds+=rt(); const t=ds/10;
      if (a==="p"){ log.push({t,a:"p",i:parseInt(s.substr(k,2),36),d:+s[k+2]}); k+=3; }
      else if (a==="e"){ log.push({t,a:"e",i:parseInt(s.substr(k,2),36)}); k+=2; }
      else if (a==="n"){ log.push({t,a:"n",i:parseInt(s.substr(k,2),36),d:+s[k+2]}); k+=3; }
      else if (a==="s"){ const n=parseInt(s.substr(k,2),36); k+=2; const bad=[]; for (let j=0;j<n;j++){ bad.push(parseInt(s.substr(k,2),36)); k+=2; } log.push({t,a:"sub",bad}); }
      else if (a==="x"){ log.push({t,a:"end"}); }
      else throw Error("깨진 기록");
    }
    return log;
  }
  const cat=r=>r.kind+":"+(r.foe||r.vid||r.mode)+":"+(r.tier|0);
  const better=(a,b)=>!b||a.score>b.score||(a.score===b.score&&a.sec<b.sec);
  function valid(r){ return r&&typeof r.id==="string"&&typeof r.puz==="string"&&r.puz.length===81&&typeof r.log==="string"&&typeof r.when==="number"; }
  function load(){
    let a=null; try{ a=JSON.parse(localStorage.getItem(K)||"[]"); }catch(e){ a=[]; }
    if (!Array.isArray(a)) a=[];
    return a.filter(r=>{ if (!valid(r)) return false; try{ dec(r.log); return true; }catch(e){ return false; } });
  }
  /* 보관 규칙을 적용한 목록 (순수) */
  function trim(list){
    const best={}; for (const r of list){ const c=cat(r); if (better(r,best[c])) best[c]=r; }
    const bestIds=new Set(Object.values(best).map(r=>r.id));
    const recent=list.slice().sort((a,b)=>b.when-a.when).slice(0,RECENT);
    let keep=list.filter(r=>bestIds.has(r.id)||recent.indexOf(r)>=0).sort((a,b)=>b.when-a.when);
    keep.forEach(r=>{ r.best=bestIds.has(r.id)?1:0; });
    while (keep.length>CAP_N || JSON.stringify(keep).length>CAP_B){
      // 최고 기록이 아닌 가장 오래된 판부터, 그다음 가장 오래된 판
      let k=-1; for (let j=keep.length-1;j>=0;j--) if (!keep[j].best){ k=j; break; }
      if (k<0) k=keep.length-1; keep.splice(k,1);
    }
    return keep;
  }
  // 저장: 실패하면 오래된 판부터 빼며 다시. 끝내 실패하면 false (진행 상태는 다른 키라 영향 없음)
  function write(list){
    let L=list.slice();
    while (true){
      try{ localStorage.setItem(K,JSON.stringify(L)); return {ok:true,n:L.length,dropped:list.length-L.length,ids:L.map(x=>x.id)}; }
      catch(e){ if (!L.length) return {ok:false,n:0}; L.pop(); }
    }
  }
  function entry(P,extra){
    return Object.assign({id:"r"+P.when.toString(36)+P.puz.slice(0,6).join(""),when:P.when,kind:P.kind||(P.foe?"foe":"solo"),mode:P.mode,foe:P.foe||null,tier:P.tier|0,vid:P.vid||null,
      puz:P.puz.join(""),log:enc(P.log)},extra||{});
  }
  function add(r){
    const list=load().filter(x=>x.id!==r.id); list.push(r);
    const kept=trim(list), w=write(kept);
    return Object.assign({kept:!!(w.ok&&w.ids&&w.ids.indexOf(r.id)>=0)},w);
  }
  function get(id){ const r=load().find(x=>x.id===id); return r?Object.assign({},r,{puzA:[...r.puz].map(Number),logA:dec(r.log)}):null; }
  return {K,RECENT,CAP_N,CAP_B,enc,dec,load,trim,write,add,get,entry,cat};
})();
if (typeof module!=="undefined") module.exports=REPLAYS;
