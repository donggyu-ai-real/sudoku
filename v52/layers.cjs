const fs=require('fs')
const ids=['h_torn','h_black','h_veil','h_bamboo','r_short','r_long','r_red','r_layer','s_iron','s_long','s_twin','s_dark','b_none','b_sash','b_knot','b_jade']
const block=(d,fill,s='#171417',w=5)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"/>'
const line=(d,col='#c7ac82',w=4)=>block(d,'none',col,w)
const colors=['#5f5347','#222329','#353336','#876342','#57524c','#373638','#712f29','#696359','#5a4f48','#91806a','#5f4f43','#211f21','#4a433e','#993e32','#e4d5bb','#749287']
ids.forEach((id,j)=>{
 const k=j%4,group=j>>2,c=colors[j]
 let a=''
 if(!group){
 a=block('M233 255 Q348 128 455 32 Q468 0 503 12 L575 32 Q709 33 845 88 Q578 110 233 255Z',c)
 for(let i=0;i<23;i++)a+=line('M'+(456+i*3)+' 36 L'+(245+i*26)+' '+(242-i*10+i*i*.145),'#bcac8b55',3)
 a+=line('M239 252 Q548 115 839 89',k===3?'#e0b579':'#90836d',8)
 if(k===2)a+=block('M278 230Q534 117 752 99L779 490 706 461 678 510 580 473 475 497 356 440Z','#17151be6')+line('M309 237L347 415M646 133L679 498M694 122L732 444','#85786e',2)
 if(k===3)a+=line('M376 116Q550 65 679 58','#772922',15)
 }else if(group===1){
 a=block(k===3?'M300 353L450 264 622 268 767 351 818 568 677 510 576 488 437 533 269 562Z':k===0?'M311 347L455 260 594 261 727 342 771 573 694 586 678 848 320 858 342 594 249 559Z':'M352 599L693 613Q681 853 765 1065L821 1238 645 1162 514 1242 420 1170 190 1226Q305 992 352 599Z',c)
 if(k===3)a+=line('M294 486L438 453 565 403 787 483M300 516L460 490 573 443 794 516','#b7a284',10)
 if(k===1||k===2)a+=block('M360 615L686 625 557 914 523 1221 422 1143 239 1184 339 862Z','#29292bee')+line('M420 687L327 1098M538 738L454 1124M644 748L731 1084','#aba69555',9)
 }else if(group===2){
 for(let x=0;x<(k===2?2:1);x++)a+='<g transform="translate('+x*54+' 0) rotate('+(k===2&&x?-9:0)+' 399 626)">'+block('M332 727L361 739 193 1263 153 1247Z',c)+line('M337 739L169 1243','#cfb687',4)+line('M155 1232L198 1248M310 776L357 790',k===3?'#ba4936':'#dbc999',14)+(k===1?line('M315 803L241 928 219 1003','#a04739',16):'')+'</g>'
 }else{
 if(k<2)a=block('M346 613Q533 553 682 609L682 660Q522 604 346 670Z',c)+line('M357 656Q494 596 673 641','#e1be92',5)
 if(k===1)a+=block('M474 633Q322 728 68 686L140 731 108 752Q339 771 498 661Z','#863024')
 if(k>=2)a+=line('M421 640L450 715 418 770 388 713Z M419 761L410 886M432 761L456 887',c,14)+(k===3?block('M419 698a50 50 0 1 0 1 0l1 24a25 25 0 1 1-1 0Z',c):'')
 }
 const svg=(body,box='0 0 1024 1536')=>'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536" viewBox="'+box+'">'+body+'</svg>'
 const put=(path,s)=>fs.writeFileSync('assets/'+path+'.svg',s)
 if(k)put('wear/'+['hat','robe','sword','belt'][group]+'-'+id+'-idle',svg(a))
 const box=['160 -240 750 900','100 180 820 1140','-95 545 860 850','60 250 820 960'][group]
 put('item/'+id,svg(a,box).replace('width="1024" height="1536"','width="256" height="256"'))
})
