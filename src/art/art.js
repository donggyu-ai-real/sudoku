/* 원화 연결 층.
   - 그림이 있으면 그림을, 없거나 못 읽으면 코드 그림(INK)을 쓴다. 코드 그림을 먼저 그려 두고 그림이 오면 덮는다.
   - assets/index.json(있는 파일 목록, build.py가 만든다)을 먼저 읽어 없는 파일은 요청하지 않는다.
     파일로 직접 열어 목록을 못 읽으면 그림마다 한 번씩 시도하고, 실패하면 기억해 두고 다시 시도하지 않는다.
   - 주소에 ?art=0 을 붙이면 그림을 전혀 쓰지 않는다(비교·검증용). */
var ART=(function(){
  "use strict";
  const M=ART_MANIFEST, cache=new Map();
  const off=/[?&]art=0\b/.test(location.search);
  // The old wear overlays are retired. Use one painted outfit per character.
  const wearOn=false;
  let idx=null, idxP=null, ver={};
  const fill=(t,o)=>t.replace(/\{(\w+)\}/g,(m,k)=>o[k]);
  function index(){
    if (idxP) return idxP;
    if (off) return idxP=Promise.resolve(new Set());
    idxP=fetch(M.base+"index.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{ idx=j&&Array.isArray(j.files)?new Set(j.files):null; ver=(j&&j.v)||{}; return idx; }).catch(()=>null);
    return idxP;
  }
  function img(rel){
    if (cache.has(rel)) return cache.get(rel);
    const p=index().then(ix=>{
      if (off || (ix && !ix.has(rel))) return null;
      return new Promise(res=>{ const im=new Image(); im.decoding="async"; im.onload=()=>res(im.naturalWidth?im:null); im.onerror=()=>res(null); im.src=M.base+rel+(ver[rel]?"?v="+ver[rel]:""); });
    });
    cache.set(rel,p); return p;
  }
  const used=new Set(); // 실제로 쓴 그림 (검증용)
  /* 인물: 코드 그림을 먼저, 원화가 오면 덮는다. o.who: me | 상대 id | master, o.pose: idle|face|win|lose */
  let tokN=0;
  function portrait(cv,look,o){
    INK.portrait(cv,look,o); cv.dataset.art="";
    if (!o.who) return;
    const tok=cv._tok=++tokN, pose=o.pose||"idle";
    const skin=o.who==='me'?ROBES.current(UI.st.S):'base'
    const file=skin!=='base'?ROBES.find(skin).file:fill(M.fig.file,{who:o.who,pose})
    // 승·패 전용 자세가 없어 다른 그림으로 대신할 때만 명암·기울임으로 승패를 나타낸다 (차림 그림은 자세가 하나뿐이라 늘 대신)
    let fell=skin!=="base"&&(pose==="win"||pose==="lose");
    const base=img(file).then(pic=>pic||(fell=pose==="win"||pose==="lose",img(fill(M.fig.file,{who:o.who,pose:"idle"}))))
    cv.dataset.pose=pose;cv.dataset.skinId=skin
    const wear=[]
    Promise.all([base,...wear]).then(([b,...ws])=>{
      if (!b || cv._tok!==tok) return;
      const r=cv.getBoundingClientRect(), D=Math.min(2,devicePixelRatio||1), W=r.width||64, H=r.height||72;
      cv.width=W*D; cv.height=H*D; const g=cv.getContext("2d"); g.setTransform(D,0,0,D,0,0);
      const gr=g.createRadialGradient(W*.5,H*.7,2,W*.5,H*.5,W*.9); gr.addColorStop(0,o.bg0||"#2a2326"); gr.addColorStop(1,o.bg1||"#141519");
      g.fillStyle=gr; if (!o.clear) g.fillRect(0,0,W,H); else g.clearRect(0,0,W,H);
      const s=Math.min(W/b.naturalWidth, H*.98/(b.naturalHeight*M.fig.foot[1])), w=b.naturalWidth*s, h=b.naturalHeight*s;
      const fx=W*.5, fy=H*.958;
      g.save(); g.translate(fx,fy); if (o.flip) g.scale(-1,1); if(fell&&pose==="lose"){g.rotate(.065);g.filter="grayscale(80%) brightness(.73)"} if(fell&&pose==="win")g.filter="brightness(1.15)";
      [b,...ws].forEach(im=>{ if (im) g.drawImage(im,-w*M.fig.foot[0],-h*M.fig.foot[1],w,h); });
      g.restore(); cv.dataset.art="1"; cv.dataset.fell=fell?"1":""; used.add(o.who+"-"+pose+(fell?"~idle":""));
    });
  }
  /* 실전 머리줄의 작은 초상: 전신 원화의 머리·어깨만 잘라 그린다. 원화가 없으면 코드 인물 */
  const AVCROP={v_twins:{w:.94},v_tea:{w:.61,x:.39}};
  /* v53 준비: 전용 초상(정사각, 얼굴·어깨) 파일이 생기면 자르지 않고 그대로 쓴다.
     찾는 순서: fig/{who}-av-{mood}.webp → fig/{who}-av.webp → 전신 idle 자르기(AVCROP).
     index.json 에 없는 파일은 요청하지 않으므로, 파일이 없으면 지금과 똑같이 동작한다. mood: 기본·대치·집중·우세·열세·승리·패배 → docs/ART-REQUESTS-v53.md */
  const MOODS=["base","face","focus","ahead","behind","win","lose"];
  function avatar(cv,who,mood){
    if (!cv) return;
    const gh0=who==="ghost", w0=gh0?"me":who;
    if (w0!=="me"){
      if (!cv.dataset.art) INK.portrait(cv,BOUT.who(w0).look,{clear:1,flip:true}); // 처음 그릴 때만: 그림을 찾는 동안 빈 칸이 되지 않게 (표정 교체 땐 이전 얼굴을 그대로 둔다)
      const tries=(mood&&MOODS.indexOf(mood)>=0?["fig/"+w0+"-av-"+mood+".webp"]:[]).concat(["fig/"+w0+"-av.webp"]);
      let got=null; const pick=i=>i>=tries.length?Promise.resolve(null):img(tries[i]).then(b=>b?(got=tries[i],b):pick(i+1));
      const tok=cv._avt=(cv._avt|0)+1;
      return pick(0).then(b=>{ if (cv._avt!==tok) return;
        if (!b) return avatarCrop(cv,who);
        const r=cv.getBoundingClientRect(), D=Math.min(2,devicePixelRatio||1), W=r.width||36, H=r.height||36;
        cv.width=W*D; cv.height=H*D; const g=cv.getContext("2d"); g.setTransform(D,0,0,D,0,0);
        const s=Math.max(W/b.naturalWidth,H/b.naturalHeight), w=b.naturalWidth*s, h=b.naturalHeight*s;
        g.drawImage(b,(W-w)/2,0,w,h); // 전용 초상은 상대가 왼쪽(나)을 보게 그려 받는다 → 뒤집지 않음
        const shown=/-av-([a-z]+)\.webp$/.exec(got); cv.dataset.art="2"; cv.dataset.mood=shown?shown[1]:"base"; used.add(got);
      });
    }
    return avatarCrop(cv,who);
  }
  function avatarCrop(cv,who){
    // 그림자(과거의 나)는 내 그림을 먹빛으로 흐리게. 손님·사부·상대는 BOUT.who 로 모습을 찾는다
    const ghost=who==="ghost"; if (ghost) who="me"; cv.classList.toggle("ghost",ghost);
    const lk=who==="me"?UI.look():BOUT.who(who).look;
    INK.portrait(cv,lk,{clear:1,flip:who!=="me"||ghost});
    const file=who==="me"?ROBES.find(ROBES.current(UI.st.S)).file:fill(M.fig.file,{who,pose:"idle"});
    (who==="me"?img(file).then(b=>b||img(fill(M.fig.file,{who:"me",pose:"idle"}))):img(file)).then(b=>{ if (!b) return;
      const r=cv.getBoundingClientRect(), D=Math.min(2,devicePixelRatio||1), W=r.width||36, H=r.height||36;
      cv.width=W*D; cv.height=H*D; const g=cv.getContext("2d"); g.setTransform(D,0,0,D,0,0);
      // 상반신 자르기: 기본은 가운데 46%. 그림 폭이 넓은 두 손님만 따로 (GPT avatar-check 시안)
      //  쌍둥이 자객: 두 사람이 다 들어오게 94% · 찻잎 파는 노파: 얼굴이 오른쪽에 있어 오른쪽 61%
      const iw=b.naturalWidth, ih=b.naturalHeight, sw=iw*(AVCROP[who]?AVCROP[who].w:.46), sx=AVCROP[who]&&AVCROP[who].x!=null?iw*AVCROP[who].x:(iw-sw)/2, sy=ih*.02;
      g.save(); if (who!=="me"||ghost){ g.translate(W,0); g.scale(-1,1); } g.drawImage(b,sx,sy,sw,sw*H/W,0,0,W,H); g.restore();
      cv.dataset.art="1"; used.add("av-"+who);
    });
  }
  /* 지역 배경. el: 장면 칸(.scene). 그림이 있으면 레이어·인물·터치 영역을 얹고 true. */
  function regionLayers(el,rid,cast,guests){
    const R=M.region[rid]; if (!R) return Promise.resolve(null);
    // 모바일/PC 는 화면 배치(1000px 기준)로 정한다. 장면 칸 비율로 정하면 모바일이 PC 그림을 찾는 경우가 생긴다
    const pc=matchMedia("(min-width:1000px)").matches;
    if(pc){el.style.height="";el.style.maxHeight=""}
    let r=el.getBoundingClientRect();
    const usable=pc?r.width-430:r.width;
    const vertical=pc&&usable/r.height<.91;
    const kind=pc&&!vertical?"w":"m", spec=R[kind];
    return Promise.all(spec.layers.map(l=>img(fill(spec.file,{layer:l})))).then(ims=>{
      if (!ims[0]) return null; // 하늘(맨 아래 레이어)이 없으면 그림을 쓰지 않는다
      const [iw,ih]=spec.size;
      // 모바일: 장면 칸 높이를 그림 비율(4:5)에 맞춰 그림 전체가 보이게 한다
      if (!pc){ el.style.height=Math.round(r.width*ih/iw)+"px"; el.style.maxHeight="none"; r=el.getBoundingClientRect(); }
      const s=vertical?Math.min(usable/iw,r.height/ih):pc?Math.min(usable/(iw*.652),r.height/ih):r.width/iw, w=iw*s, h=ih*s;
      const left=pc&&!vertical?Math.max(0,(usable-w*.66)/2):(usable-w)/2, top=pc?(r.height-h)/2:r.height-h;
      const box=document.createElement("div"); box.className="art"; box.style.cssText="left:"+left+"px;top:"+top+"px;width:"+w+"px;height:"+h+"px";
      if(pc && (top>1||left>1)){
        const mist=document.createElement("img");mist.src=ims[0].src;mist.alt="";mist.style.cssText="position:absolute;object-fit:cover;filter:blur(25px) brightness(.38);left:"+(-left)+"px;top:"+(-top)+"px;width:"+r.width+"px;height:"+r.height+"px";box.appendChild(mist)
      }
      spec.layers.forEach((l,k)=>{ if (!ims[k]) return; const im=document.createElement("img"); im.src=ims[k].src; im.alt=""; im.className="ly ly-"+l; box.appendChild(im); used.add("region-"+kind+"-"+l); });
      SKYFX.mount(box,kind);
      Object.keys(spec.cast).forEach(who=>{ const c=spec.cast[who]; if (cast && cast.indexOf(who)<0 && who!=="me") return;
        const hh=c.h/M.fig.foot[1], d=document.createElement("div"); d.className="who who-"+who;
        d.style.cssText="left:"+(c.foot[0]*100)+"%;top:"+((c.foot[1]-c.h)*100)+"%;height:"+(hh*100)+"%";
        const skin=who==="me"?ROBES.current(UI.st.S):"base";
        const src=who==="me"?ROBES.find(skin).file:fill(M.fig.file,{who,pose:"idle"});
        d.dataset.skinId=skin;
        (who==="me"?img(src).then(b=>b||img(fill(M.fig.file,{who:"me",pose:"idle"}))):img(src)).then(b=>{
          // 인물 원화가 없으면 그 자리에 코드 인물을 세운다 (GPT 수정안 반영: 배경만 있어도 사람이 사라지지 않게)
          if (!b){ const cv=document.createElement("canvas"); cv.className="ink"; d.appendChild(cv);
            const lk=who==="me"?UI.look():BOUT.who(who).look;
            requestAnimationFrame(()=>INK.portrait(cv,lk,{clear:true,big:true,flip:who!=="me"})); used.add("cast-ink-"+who); return; }
          const lay=[b.src];
          const add=src=>{ const i=document.createElement("img"); i.src=src; i.alt=""; d.appendChild(i); };
          add(b.src);
          used.add("cast-"+who); });
        box.appendChild(d); });
      // v52-c 손님: 원화가 없으면 코드 그림 (파일만 넣으면 바뀐다)
      (guests||[]).slice(0,(spec.guests||[]).length).forEach((gu,k)=>{ const c=spec.guests[k], hh=c.h/M.fig.foot[1], d=document.createElement("div");
        d.className="who who-guest"+(gu.seen?"":" new"); d.dataset.v=gu.id; d.style.cssText="left:"+(c.foot[0]*100)+"%;top:"+((c.foot[1]-c.h)*100)+"%;height:"+(hh*100)+"%";
        img(fill(M.fig.file,{who:gu.id,pose:"idle"})).then(b=>{ if (b){ const i=document.createElement("img"); i.src=b.src; i.alt=""; d.appendChild(i); used.add("cast-"+gu.id); return; }
          const cv=document.createElement("canvas"); cv.className="ink"; d.appendChild(cv); requestAnimationFrame(()=>INK.portrait(cv,BOUT.who(gu.id).look,{clear:true,big:true,flip:true})); used.add("cast-ink-"+gu.id); });
        box.appendChild(d); });
      return {box,kind,spec,map:(x,y)=>[left+x*w,top+y*h]};
    });
  }
  function src(kind,o){ const t=M[kind]; return t?img(fill(t.file,o)):Promise.resolve(null); }
  return {avatar,wearOn,img,portrait,regionLayers,src,used,get off(){return off;},manifest:M};
})();
