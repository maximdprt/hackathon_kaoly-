// Film d'ouverture du pitch, v3 : BRÉVANE (ce qu'ils font) → la fuite d'argent → les chiffres → BRÉVANE Sentinel
// (la V2 de Brévane) → démo de l'app et des 6 agents → fin sur la marque et la question qui ouvre le business plan.
// 60 s, 1 800 images, 100 temps à 100 bpm (b = numéro d'image / 18). Rendu : node render.cjs (voir NOTE.md).
// Chiffres : base Brévane au 1er décembre 2026 (mêmes requêtes que l'app et /pitch, détail dans docs/business-plan.md § 1.1).
const DATA={unbilledJobs:'1,859',unbilled:'€398k',quoteFast:'42%',quoteSlow:'32%',quotesLate:'1,940',warranties:'158',warrantyEur:'€36k',
 techs:'62',clients:'5,381',people:'150'}
const c=canvas.getContext('2d',{alpha:false}),imgs={}
const navy='#0B2240',ink='#0C1A2B',blue='#1A4FD6',ice='#EAF0FE',cyan='#22D3EE',aiInk='#0E7490',heat='#F97316',white='#FFFFFF',green='#0B6E4F',muted='#5B6B7F',line='#DCE2E8'
const art='../../web/public/illustrations/'
const sources={logo:'../../web/app/icon.svg',hero:art+'hero-brevane.png',room:art+'chambre-froide.png',van:art+'camion-frigorifique.png',fridge:art+'vitrine.png',kitchen:art+'2.5d/cuisine.webp',workshop:art+'2.5d/atelier.webp'}
for(const n of 'dash agents clients devis'.split(' '))sources[n]='shots/'+n+'.png'
for(const n of 'step0 step1 step2 step3 step4'.split(' '))sources['ph-'+n]='shots/phone-'+n+'.png'
const ready=Promise.all([...Object.keys(sources).map(async k=>{const im=imgs[k]=new Image();im.src=sources[k];await im.decode()}),
 document.fonts.load('750 120px Display'),document.fonts.load('550 52px Body')])
