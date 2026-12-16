/* 원화 연결 층.
   - 그림이 있으면 그림을, 없거나 못 읽으면 코드 그림(INK)을 쓴다. 코드 그림을 먼저 그려 두고 그림이 오면 덮는다.
   - assets/index.json(있는 파일 목록, build.py가 만든다)을 먼저 읽어 없는 파일은 요청하지 않는다.
     파일로 직접 열어 목록을 못 읽으면 그림마다 한 번씩 시도하고, 실패하면 기억해 두고 다시 시도하지 않는다.
   - 주소에 ?art=0 을 붙이면 그림을 전혀 쓰지 않는다(비교·검증용). */
var ART=(function(){
  "use strict";
  const M=ART_MANIFEST, cache=new Map();
  const off=/[?&]art=0\b/.test(location.search);
  /* 옷 겹침 그림(wear): GPT 1차분은 평면 벡터라 칠한 인물 위에서 화풍이 어긋난다. 칠한 레이어가 올 때까지 게임에서는 끈다.
     manifest 의 wear.on 을 true 로 바꾸거나 주소에 ?wear=1 을 붙이면 켜진다(비교용). */
  const wearOn=!!M.wear.on || /[?&]wear=1\b/.test(location.search);
  let idx=null, idxP=null;
  const fill=(t,o)=>t.replace(/\{(\w+)\}/g,(m,k)=>o[k]);
  function index(){
    if (idxP) return idxP;
    if (off) return idxP=Promise.resolve(new Set());
    idxP=fetch(M.base+"index.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{ idx=j&&Array.isArray(j.files)?new Set(j.files):null; return idx; }).catch(()=>null);
    return idxP;
  }
  function img(rel){
    if (cache.has(rel)) return cache.get(rel);
    const p=index().then(ix=>{
      if (off || (ix && !ix.has(rel))) return null;
      return new Promise(res=>{ const im=new Image(); im.decoding="async"; im.onload=()=>res(im.naturalWidth?im:null); im.onerror=()=>res(null); im.src=M.base+rel; });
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
    const base=img(fill(M.fig.file,{who:o.who,pose})).then(pic=>pic||img(fill(M.fig.file,{who:o.who,pose:"idle"})));cv.dataset.pose=pose;
    const wear=o.who==="me"&&wearOn&&UI.st?M.wear.order.map(slot=>{ const id=UI.st.S.eq[slot==="sword"?"sword":slot]; return img(fill(M.wear.file,{slot,id,pose:"idle"})); }):[];
    Promise.all([base,...wear]).then(([b,...ws])=>{
      if (!b || cv._tok!==tok) return;
      const r=cv.getBoundingClientRect(), D=Math.min(2,devicePixelRatio||1), W=r.width||64, H=r.height||72;
      cv.width=W*D; cv.height=H*D; const g=cv.getContext("2d"); g.setTransform(D,0,0,D,0,0);
      const gr=g.createRadialGradient(W*.5,H*.7,2,W*.5,H*.5,W*.9); gr.addColorStop(0,o.bg0||"#2a2326"); gr.addColorStop(1,o.bg1||"#141519");
      g.fillStyle=gr; if (!o.clear) g.fillRect(0,0,W,H); else g.clearRect(0,0,W,H);
      const s=Math.min(W/b.naturalWidth, H*.98/(b.naturalHeight*M.fig.foot[1])), w=b.naturalWidth*s, h=b.naturalHeight*s;
      const fx=W*.5, fy=H*.958;
      g.save(); g.translate(fx,fy); if (o.flip) g.scale(-1,1); if(pose==="lose"){g.rotate(.065);g.filter="grayscale(80%) brightness(.73)"} if(pose==="win")g.filter="brightness(1.15)";
      [b,...ws].forEach(im=>{ if (im) g.drawImage(im,-w*M.fig.foot[0],-h*M.fig.foot[1],w,h); });
      g.restore(); cv.dataset.art="1"; used.add(o.who+"-"+pose);
    });
  }
  /* 지역 배경. el: 장면 칸(.scene). 그림이 있으면 레이어·인물·터치 영역을 얹고 true. */
  function regionLayers(el,rid,cast){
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
      // 인물: 원화가 있는 사람만 그 자리에 세운다
      Object.keys(spec.cast).forEach(who=>{ const c=spec.cast[who]; if (cast && cast.indexOf(who)<0 && who!=="me") return;
        const hh=c.h/M.fig.foot[1], d=document.createElement("div"); d.className="who who-"+who;
        d.style.cssText="left:"+(c.foot[0]*100)+"%;top:"+((c.foot[1]-c.h)*100)+"%;height:"+(hh*100)+"%";
        img(fill(M.fig.file,{who,pose:"idle"})).then(b=>{
          // 인물 원화가 없으면 그 자리에 코드 인물을 세운다 (GPT 수정안 반영: 배경만 있어도 사람이 사라지지 않게)
          if (!b){ const cv=document.createElement("canvas"); cv.className="ink"; d.appendChild(cv);
            const lk=who==="me"?UI.look():who==="master"?WORLD.MASTER.look:WORLD.FOES[who]?WORLD.FOES[who].look:{hat:"none",robe:"long"};
            requestAnimationFrame(()=>INK.portrait(cv,lk,{clear:true,big:true,flip:who!=="me"})); used.add("cast-ink-"+who); return; }
          const lay=[b.src];
          const add=src=>{ const i=document.createElement("img"); i.src=src; i.alt=""; d.appendChild(i); };
          if (who==="me"&&wearOn&&UI.st) Promise.all(M.wear.order.map(slot=>img(fill(M.wear.file,{slot,id:UI.st.S.eq[slot],pose:"idle"})))).then(ws=>{ add(b.src); ws.forEach(x=>x&&add(x.src)); });
          else add(b.src);
          used.add("cast-"+who); });
        box.appendChild(d); });
      return {box,kind,spec,map:(x,y)=>[left+x*w,top+y*h]};
    });
  }
  function src(kind,o){ const t=M[kind]; return t?img(fill(t.file,o)):Promise.resolve(null); }
  return {wearOn,img,portrait,regionLayers,src,used,get off(){return off;},manifest:M};
})();
