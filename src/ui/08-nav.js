/* 하단 메뉴 네 칸(강호 · 수련 · 행장 · 기록)과 오른쪽 위 설정.
   탭 첫 화면에서만 메뉴를 보인다. 판 위·결과·연출 화면에서는 숨긴다.
   하위 화면의 '돌아가기'는 지금 탭의 첫 화면으로 간다(NAV.home). */
var NAV=(function(){
  "use strict";
  const TABS=[["kang","강호"],["su","수련"],["hang","행장"],["rec","기록"]];
  const HUBS={reg:"kang","hub-su":"su","hub-hang":"hang","hub-rec":"rec"};
  let cur="kang";
  function el(){
    let n=document.getElementById("tabs");
    if (!n){ n=document.createElement("nav"); n.id="tabs"; n.setAttribute("aria-label","메뉴");
      n.innerHTML=TABS.map(t=>'<button data-tab="'+t[0]+'"><span>'+t[1]+'</span></button>').join("");
      document.body.appendChild(n); n.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>go(b.dataset.tab)); }
    let s=document.getElementById("setbtn");
    if (!s){ s=document.createElement("button"); s.id="setbtn"; s.setAttribute("aria-label","설정"); s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.2 4.6.1-1.2-.1-1.2 2-1.6-2-3.4-2.4 1a8 8 0 0 0-2-1.2L15.4 3h-3.8l-.4 2.6a8 8 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6-.1 1.2.1 1.2-2 1.6 2 3.4 2.4-1c.6.5 1.3.9 2 1.2l.4 2.6h3.8l.4-2.6c.7-.3 1.4-.7 2-1.2l2.4 1 2-3.4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
      document.body.appendChild(s); s.onclick=()=>SETTINGS.open(); }
    return n;
  }
  // UI.show 가 화면을 바꿀 때마다 부른다
  function sync(name){
    const n=el(), tab=HUBS[name.split(" ")[0]]||HUBS[name];
    const on=!!tab;
    n.hidden=!on; document.getElementById("setbtn").hidden=!(on||/^hubs/.test(name));
    document.body.classList.toggle("tabbed",on);
    if (tab){ cur=tab; n.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab)); }
  }
  function go(tab){
    cur=tab;
    if (tab==="kang") return REGION.render();
    if (tab==="su") return suHub();
    if (tab==="hang") return hangHub();
    if (tab==="rec") return STATS.hub();
  }
  const home=()=>go(cur);
  const label=()=>({kang:"나루터 객잔",su:"수련",hang:"행장",rec:"기록"})[cur];
  const row=(k,t,s,m)=>'<button class="hrow" data-r="'+k+'"><div><b>'+t+'</b><small>'+s+'</small></div><span>'+(m||'›')+'</span></button>';

  /* ---- 수련 ---- */
  function suHub(){
    const S=UI.st.S, R=LEG.rec, g=FREE.load(), lr=LEG.learned().length, dr=R.drill||{}, best=Math.max(0,...Object.values(dr).map(x=>x.best||0));
    const W=(S.reviews||[]).filter(x=>!x.cleared).length;
    const sc=S.school?WORLD.SCHOOLS[S.school]:null;
    UI.show("hub-su hub",'<div class="pad"><h1>수련</h1><p class="sm">상대와 겨루지 않고 실력을 닦는다.</p><div class="hlist">'+
      row("free","자유 스도쿠","쉬움~전문가 5단계 · 실전은 기록에 남고, 자유 연습은 남지 않는다",g&&!g.over?"이어서":"›")+
      row("learn","사부의 가르침","십자베기·일자베기 같은 초식과 실제 기법 · 6개 중 "+lr+"개 익힘")+
      row("drill","60초 드릴","박스 찾기 · 줄 찾기 · 칸 숫자 · 섞기"+(best?" · 최고 "+best+"개":""))+
      row("weak","약점 복습","여러 판에서 반복된 약점과 복기 비무"+(W?" · 남은 복기 "+W+"개":""))+
      row("master","사부 수련",sc?sc.n+" "+S.sch[S.school].dan+"단 · 문파 수련과 사범 시험":"객잔의 사부에게 길을 정한다")+
      '</div></div>',el=>{
      const A={free:()=>FREE.menu(),learn:()=>LEARN.list(),drill:()=>DRILL.open(),weak:()=>WEAK.open(),master:()=>TRAINUI.open()};
      el.querySelectorAll("[data-r]").forEach(b=>b.onclick=A[b.dataset.r]);
    });
  }
  /* ---- 행장 ---- */
  function hangHub(){
    const S=UI.st.S, rk=GROW.rankOf(S.ng), RK=WORLD.RANKS, nx=RK[rk+1], sc=S.school?WORLD.SCHOOLS[S.school]:null;
    const met=Object.values((S.visit&&S.visit.book)||{}).filter(b=>b&&b.first!=null).length;
    const skin=ROBES.find(ROBES.current(S));
    UI.show("hub-hang hub",'<div class="pad"><h1>행장</h1></div><div class="hfig"><canvas></canvas><div><p class="k">경지</p><h2>'+RK[rk].n+'</h2><p>내공 '+WORLD.ngTxt(S.ng)+(nx?' · '+nx.n+'까지 '+WORLD.ngTxt(nx.ng-S.ng):'')+'</p><p class="sm">'+(skin?esc(skin.name):"")+'</p></div></div><div class="pad"><div class="hlist">'+
      row("gear","캐릭터와 차림","옷·삿갓·검·허리 · 얻은 차림 갈아입기")+
      row("rank","경지와 내공",RK.map((r,k)=>(k===rk?"["+r.n+"]":r.n)).join(" · "))+
      row("school","문파",sc?sc.n+" "+S.sch[S.school].dan+"단 · "+sc.titles[S.sch[S.school].dan]:"아직 문파를 정하지 않았다")+
      row("book","방문록","오늘의 방문객 기록 · "+met+" / 8")+
      '</div><div class="rankt" hidden data-rankt><table class="tt"><tbody>'+RK.map((r,k)=>'<tr'+(k===rk?' class="on"':'')+'><td>'+r.n+'</td><td class="n">'+WORLD.ngTxt(r.ng)+'</td></tr>').join("")+'</tbody></table><p class="sm">내공은 판을 끝까지 둘 때마다 오른다: 완주 1년, 점수에 따라 더, 그날 첫 판 2년, 처음 이긴 상대와 방문객, 문파 수련. 같은 판을 다시 푼 판(재대결·과거의 나)과 자유 연습은 내공이 없다.</p></div></div>',el=>{
      const cv=el.querySelector(".hfig canvas"); UI.portrait(cv,UI.look(),{full:1,who:"me",pose:"idle",clear:1});
      const A={gear:()=>GEAR.open(),rank:()=>{ const t=el.querySelector("[data-rankt]"); t.hidden=!t.hidden; },school:()=>TRAINUI.open(),book:()=>BOOK.open()};
      el.querySelectorAll("[data-r]").forEach(b=>b.onclick=A[b.dataset.r]);
    });
  }
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  return {sync,go,home,label,get cur(){ return cur; },set cur(t){ cur=t; },suHub,hangHub,TABS};
})();
