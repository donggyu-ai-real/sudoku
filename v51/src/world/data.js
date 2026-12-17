/* 세계 데이터: 지역 · 장소 · 상대 · 장비 · 문파. 화면 코드는 이 표만 읽는다.
   지역(어디) · 난이도(무슨 판) · 경지(내 모습)는 서로 따로 움직인다. */
var WORLD=(function(){
  "use strict";
  const RANKS=[{n:"삼류",ng:0},{n:"이류",ng:15},{n:"일류",ng:30},{n:"절정",ng:60},{n:"초절정",ng:120},{n:"화경",ng:180},{n:"현경",ng:300}];
  const ngTxt=y=>{ y=Math.round(y); const g=Math.floor(y/60), r=y%60; return g? g+"갑자"+(r?" "+r+"년":"") : r+"년"; };
  const ITEMS={
    h_torn:{s:"hat",n:"해진 삿갓",v:"torn"}, h_black:{s:"hat",n:"넓은 삿갓",v:"black"}, h_veil:{s:"hat",n:"면사 삿갓",v:"veil"}, h_bamboo:{s:"hat",n:"죽립",v:"bamboo"},
    r_short:{s:"robe",n:"해진 단의",v:"short"}, r_long:{s:"robe",n:"낡은 장포",v:"long"}, r_red:{s:"robe",n:"붉은 안감 장포",v:"red"}, r_layer:{s:"robe",n:"어깨 겉옷",v:"layer"},
    s_iron:{s:"sword",n:"낡은 철검",v:"iron"}, s_long:{s:"sword",n:"곧은 장검",v:"long"}, s_twin:{s:"sword",n:"쌍검",v:"twin"}, s_dark:{s:"sword",n:"묵검",v:"dark"},
    b_none:{s:"belt",n:"맨 허리",v:"none"}, b_sash:{s:"belt",n:"붉은 허리끈",v:"sash"}, b_knot:{s:"belt",n:"흰 매듭",v:"knot"}, b_jade:{s:"belt",n:"옥패",v:"jade"}
  };
  const SLOTS=[["hat","삿갓"],["robe","옷"],["sword","검"],["belt","허리"]];
  const START={hat:"h_torn",robe:"r_short",sword:"s_iron",belt:"b_none"};

  // 문파: 판을 쉽게 만들지 않는다. 수련 방식 · 성장 목표 · 추천 상대 · 옷 · 칭호 · 승리 연출이 다르다.
  const SCHOOLS={
    kwae:{n:"쾌검",line:"멈추지 않는 손",tag:"속도",first:"끊기지 않는 손을 기른다. 사부가 장면을 내고 시간을 잰다.",titles:["","입문 제자","정식 제자","수제자"],color:"#a9483c",
      about:"끊기지 않는 속도를 기른다. 다음 칸을 찾는 시간을 줄이는 길이다.",
      train:{n:"속도 수련",rule:"확정되는 칸 여섯 개를 이어서 찾는다. 90초 안에 끝내면 통과.",kind:"any",count:6,limit:90,miss:9},
      goal:{n:"시간 점수 35점 이상으로 끝낸 판",test:s=>s.time>=35},
      foe:"oneArm", items:{2:"b_sash",3:"s_twin"}, cut:"swift"},
    jeong:{n:"정검",line:"놓은 수는 거두지 않는다",tag:"정확",first:"근거가 선 칸에만 숫자를 놓는다. 한 번 틀리면 처음부터.",titles:["","입문 제자","정식 제자","수제자"],color:"#cfc7b6",
      about:"근거가 선 칸에만 숫자를 놓는다. 한 번 놓은 수를 다시 고치지 않는 길이다.",
      train:{n:"정확성 수련",rule:"확정되는 칸 여섯 개를 이어서 찾는다. 한 번 틀리면 새 판으로 처음부터.",kind:"any",count:6,limit:240,miss:0},
      goal:{n:"숫자를 한 번도 고치지 않고 끝낸 판",test:(s,v)=>v.slips===0&&v.subs===0},
      foe:"blackHat", items:{2:"b_knot",3:"r_layer"}, cut:"straight"},
    sim:{n:"심검",line:"판 전체를 읽는다",tag:"논리",first:"박스만 봐서는 안 보이는 칸을 읽는다.",titles:["","입문 제자","정식 제자","수제자"],color:"#7d8f86",
      about:"박스만 보지 않고 행과 열, 남은 후보까지 읽는다. 막히는 자리를 줄이는 길이다.",
      train:{n:"읽기 수련",rule:"박스만 봐서는 안 보이는 칸 다섯 개를 이어서 찾는다. 한 번까지 틀려도 된다.",kind:"deep",count:5,limit:180,miss:1},
      // 실전 판이 아니라 추론 자체를 본다: 숨은 싱글이 하나도 없어 후보를 좁혀야만 풀리는 장면
      goal:{n:"고급 국면 시험 통과",exam:{n:"고급 국면 시험",rule:"숨은 싱글이 없는 국면 세 번. 후보를 좁혀 하나만 남는 칸을 찾는다. 시간 제한은 없고, 한 번도 틀리면 안 된다.",kind:"naked",count:3,limit:9999,miss:0}},
      foe:"ferry", items:{2:"b_jade",3:"s_dark"}, cut:"circle"}
  };
  // 문파 단계: 수련 통과 횟수와 실전 목표 판 수가 둘 다 차야 오른다
  const DAN=[null,{tr:0,goal:0},{tr:1,goal:1},{tr:3,goal:3}];

  const FOES={
    oneArm:{n:"외팔 검객",mode:"race",place:"hall",lv:2,pace:.76,tempo:[.62,.95,1.55],sel:"sweep",seed:11,
      look:{beh:"turn",hat:"topknot",weapon:"sword",robe:"long",oneArm:1},
      kind:"추월전",
      win:"그보다 먼저, 틀린 칸 없이 끝낸다", reward1:"곧은 장검 · 나루의 검객 차림",
      rule:"같은 판을 동시에 푼다. 그보다 먼저, 틀린 칸 없이 끝내면 이긴다.",
      fact:"이 판 기준 시간의 76% 안에 끝낸다. 초반에 크게 앞서고, 마지막 3분의 1에서 눈에 띄게 느려진다.",
      point:"초반에 쫓아가려고 서두르면 틀린다. 그가 느려지는 후반까지 같은 속도를 지키면 따라잡힌다.",
      meet:"객잔 구석 자리. 한쪽 소매가 비어 있다. 젓가락을 내려놓고 판을 끌어당긴다.",
      line1:"한 판이면 된다.", lineWin:"…후반에 손이 무거워지는 걸 봤군.", lineLose:"다시 앉아도 좋다.",
      reward:"s_long"},
    blackHat:{n:"검은 삿갓",mode:"clean",place:"bank",lv:2,pace:1.15,tempo:[1,1,1],sel:"digit",seed:23,
      look:{beh:"reveal",hat:"black",weapon:"sword",robe:"layer"},
      kind:"정확성 비무",
      win:"제한 시간 안에, 제출 오답 없이 끝낸다", reward1:"면사 삿갓 · 검은 그림자 차림",
      rule:"제한 시간 안에, 제출한 답에 틀린 칸 없이 끝내면 이긴다. 틀린 숫자를 한 번도 놓지 않았다면 완승이다.",
      fact:"그는 숫자 하나를 정하면 그 숫자를 다 놓을 때까지 따라간다. 한 번도 틀리지 않는다. 시간은 넉넉히 준다(기준 시간의 1.15배).",
      point:"서두를 이유가 없는 비무다. 완승을 노린다면, 확신이 없는 칸은 메모로 두고 근거가 선 다음에 숫자를 놓는다. 판 도중에는 맞고 틀림을 알려주지 않는다.",
      meet:"강둑 버드나무 아래. 삿갓 그늘 때문에 얼굴이 보이지 않는다.",
      line1:"서두를 것 없다. 틀리지만 마라.", lineWin:"끝까지 갔군. 다음엔 손끝도 흔들리지 마라.", linePerfect:"흔들리지 않았다.", lineLose:"어디서 손이 떨렸는지 보고 와라.",
      reward:"h_veil"},
    ferry:{n:"나루의 주인",mode:"zone",place:"pier",lv:2,pace:.86,tempo:[.9,1,1.1],sel:"target",seed:37,order:[6,7,8,3,4,5,0,1,2],boss:1,
      look:{beh:"heavy",hat:"none",weapon:"blade",robe:"long",build:"big"},
      kind:"구역전",
      win:"구역 다섯을 먼저 채우고, 판 전체를 맞힌다", reward1:"붉은 안감 장포 · 강을 건넌 자 차림 · 지역 정복",
      rule:"3×3 구역을 먼저 다 채운 쪽이 그 구역을 갖는다. 아홉 중 다섯을 가지면 이긴다. 판 전체를 맞게 끝내야 인정된다.",
      fact:"나루의 주인은 강가의 세 구역부터 노린다. 판 전체는 기준 시간의 86% 안에 끝낸다.",
      point:"어느 구역부터 가져갈지는 직접 정한다. 제출한 답이 틀리면 그 자리에서 진다.",
      meet:"선착장 끝, 배를 묶는 말뚝에 걸터앉아 있다. 강을 건너려는 사람은 모두 그를 거친다.",
      line1:"강은 내 구역이다. 몇 칸이나 가져가 보겠나.", lineWin:"건너가라. 배는 내가 몬다.", lineLose:"오늘 배는 없다.",
      reward:"r_red"}
  };
  const MASTER={n:"객잔의 사부",look:{beh:"still",hat:"none",weapon:"none",robe:"long",build:"old"},
    meet:"객잔 뒷방. 찻물을 올려놓은 노인이 판 몇 장을 펼쳐 둔다.",
    line1:"판을 다 풀 필요는 없다. 지금 확정되는 한 칸만 찾아라."};

  // 장소: 지역 안의 행선지. 지도 위 위치(x,y: 0~1)는 장면 그림 위에 얹을 때 쓴다.
  const REGIONS={
    naru:{n:"나루터 객잔",sc:2,lv:2,lvN:"보통",
      intro:"강을 건너는 배는 하루 한 번 뜬다. 뱃사공은 나루의 주인에게 인정받은 사람만 태운다.",
      places:[
        {id:"hall",n:"객잔 마루",who:["oneArm","table"],x:.34,y:.6,desc:"등불 아래 탁자 몇 개. 혼자 판을 펼칠 수도, 구석의 외팔 검객에게 청할 수도 있다."},
        {id:"back",n:"객잔 뒷방",who:["master"],x:.42,y:.48,desc:"사부가 장면 몇 장으로 수련을 시킨다. 문파를 정하는 곳이다."},
        {id:"bank",n:"강둑",who:["blackHat"],x:.16,y:.72,desc:"버드나무 아래 평상. 검은 삿갓이 늘 같은 자리에 있다."},
        {id:"pier",n:"선착장",who:["ferry"],x:.72,y:.76,desc:"건너편으로 가는 배가 묶여 있다. 나루의 주인이 지키는 곳."}
      ],
      boss:"ferry", bossNeed:2,
      next:["bamboo","mount"]},
    bamboo:{n:"대나무 숲",sc:3,lv:3,lvN:"어려움",ready:false,
      offer:"새 초식을 배우는 곳. 박스만으로는 안 풀리는 판이 많아진다.",
      gain:"얻는 것: 읽기 수련 심화, 죽립", diff:"난이도: 어려움",
      places:[{id:"grove",n:"죽림 사범의 거처",who:[]},{id:"stream",n:"계곡",who:[]},{id:"shrine",n:"사당",who:[]}]},
    mount:{n:"산길",sc:4,lv:2,lvN:"보통~어려움",ready:false,
      offer:"새 상대와 새 옷이 있는 길. 쫓는 자와 쌍검을 쓰는 자가 산다.",
      gain:"얻는 것: 쌍검객과의 비무, 어깨 겉옷", diff:"난이도: 보통에서 어려움으로",
      places:[{id:"pass",n:"고갯마루",who:[]},{id:"hut",n:"산막",who:[]},{id:"cliff",n:"벼랑길",who:[]}]}
  };
  return {RANKS,ngTxt,ITEMS,SLOTS,START,SCHOOLS,DAN,FOES,MASTER,REGIONS};
})();
