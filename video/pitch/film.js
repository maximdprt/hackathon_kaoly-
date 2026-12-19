const c=canvas.getContext('2d',{alpha:false}),imgs={}
const navy='#0B2240',ink='#0C1A2B',blue='#1A4FD6',ice='#EAF0FE',cyan='#22D3EE',heat='#F97316',white='#FFFFFF',green='#0B6E4F'
const sources={logo:'../../web/app/icon.svg',hero:'../../web/public/illustrations/hero-brevane.png'}
for(let name of 'tech-dictee tech-apercu tech-garantie tech-devis agents-1440 cockpit-1440 cash-1440 demo-bon-1440'.split(' '))sources[name]='../../docs/screens/'+name+'.png'
const ready=Promise.all([...Object.keys(sources).map(async k=>{
 let im=imgs[k]=new Image();im.src=sources[k];await im.decode()
}),document.fonts.load('750 120px Display'),document.fonts.load('550 52px Body')])
const {PI,sin,cos,exp}=Math,cl=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-cl(x))**4,smooth=x=>cl(x)**2*(3-2*cl(x))
let b,t
const camera=(s,x=960,y=540)=>{c.translate(x,y);c.scale(s,s);c.translate(-x,-y)}
function group(x,y,s,r,fn){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);fn();c.restore()}
function path(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function box(x,y,w,h,r,col){path(x,y,w,h,r);c.fillStyle=col;c.fill()}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill()}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function type(str,x,y,size,color=white,width=1700,wt=740,align='center'){
 c.font=wt+' '+size+'px '+(wt>=680?'Display':'Body')
 c.letterSpacing=-size*(wt>=680?.052:.028)+'px';c.textAlign=align;c.textBaseline='alphabetic'
 c.fillStyle=color;c.fillText(str,x,y+size*.33,width)
}
function rise(str,x,y,size,col,delay=0,w=1660,wt=740,align='center'){
 const u=ease((t-delay+.12)/.98)
 c.save();c.globalAlpha*=Math.min(1,u*2);c.beginPath();c.rect(0,y-size,1920,size*1.6);c.clip()
 type(str,x,y+size*.83*(1-u),size,col,w,wt,align);c.restore()
}
function shadow(fn){c.save();c.shadowColor='#071C3E55';c.shadowBlur=65;c.shadowOffsetY=28;fn();c.restore()}
function bg(light=false){
 box(0,0,1920,1080,0,light?'#F6F8FA':ink)
 glow(410+270*sin(b*.13),230,1300,light?'#BFD0F889':'#14335CE0')
 glow(1490,780+200*cos(b*.25),980,light?'#A4E2EC60':'#1A4FD63C')
}
function loop(x,y,w,h,time,alpha){
 c.save();c.globalAlpha=alpha
 for(let i=0;i<17;i++){
 c.beginPath()
 for(let j=0;j<=240;j++){
 let a=j*PI/120, d=(i-8)*6
 c.lineTo(x+(w+d)*cos(a),y+(h+2*d)*sin(2*a)+d*cos(a+time*.33))
 }
 c.strokeStyle=i===8?blue:'#06B6D4';c.lineWidth=i===8?4:1.2;c.stroke()
 }
 c.restore()
}
function browser(name,x,y,width,height,sx,sy,scale,rot=0,click=false){
 group(x,y,scale,rot,()=>{
 let w=width,h=height
 shadow(()=>box(-w/2,-h/2-34,w,h+34,16,white))
 c.save();path(-w/2,-h/2-34,w,h+34,16);c.clip()
 box(-w/2,-h/2-34,w,34,0,'#DCE2E8')
 for(let i=0;i<3;i++)dot(-w/2+20+i*15,-h/2-17,4.5,'#8D99A8')
 c.translate(-w/2,-h/2);c.drawImage(imgs[name+'-1440'],sx,sy,w,h,0,0,w,h)
 if(click){
 let p=smooth((t-.8)/1.7),q=cl((t-2.5)*1.6)
 group(1165-sx+135*(1-p),665-sy+42*(1-p),1-.2*sin(q*PI),0,()=>{
 c.beginPath();c.arc(0,0,5+55*q,0,2*PI);c.strokeStyle='rgba(6,182,212,'+(1-q)+')';c.lineWidth=3;c.stroke()
 c.fillStyle=ink;c.strokeStyle=white;c.lineWidth=1.6
 const cursor=new Path2D('M0 0 L3 26 L10 19 L16 29 L21 26 L15 16 L25 15 Z');c.fill(cursor);c.stroke(cursor)
 })
 }
 c.restore()
 })
}
function phone(name,x,y,s,r,highlight){
 group(x,y,s,r,()=>{
 shadow(()=>box(-209,-436,418,872,49,ink))
 box(-205,-432,410,864,44,'#33465E')
 box(-203,-430,406,860,43,ink)
 path(-195,-422,390,844,37);c.clip()
 c.drawImage(imgs['tech-'+name],-195,-422)
 if(highlight){
 const [top,h]=highlight
 c.strokeStyle='#06B6D4';c.lineWidth=3
 path(-180,top-422,360,h,13);c.setLineDash([2*(360+h)*ease(t*1.35),2000]);c.stroke()
 }
 })
}
function wave(x,y,width,col){
 for(let i=0;i<109;i++){
 const a=i/108,h=4+Math.pow(sin(PI*a),2)*(.54+.46*sin(i*.36+b*3))*(64+50*sin(i*1.15-b*5))
 box(x+(a-.5)*width,y-h/2,6,h,3,col)
 }
}
function draw(frame){
 b=frame/18
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1
 if(b<0)return
 scene()
}
function field(progress,fall,secured){
 for(let i=0;i<1859;i++){
 let row=Math.floor(i/65),col=i%65,dx=col*24,dy=row*18
 let u=ease((progress-i/1859)*2),f=cl((fall-sin(i*12)*.35-row*.013))
 if(!u)continue
 let x=192+dx+32*(1-u),y=375+dy+(secured?-1:1)*f*f*850
 c.fillStyle=secured?green:i/1859<progress-.4?heat:'#BFD0F8'
 c.fillRect(x,y,11*u,11*u)
 }
}
function scene(){
 if(b<6){
 t=b;bg(true)
 loop(960,720,1100,260,t,.17)
 let z=1.008+.017*t+.49*(1-ease(t/2.5))+.35*smooth((t-5.3)/1.45)
 group(960,563+125*(1-ease(t/2)),z,0,()=>c.drawImage(imgs.hero,-710,-370,1420,798))
 rise('Brévane',960,152,174+2*t,navy)
 rise('150 people in commercial refrigeration',960,298,58,navy,.6,1600,540)
 rise('Paris   +   Lyon',960,970,50,blue,1.8,1300,620)
 }else if(b<10){
 t=b-6;bg()
 group(960,540,1.12+.05*t,0,()=>{c.globalAlpha=.18;c.drawImage(imgs.hero,-990,-630,1980,1113)})
 camera(.93+.021*t)
 rise('Under court protection',960,458,136,white)
 rise('in safeguard proceedings.',960,620,104,'#BFD0F8',.52,1620,550)
 }else if(b<17){
 t=b-10;bg()
 camera(.93+.016*t+.24*(1-ease(t/1.3))+.074*cl((t-6.25)/.8)**3)
 rise('Brévane needs',960,236,76,ice,0,1300,550)
 rise('+€1M',810,510,352,white,.24,1270)
 rise('/ year',1390,591,86,'#BFD0F8',.85,400,560)
 box(960-600*ease(t-1),738,1200*ease(t-1),2,1,'#33465E')
 rise('No hiring.',918,846,89,white,2.1,670,700,'right')
 rise('No firing.',1002,846,89,white,3.1,670,700,'left')
 }else if(b<24){
 t=b-17;bg();camera(.94+.016*t)
 field(t*1.1,t-5.8,false)
 rise('1,859 jobs done.',960,179,134,white)
 if(t>1.8){
 let a=ease((t-1.8)/.58);box(0,605-149*a,1920,298*a,0,ink)
 rise('Never invoiced.',918,601,100,white,2.1,830,710,'right')
 rise('€398k',985,593,174,heat,2.65,780,760,'left')
 }
 }else if(b<28){
 t=b-24;bg();camera(.965+t*.016,552,540)
 for(let j=0;j<158;j++){
 let a=j*PI*2/158-.17*t,r=351+13*sin(PI*t)+(1-ease(t*1.5-j/158))*250
 group(553+r*cos(a),540+r*sin(a),1,a,()=>box(0,0,29,6,3,heat))
 }
 rise('158',553,540,243,white)
 rise('warranty claims',1012,468,94,ice,.25,830,690,'left')
 rise('missed.',1012,610,142,heat,.65,780,750,'left')
 }else if(b<32){
 t=b-28;bg();camera(1.09-.03*t)
 for(let i=-1;i<=55;i++){
 let x=i*40-(t*125)%200
 box(x,530,3,i%5===0?78:35,1,'#8D99A8')
 }
 box(0,526,1920*ease(t/3),5,2,heat)
 rise('Late quotes',960+110*(1-ease(t)),360,159,white)
 rise('cost deals.',960-95*(1-ease(t-.8)),750,157,heat,.8)
 }else if(b<37){
 t=b-32;bg()
 rise('€1.9M overdue.',960,136,135,white)
 let u=smooth((t-.35)/1.1)
 browser('cash',960-612*u,627,236,438,0,53,1.8-.46*u,-.02)
 browser('cockpit',2500-1310*u,672,594,426,831,143,1.46+.017*t,.024-.008*t)
 }else if(b<42){
 t=b-37;bg();camera(.955+.018*t)
 for(let i=0;i<100;i++){
 let x=164+16*i,h=42+135*(.5+.5*sin(i*.27+t*4))*Math.abs(cos(i*2.7+t))
 box(x,330-h/2,10,h,5,i<32?heat:'#33465E')
 }
 rise('32% of calls go unanswered',960,609,121,white)
 rise('on Mondays, 8 to 10 a.m.',960,779,87,'#BFD0F8',.65,1550,550)
 }else solution()
}
function brand(end){
 bg(true)
 const q=end?t:t*2.35,z=smooth((q-1.18)/1.72)
 const drift=1+.016*q
 const cx=960-389*z*drift,cy=534-(end?91:0)*smooth((q-2.85)/1.7)
 loop(960,cy,420+850*z+125*sin(.9*q),130+210*z+48*sin(1.6*q),q,.28-.15*z)
 group(cx,cy,drift*(1+1.55*(1-z)+1.2*(1-ease(q/1.6))),0,()=>{
 c.globalCompositeOperation='multiply'
 c.drawImage(imgs.logo,-170,-170,340,340)
 })
 group(960,cy,drift,0,()=>{
 c.globalAlpha=ease((q-1.98)/1.22)
 type('Sentinel',186+97*(1-z),0,210,navy,743)
 })
 if(end){
 group(960,702,drift,0,()=>{
 c.globalAlpha=ease((q-3.52)/.95)
 type('Every job,',-122,45*(1-ease((q-3.52)/.95)),91,navy,570,540)
 c.globalAlpha=ease((q-4.34)/1.04)
 type('billed.',214,45*(1-ease((q-4.34)/1.04)),91,blue,360,710)
 })
 }
}
function solution(){
 if(b<45){
 t=b-42;brand(false)
 }else if(b<63){
 const [start,img,l1,l2,highlight]=
 b<50?[45,'dictee','A technician dictates','a 30-second note.']:
 b<54?[50,'apercu','AI writes','the report.',[256,175]]:
 b<59?[54,'garantie','It spots the warranty','and prices the invoice.',[58,455]]:
 [59,'devis','It also drafts','repair quotes.',[262,251]]
 t=b-start
 bg();let h=b-45
 const entry=1-ease(h/1.6),flip=1-ease(t/1.25)
 const zoom=smooth((h-3.25)/2.75)
 const x=505+entry*390+16*sin(h/2)-49*zoom
 loop(540,551,713,316,h,.16)
 const y=img==='garantie'?884-61*smooth((t-.8)/3.2):img==='devis'?573+24*cos(t):550+36*sin(h)
 const s=1.04+.012*h+.8*zoom+.11*flip
 phone(img,x,y,s,-.048+.036*sin(h*.52)+.036*zoom,highlight)
 if(img==='dictee'){
   let k=h%1
   c.strokeStyle='rgba(34,211,238,'+(1-k)*.9+')';c.lineWidth=4
   c.beginPath();c.arc(x-35*s,y-123*s,(21+k*46)*s,0,PI*2);c.stroke()
 }
 rise(l1,1375,398,96+1.6*t,white,.05,895,690)
 rise(l2,1375,545,96+1.6*t,cyan,.52,920,700)
 if(b<50)wave(1375,735,790,cyan)
 else{
 let text=b<54?'80 minutes on site':b<59?'€183.70 claim   /   €231.42 to bill':'€5,726 ready for review'
 rise(text,1375,731,54,ice,1.15,915,520)
 }
 }else if(b<68){
 t=b-63;bg(true);camera(.95+.019*t)
 rise('The office approves in one click.',960,175,101,navy)
 browser('demo-bon',960,663+150*(1-ease(t)),760,399,667,334,1.66+.029*t,.016*(1-ease(t)),true)
 }else if(b<75){
 t=b-68;bg();camera(.96+.012*t,960,230)
 rise('13 AI agents.',960,145,124,cyan)
 rise('People decide. Nobody is replaced.',960,266,71,white,.88,1670,530)
 const s=1.39+.016*t
 browser('agents',960,844,1159,521,260,78+496*smooth(t/6.7),s,0)
 }else if(b<92){
 t=b-75;bg(true)
 result()
 }else{t=b-92;brand(true)}
}

