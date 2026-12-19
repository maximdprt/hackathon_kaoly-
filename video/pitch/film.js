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
for(const n of [0,2,4])sources['app'+n]='shots/app-step'+n+'.png'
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
// Capture dans un navigateur + curseur qui vient cliquer (X, Y) au temps tc, puis halo cyan sur la zone R
function clickShot(name,x,y,w,sx,sy,sw,sh,z,X,Y,tc,R=null,from=[260,180]){
 browser(name,x,y,w,sx,sy,sw,sh,z,0,R?()=>hilite(R[0],R[1],R[2],R[3],sx,sy,sw,w,appear(tc+.25,.7)):null)
 const k=w/sw*z,px=x+(X-sx-sw/2)*k,py=y+(Y-sy-sh/2)*k,m=smooth((t-tc+1.1)/1)
 if(t<tc+2.4)cursor(px+from[0]*(1-m),py+from[1]*(1-m),(t-tc)*1.6)
}
// Callout : gros chiffre + libellé, entrée par la gauche
function callout(x,y,big,label,sub,col,delay,size=132){
 const u=appear(delay,.7);if(u<=0)return
 c.save();c.globalAlpha*=u;group(x-40*(1-u),y,1,0,()=>{box(-6,-120,8,250,4,col);type(big,18,-40,size,col,720,760,'left');type(label,22,62,40,white,700,620,'left',0);if(sub)type(sub,22,112,28,'#BFD0F8',700,520,'left',0)});c.restore()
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
 else if(b<84)agents()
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

// 3 · Les chiffres, cliqués dans l'app (10,2 → 14,4 s)
function numbers(){
 const T=b-17;bg()
 const i=T<2.3?0:T<4.6?1:2;t=T-i*2.3
 c.save();c.globalAlpha=.9;type('Brévane’s own data, in the app',960,70,34,'#BFD0F8',1600,560,'center',0);c.restore()
 const e=ease(t/.5)
 c.save();c.globalAlpha*=e
 if(i===0){clickShot('dash',1250,560,900,1400,20,760,760,1,1700,255,.9,[1440,200,480,110])
  callout(120,540,DATA.unbilled,'never invoiced',DATA.unbilledJobs+' jobs done',heat,1.3)}
 else if(i===1){clickShot('devis',1270,560,1100,820,230,1340,700,1,1950,520,.9,[1720,405,395,265])
  callout(120,540,DATA.quoteFast+'→'+DATA.quoteSlow,'quotes signed when late',DATA.quotesLate+' quotes sent after 2 days',heat,1.3,110)}
 else{clickShot('dash',1270,560,1100,780,880,1060,470,1,1270,1160,.9,[1145,1095,265,205])
  callout(120,540,DATA.warranties,'warranty claims missed',DATA.warrantyEur+' of parts paid by Brévane',heat,1.3)}
 c.restore()
}

// 4 · BRÉVANE Sentinel, la V2 de Brévane : la vitrine de l'app, étapes cliquées (14,4 → 19,2 s)
function built(){
 t=b-24;bg(true)
 mark(700,110,.62,appear(0,.8),appear(.5,.6))
 rise('= the V2 of Brévane',1340,110,52,blue,.6,800,680,'left',0)
 const step=t<2.9?0:t<5.6?2:4,img='app'+step,z=1+.012*t,u=ease((t-.3)/1)
 c.save();c.globalAlpha*=u
 const W=1440,sx=100,sy=200,sw=1960,sh=1060
 browser(img,960,680+60*(1-u),W,sx,sy,sw,sh,z)
 // clics : étape 3 (bon dicté ou photo) puis étape 5 (messages automatiques)
 const k=W/sw*z,P=(X,Y)=>[960+(X-sx-sw/2)*k,680+(Y-sy-sh/2)*k]
 if(t<2.9){const [px,py]=P(615,953),m=smooth((t-1.3)/1);cursor(px+300*(1-m),py-120*(1-m),(t-2.4)*1.6)}
 else if(t<5.6){const [px,py]=P(659,1050),m=smooth((t-4)/1);const [qx,qy]=P(615,770);cursor(qx+(px-qx)*m,qy+(py-qy)*m,(t-5.1)*1.6)}
 else{const [px,py]=P(659,1050);cursor(px,py,0)}
 c.restore()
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
 clickShot('devis',960,700+80*(1-u),1320,360,330,1800,900,z,680,760,1.8,[370,880,1780,310])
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

// 9 · Les 6 agents : chacun avec l'écran où il agit (40,8 → 50,4 s)
function agents(){
 const T=b-68;bg()
 const A=[['Voice report','30 s of voice → report + invoice'],['Billing','every finished job → an invoice'],['Warranties','claims prepared before the deadline'],
  ['Quotes','drafted at the visit, sent in 1 click'],['Parts','the right part, before the visit'],['Customer service','arrival SMS, fewer calls']]
 const D=16/6,i=Math.min(5,Math.floor(T/D));t=T-i*D
 c.save();t=T;rise('6 AI agents',120,110,76,white,0,900,760,'left');c.restore()
 A.forEach(([n,d],j)=>{const y=250+j*125,on=j===i,seen=j<=i
  c.save();c.globalAlpha=seen?(on?1:.45):.18
  box(100,y-50,620,104,18,on?'#13294A':'#0F2240');if(on){c.strokeStyle=cyan;c.lineWidth=3;path(100,y-50,620,104,18);c.stroke()}
  dot(150,y,24,on?'#0E7490':'#33465E');type(String(j+1),150,y-2,26,white,40,760)
  type(n,190,y-18,34,white,500,700,'left',0);type(d,190,y+24,24,'#BFD0F8',500,520,'left',0);c.restore()})
 t=T-i*D;const e=ease(t/.5)
 c.save();c.globalAlpha*=e
 if(i===0){phone('step2',1300,560,860,-.03);const k=t%1;c.strokeStyle='rgba(34,211,238,'+(1-k)*.9+')';c.lineWidth=4;c.beginPath();c.arc(1314,520,40+k*60,0,PI*2);c.stroke()}
 else if(i===1)clickShot('dash',1320,580,1060,780,880,1060,470,1,1040,1328,.9,[805,1120,265,180])
 else if(i===2)clickShot('dash',1320,580,1060,780,880,1060,470,1,1380,1328,.9,[1145,1095,265,205])
 else if(i===3)clickShot('devis',1320,580,1060,360,330,1800,900,1,680,760,.9,[370,880,1780,310])
 else if(i===4)phone('step3',1300,560,860,.03)
 else phone('step4',1300,560,860,-.02)
 c.restore()
 c.save();t=T;rise('They prepare. People decide.',1300,1020,40,cyan,14,1100,620,'center',0);c.restore()
}

// 10 · Chaque client a son score et sa fiche (47,4 → 52,8 s)
function scoring(){
 t=b-84;bg(true)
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
