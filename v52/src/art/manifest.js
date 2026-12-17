/* 원화 목록과 배치 규격. GPT 그림은 이 표의 파일 이름·비율·좌표에 맞춰 만든다.
   좌표는 모두 그림 안의 비율(0~1). x는 왼쪽→오른쪽, y는 위→아래.
   - rect:[x0,y0,x1,y1]  장소를 누르는 영역
   - foot:[x,y], h       인물이 서는 발끝 위치와 키(그림 높이에 대한 비율)
   그림이 없거나 못 읽으면 코드 그림(INK)을 쓴다. 이 표는 그림이 있을 때만 쓰인다. */
var ART_MANIFEST={
  version:1,
  base:"assets/",
  region:{
    naru:{
      // 모바일 세로 4:5 (1080×1350). 장면 칸 높이를 이 비율에 맞춘다(390px 폭이면 487px). 위 20%는 지역 이름이 덮으니 하늘로 비워 둔다.
      m:{size:[1080,1350], layers:["sky","ridge","inn","inn-glow","river","pier","front"], file:"region/naru/m-{layer}.webp",
        spots:{
          back:{rect:[.06,.22,.34,.34], label:[.20,.22]},
          hall:{rect:[.06,.35,.50,.56], label:[.30,.37]},
          bank:{rect:[.60,.45,.96,.62], label:[.78,.45]},
          pier:{rect:[.38,.68,.90,.92], label:[.64,.68]},
          fork:{rect:[.60,.24,.96,.36], label:[.78,.24]}
        },
        // 발끝 좌표는 GPT 모바일 배경(m-sky) 1차 시안에 맞춘 값
        cast:{ master:{at:"back",foot:[.25,.30],h:.09}, oneArm:{at:"hall",foot:[.38,.61],h:.13},
               blackHat:{at:"bank",foot:[.80,.57],h:.12}, ferry:{at:"pier",foot:[.59,.86],h:.16}, me:{foot:[.20,.92],h:.24} },
        // v52-c 손님 자리 (객잔 마루 앞, 최대 셋). 손님 원화 fig/v_{id}-{pose}.webp 가 없으면 코드 그림
        guests:[{foot:[.52,.665],h:.12},{foot:[.645,.672],h:.12},{foot:[.24,.64],h:.12}] },
      // PC 가로 16:9 (2560×1440). 오른쪽 34%는 정보 패널이 덮는다. 장소와 인물은 왼쪽 66% 안에.
      w:{size:[2560,1440], layers:["sky","ridge","inn","inn-glow","river","pier","front"], file:"region/naru/w-{layer}.webp", panel:.34,
        spots:{
          back:{rect:[.093,.16,.244,.298], label:[.16,.147]},
          hall:{rect:[.12,.36,.36,.60], label:[.245,.354]},
          bank:{rect:[.40,.48,.58,.66], label:[.49,.48]},
          pier:{rect:[.295,.738,.57,.922], label:[.405,.655]},
          fork:{rect:[.46,.18,.64,.34], label:[.56,.216]}
        },
        cast:{ master:{at:"back",foot:[.175,.268],h:.09}, oneArm:{at:"hall",foot:[.31,.633],h:.14},
               blackHat:{at:"bank",foot:[.53,.69],h:.13}, ferry:{at:"pier",foot:[.412,.832],h:.17}, me:{foot:[.15,.966],h:.26} },
        guests:[{foot:[.215,.69],h:.13},{foot:[.335,.712],h:.13},{foot:[.265,.738],h:.13}] }
    }
  },
  // 인물 전신: 1024×1536 투명 PNG, 발끝이 (512,1480). 오른쪽을 보게 그린다(상대는 좌우 반전해서 쓴다).
  fig:{file:"fig/{who}-{pose}.webp", size:[1024,1536], foot:[.5,.964], poses:["idle","face","win","lose"],
       who:["me","oneArm","blackHat","ferry","master"]},
  // 주인공 옷: fig/me-{pose}.png 와 같은 캔버스·같은 기준점. 없으면 맨몸 위에 그 부위만 빠진다.
  wear:{on:false, file:"wear/{slot}-{id}-{pose}.svg", order:["robe","belt","sword","hat"]},
  place:{file:"place/{id}.webp", size:[1080,720]},
  item:{file:"item/{id}.svg", size:[256,256]},
  fork:{file:"fork/{id}.webp", size:[1200,800]}
};
