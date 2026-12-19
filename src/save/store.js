/* 저장: 실험판 전용 접두사 sdk3-. 본편(sdk2-*) 키는 읽지도 쓰지도 않는다.
   sdk3-naru       진행 상태 (GROW.fresh 모양, v:1)
   sdk3-naru-game  진행 중인 판 (새로고침해도 이어서) */
var STORE=(function(){
  "use strict";
  const K="sdk3-naru", KG="sdk3-naru-game";
  const rd=k=>{ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):null; }catch(e){ return null; } };
  const wr=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
  return {
    load(){ return GROW.sane(rd(K)); },
    save(S){ return wr(K,S); },
    loadGame(){ return rd(KG); },
    saveGame(g){ return wr(KG,g); },
    clearGame(){ try{ localStorage.removeItem(KG); }catch(e){} },
    reset(){ try{ localStorage.removeItem(K); localStorage.removeItem(KG); localStorage.removeItem(K+"-replays"); }catch(e){} }
  };
})();