const {PI,sin,cos}=Math,cl=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-cl(x))**4,smooth=x=>cl(x)**2*(3-2*cl(x))
let b,t
const camera=(s,x=960,y=540)=>{c.translate(x,y);c.scale(s,s);c.translate(-x,-y)}
function group(x,y,s,r,fn){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()}
function path(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function box(x,y,w,h,r,col){path(x,y,w,h,r);c.fillStyle=col;c.fill()}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill()}
function glow(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function type(str,x,y,size,color=white,width=1700,wt=740,align='center',ls=null){
 c.font=wt+' '+size+'px '+(wt>=680?'Display':'Body')
 c.letterSpacing=(ls??-size*(wt>=680?.045:.02))+'px';c.textAlign=align;c.textBaseline='alphabetic'
 c.fillStyle=color;c.fillText(str,x,y+size*.33,width)
}
// Texte qui monte depuis un masque, à partir du temps `delay` (en temps musicaux depuis le début de la scène)
function rise(str,x,y,size,col,delay=0,w=1660,wt=740,align='center',ls=null){
 const u=ease((t-delay+.12)/.9);if(u<=0)return
 c.save();c.globalAlpha*=Math.min(1,u*2);c.beginPath();c.rect(0,y-size*1.1,1920,size*1.7);c.clip()
 type(str,x,y+size*.83*(1-u),size,col,w,wt,align,ls);c.restore()
}
const appear=(delay,dur=.8)=>ease((t-delay)/dur)
function shadow(fn,a='55'){c.save();c.shadowColor='#071C3E'+a;c.shadowBlur=60;c.shadowOffsetY=26;fn();c.restore()}
function bg(light=false){
 box(0,0,1920,1080,0,light?'#F6F8FA':ink)
 glow(410+270*sin(b*.13),230,1300,light?'#BFD0F889':'#14335CE0')
 glow(1490,780+200*cos(b*.25),980,light?'#A4E2EC60':'#1A4FD63C')
}
// Image posée au centre (x, y), largeur w, avec entrée en fondu et léger rebond
function pic(name,x,y,w,u=1,r=0){
 if(u<=0)return
 const im=imgs[name],h=w*im.height/im.width
 c.save();c.globalAlpha*=cl(u*1.6);group(x,y+40*(1-u),.86+.14*u,r,()=>c.drawImage(im,-w/2,-h/2,w,h));c.restore()
}
// Marque : logo, BRÉVANE en capitales, « Sentinel » en petit en bas à droite
function mark(x,y,s,alpha=1,sub=1){
 c.save();c.globalAlpha*=alpha
 group(x,y,s,0,()=>{
  c.save();c.globalCompositeOperation='multiply';c.drawImage(imgs.logo,-330,-80,160,160);c.restore()
  type('BRÉVANE',-140,-8,118,navy,820,760,'left',10)
  c.globalAlpha*=sub
  type('Sentinel',548,78,46,aiInk,400,700,'right',1)
 })
 c.restore()
}
// Fenêtre de navigateur montrant une zone (sx, sy, sw, sh) d'une capture 2160 × 1350
function browser(name,x,y,w,sx,sy,sw,sh,s=1,r=0,extra=null){
 const h=w*sh/sw
 group(x,y,s,r,()=>{
  shadow(()=>box(-w/2,-h/2-34,w,h+34,16,white))
  c.save();path(-w/2,-h/2-34,w,h+34,16);c.clip()
  box(-w/2,-h/2-34,w,34,0,'#DCE2E8')
  for(let i=0;i<3;i++)dot(-w/2+20+i*15,-h/2-17,4.5,'#8D99A8')
  c.drawImage(imgs[name],sx,sy,sw,sh,-w/2,-h/2,w,h)
  c.restore()
  HH=h;if(extra)extra()
 })
 return h
}
// Rectangle (X, Y, W, H) de la capture → repère local de la fenêtre browser()
function hilite(X,Y,W,H,sx,sy,sw,w,p){if(p<=0)return;const k=w/sw;c.save();c.strokeStyle=cyan;c.lineWidth=4;c.setLineDash([2*(W+H)*k*p,9000]);path(-w/2+(X-sx)*k,-HH/2+(Y-sy)*k,W*k,H*k,12);c.stroke();c.restore()}
let HH=0
function phone(name,x,y,h,r=0,a=1){
 const im=imgs['ph-'+name],w=h*im.width/im.height
 c.save();c.globalAlpha*=a;group(x,y,1,r,()=>{shadow(()=>box(-w/2+8,-h/2+8,w-16,h-16,w*.13,ink),'66');c.drawImage(im,-w/2,-h/2,w,h)});c.restore()
}
function cursor(x,y,press){
 group(x,y,1-.18*sin(cl(press)*PI),0,()=>{
  if(press>0&&press<1){c.beginPath();c.arc(0,0,6+60*press,0,2*PI);c.strokeStyle='rgba(6,182,212,'+(1-press)+')';c.lineWidth=3;c.stroke()}
  c.fillStyle=ink;c.strokeStyle=white;c.lineWidth=1.8
  const p=new Path2D('M0 0 L3 30 L11 22 L18 33 L24 30 L17 19 L29 18 Z');c.fill(p);c.stroke(p)
 })
}
function wave(x,y,width,col){
 for(let i=0;i<80;i++){
  const a=i/79,h=4+Math.pow(sin(PI*a),2)*(.54+.46*sin(i*.36+b*3))*(54+40*sin(i*1.15-b*5))
  box(x+(a-.5)*width,y-h/2,6,h,3,col)
 }
}
function pill(x,y,w,label,col,fill,u=1,size=34,dotCol=null){
 if(u<=0)return
 c.save();c.globalAlpha*=cl(u*1.5);group(x+30*(1-u),y,1,0,()=>{
  shadow(()=>box(-w/2,-38,w,76,38,fill),'22')
  if(dotCol)dot(-w/2+40,0,10,dotCol)
  type(label,dotCol?-w/2+66:0,-2,size,col,w-80,600,dotCol?'left':'center',0)
 });c.restore()
}
function draw(frame){
 b=frame/18
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.letterSpacing='0px'
 scene()
}

// ── Les scènes ─────────────────────────────────────────────
function scene(){
 if(b<10)brevane()
 else if(b<17)leak()
 else if(b<24)numbers()
 else if(b<32)built()
 else if(b<42)flow()
 else if(b<54)techApp()
 else if(b<63)quotes()
 else if(b<68)approve()
 else if(b<79)agents()
 else if(b<88)scoring()
 else end()
}

// 1 · Ce que fait Brévane (0 → 6 s)
function brevane(){
 t=b;bg(true)
 camera(1+.012*t)
 rise('BRÉVANE',960,190,150,navy,0,1600,760,'center',16)
 rise('Commercial refrigeration for food businesses',960,322,52,muted,.5,1600,520)
 const items=[['room','Cold rooms',520],['van',DATA.techs+' technicians on the road',960],['fridge','Fridges & kitchens',1400]]
 items.forEach(([n,l,x],i)=>{const u=appear(1.4+i*.7,1);pic(n,x,640,n==='van'?470:380,u);c.save();c.globalAlpha*=cl(u*1.5);type(l,x,870,38,navy,420,600,'center',0);c.restore()})
 rise(DATA.people+' people  ·  Paris + Lyon  ·  '+DATA.clients+' clients',960,980,44,blue,6,1600,620,'center',0)
}

// 2 · La fuite d'argent, modélisée (6 → 10,2 s)
function leak(){
 t=b-10;bg()
 rise('Between the van and the bank,',960,150,78,white,0,1700,700)
 rise('the money leaks.',960,250,78,heat,.4,1700,700)
 const nodes=[['Job done',290],['Report',750],['Quote · Invoice',1210],['Paid',1640]],Y=560
 const run=smooth(t/2.2)
 box(290,Y-5,(1640-290)*run,10,5,'#33465E')
 // flux d'euros le long de la chaîne
 for(let i=0;i<26;i++){const p=((i/26+t*.12)%1),x=290+(1640-290)*p;if(x<290+(1640-290)*run){const lost=[520,980,1425].some(g=>x>g-10)&&p>.25;c.globalAlpha=lost?.35:1;dot(x,Y,7,lost?heat:cyan);c.globalAlpha=1}}
 nodes.forEach(([l,x],i)=>{const u=appear(.25+i*.35,.7);if(u<=0)return
  c.save();c.globalAlpha*=u;shadow(()=>dot(x,Y,58*(.7+.3*u),white),'33')
  if(i===0)c.drawImage(imgs.van,x-48,Y-34,96,60)
  else type(['','≡','€','✓'][i],x,Y-4,i===1?62:54,i===3?green:navy,100,700)
  type(l,x,Y+108,34,ice,380,600,'center',0);c.restore()})
 const gaps=[[520,'paper report,','typed weeks later'],[980,'quote sent','too late'],[1425,'warranty','never claimed']]
 gaps.forEach(([x,a,bb],i)=>{const u=appear(1.6+i*.6,.6);if(u<=0)return
  for(let k=0;k<5;k++){const f=((t*.9+k*.2)%1);c.globalAlpha=u*(1-f);dot(x+8*sin(k*3),Y+30+f*190,9-4*f,heat)}
  c.globalAlpha=u;type(a,x,Y+290,32,heat,320,600,'center',0);type(bb,x,Y+330,32,heat,320,600,'center',0);c.globalAlpha=1})
}

// 3 · Les chiffres (10,2 → 14,4 s)
function numbers(){
 t=b-17;bg()
 rise('Brévane’s own data',960,150,48,'#BFD0F8',0,1600,560,'center',0)
 const k=[[DATA.unbilled,'never invoiced',DATA.unbilledJobs+' jobs: the report never reached the office'],
  [DATA.quoteFast+' → '+DATA.quoteSlow,'quotes signed when sent late',DATA.quotesLate+' quotes sent after 2 days'],
  [DATA.warranties,'warranty claims missed',DATA.warrantyEur+' of parts paid by Brévane']]
 k.forEach(([v,l,why],i)=>{const x=340+i*620,d=.3+i*1.6,u=appear(d,.7);if(u<=0)return
  c.save();c.globalAlpha*=u;box(x-250,330,500*u,5,2,heat)
  type(v,x,470+30*(1-u),i===1?118:150,heat,560,760,'center');type(l,x,620,40,white,540,620,'center',0)
  c.globalAlpha*=appear(d+.6,.7);type(why,x,700,28,'#BFD0F8',540,520,'center',0);c.restore()})
}

// 4 · BRÉVANE Sentinel, la V2 de Brévane (14,4 → 19,2 s)
function built(){
 t=b-24;bg(true)
 rise('So we built',960,260,56,muted,0,1400,520,'center',0)
 const u=appear(.7,1.2),pulse=.5+.5*sin(t*3)
 glow(960,520,520*u,'#22D3EE40')
 mark(1020,520,1.15*(.9+.1*u),u,appear(1.8,.8))
 rise('The V2 of Brévane.',960,760,72,navy,2.6,1600,720)
 rise('Same company, same people. A new nervous system.',960,860,40,blue,3.6,1600,560,'center',0)
}

// 5 · Ce que fait Sentinel : photo, voix, texte → tout le reste (19,2 → 25,2 s)
function flow(){
 t=b-32;bg(true)
 rise('The technician sends a photo, a voice note or a text.',960,120,50,navy,0,1800,650,'center',0)
 const ins=[['Photo',360],['Voice note',540],['Transcript',720]]
 ins.forEach(([l,y],i)=>pill(330,y,300,l,navy,white,appear(.4+i*.3),34,blue))
 // cœur : le logo qui pulse en cyan
 const cu=appear(1,.8);glow(960,540,300*cu,'#22D3EE55')
 c.save();c.globalAlpha*=cu;shadow(()=>dot(960,540,128,white),'33');c.globalCompositeOperation='multiply';c.drawImage(imgs.logo,890,470,140,140);c.restore()
 c.save();c.globalAlpha*=cu;type('AI agents',960,700,34,aiInk,300,700,'center',0);c.restore()
 const outs=['Complete job report','Quote pre-filled, ready to send','Client scoring','Client file always up to date','Invoice the same day']
 // liaisons animées
 c.save();c.strokeStyle='#9FB3C8';c.lineWidth=2;c.setLineDash([6,10]);c.lineDashOffset=-t*30
 ins.forEach(([,y])=>{c.globalAlpha=cu;c.beginPath();c.moveTo(480,y);c.bezierCurveTo(700,y,720,540,830,540);c.stroke()})
 outs.forEach((_,i)=>{const y=300+i*120,u=appear(1.8+i*.5,.6);c.globalAlpha=u;c.beginPath();c.moveTo(1090,540);c.bezierCurveTo(1200,540,1220,y,1290,y);c.stroke()})
 c.restore()
 outs.forEach((l,i)=>pill(1560,300+i*120,520,l,ink,white,appear(1.8+i*.5,.6),32,cyan))
 rise('Never forget a quote, a client or an invoice again.',960,1000,46,blue,5.2,1800,650,'center',0)
}

// 6 · L'app du technicien (25,2 → 32,4 s)
function techApp(){
 t=b-42;bg()
 const first=b<48,lt=first?t:t-6
 const enter=1-ease(lt/1.2)
 phone(first?'step2':'step0',600+enter*-300,560,900,-.04+.02*sin(t*.6),1-enter*.6)
 if(first){
  const k=t%1;c.strokeStyle='rgba(34,211,238,'+(1-k)*.9+')';c.lineWidth=4;c.beginPath();c.arc(616,480,(40+k*60),0,PI*2);c.stroke()
 }
 const T=t;t=lt
 rise(first?'The technician talks for 30 seconds.':'His day, his clients, his machines.',1330,380,62,white,.1,1000,700)
 rise(first?'The report fills itself.':'In his pocket. No PC needed.',1330,480,62,cyan,.6,1000,700)
 if(first)wave(1330,680,700,cyan)
 else{rise('Repeat breakdowns flagged before he arrives.',1330,640,38,ice,1.2,1000,560,'center',0)}
 t=T
}

// 7 · Devis pré-remplis, prêts à partir (32,4 → 37,8 s)
function quotes(){
 t=b-54;bg(true)
 rise('Quotes pre-filled at the visit.',960,120,76,navy)
 rise('Ready to send in one click.',960,215,76,blue,.5)
 const u=ease(t/1.2),z=1+.03*t
 c.save();c.globalAlpha*=u
 browser('devis',960,700+80*(1-u),1320,360,330,1800,900,z,0,()=>hilite(370,880,1780,310,360,330,1800,1320,appear(2,1.2)))
 c.restore()

}

// 8 · Le bureau valide d'un clic (37,8 → 40,8 s)
function approve(){
 t=b-63;bg(true)
 rise('The office approves in one click.',960,120,76,navy)
 const z=1.05+.04*t
 const W=1280,sx=430,sy=760,sw=1500,sh=650
 browser('agents',960,620,W,sx,sy,sw,sh,z)
 const k=W/sw*z,bx=960+(665-sx-sw/2)*k,by=620+(1120-sy-sh/2)*k
 const m=smooth((t-.5)/1.6)
 cursor(bx+260*(1-m),by+160*(1-m),(t-2.3)*1.6)
}

// 9 · Les 6 agents (40,8 → 47,4 s)
function agents(){
 t=b-68;bg()
 c.save();c.globalAlpha=.1;c.drawImage(imgs.kitchen,1150,360,900,750);c.restore()
 rise('6 AI agents. One per real problem.',960,120,72,white)
 const A=[['Voice report','30 s of voice → report, invoice, summary'],['Billing','every finished job becomes an invoice'],['Warranties','claims prepared before the deadline'],
  ['Quotes','drafted at the visit, sent in one click'],['Parts','the right part, before the visit'],['Customer service','arrival SMS, fewer calls to the office']]
 A.forEach(([n,d],i)=>{const col=i%3,row=Math.floor(i/3),x=330+col*630,y=380+row*290,u=appear(.6+i*.75,.7);if(u<=0)return
  c.save();c.globalAlpha*=u;group(x,y+30*(1-u),1,0,()=>{
   box(-280,-110,560,220,22,'#13294A');c.strokeStyle='#22D3EE55';c.lineWidth=2;path(-280,-110,560,220,22);c.stroke()
   dot(-215,-48,34,'#0E7490');type(String(i+1),-215,-50,36,white,60,760)
   type(n,-162,-50,44,white,420,700,'left',0)
   type(d,-246,40,29,'#BFD0F8',500,520,'left',0)
  });c.restore()})
 rise('They prepare. People decide. Nobody is replaced.',960,1000,44,cyan,5.4,1800,620,'center',0)
}

// 10 · Chaque client a son score et sa fiche (47,4 → 52,8 s)
function scoring(){
 t=b-79;bg(true)
 rise('Every client scored.',960,120,76,navy)
 rise('Every file complete.',960,215,76,blue,.5)
 const u=ease(t/1.2),z=1+.025*t
 c.save();c.globalAlpha*=u
 browser('clients',960,680+80*(1-u),1480,440,700,1720,650,z,0,()=>hilite(1585,780,180,560,440,700,1720,1480,appear(1.8,1.2)))
 c.restore()
}

// 11 · Fin : la marque, puis l'ouverture vers le business plan (52,8 → 60 s)
function end(){
 t=b-88;bg(true)
 const u=appear(0,1.6)
 glow(960,470,600*u,'#22D3EE33')
 mark(1020,470-60*smooth((t-4)/1.5),1.35*(.9+.1*u),u,appear(1.2,.9))
 rise('Every intervention, billed.',960,650,58,blue,2,1600,650,'center',0)
 rise('Great. But what does it really change for Brévane?',960,900,54,navy,5.2,1800,700,'center',0)
 if(t>11)box(0,0,1920,1080,0,'rgba(246,248,250,'+cl((t-11)/1)+')')
}