// Sample the same type outline as the final title. Preserve the job count throughout.
let targets
function findTargets(){
 const m=document.createElement('canvas');m.width=1920;m.height=800
 const g=m.getContext('2d')
 g.font='775 338px Display';g.letterSpacing='-17.576px';g.textAlign='center'
 g.fillText('€850k',960,442+338*.33)
 let pixels=g.getImageData(0,0,1920,800).data,pts=[]
 for(let x=200;x<1720;x+=5)for(let y=180;y<630;y+=5)
 if(pixels[(y*1920+x)*4+3]>160)pts.push([x,y])
 return Array.from({length:1859},(_,i)=>pts[Math.floor(i*pts.length/1859)])
}
function result(){
 if(t<13){
 camera(1.065-.013*t+.00078*t*t)
 loop(960,488,1150,335,t,.08+.04*sin(t*.71))
 if(t<4.4){
 targets??=findTargets()
 c.save();c.globalAlpha=1-smooth((t-3.85)/.55)
 for(let i=0;i<1859;i++){
 const j=(i*101)%1859,x=186+24*(j%65),y=362+18*Math.floor(j/65)
 const [tx,ty]=targets[i]
 const a=ease((t-.36*j/1859+.03)/1.15),p=smooth((t-1.42-.9*i/1859)/1.56)
 const fx=x+(tx-x)*p+sin(p*PI)*sin(i)*87,fy=y+(ty-y)*p+cos(i*13.7)*92*sin(p*PI)+460*(1-a)
 c.fillStyle=j/1859+.26>t?blue:green
 c.fillRect(fx,fy,10*a,10*a)
 }
 c.restore()
 }
 if(t<4){
 c.save();c.globalAlpha=1-smooth((t-3.5)/.5)
 rise('In Brévane’s own data',960,158,121,navy)
 c.restore()
 }
 if(t>3.78){
 c.save();c.globalAlpha=smooth((t-3.78)/.56)
 type('€850k',960,442,338,green,1550,775);c.restore()
 rise('Potential annual value',960,147,80,navy,4,1460,560)
 let w=1370*ease((t-5.3)/2)
 box(275,673,w*.838,15,7,blue);box(285+w*.838,673,w*.162,15,7,green)
 rise('€712,860',610,798,104,blue,6,680,715)
 rise('in revenue',610,911,58,navy,6.36,730,530)
 rise('+',960,820,75,navy,7,120)
 rise('€137,338',1310,798,104,green,7.5,650,715)
 rise('in profit',1310,911,58,navy,7.85,650,530)
 }
 }else{
 t-=13
 loop(960,570,1000,280,t,.14)
 camera(.93+.026*t)
 rise('Same 150 people.',960,155,134,navy)
 rise('No new hires.',960,314,102,green,.72)
 group(960,565+285*(1-ease(t/1.6)),1.02+.036*t,0,()=>c.drawImage(imgs.hero,-710,-312,1420,798))
 }
}
