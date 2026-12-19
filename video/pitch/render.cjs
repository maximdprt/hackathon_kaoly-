const {chromium}=require('../../web/node_modules/playwright')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const log=s=>fs.appendFileSync('PROGRESS.md','- '+new Date().toTimeString().slice(0,5)+' '+s+'\n')
async function run(){
 const browser=await chromium.launch({channel:'msedge',args:['--allow-file-access-from-files']})
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 page.on('pageerror',console.error)
 await page.goto(require('node:url').pathToFileURL(path.resolve('index.html')).href)
 await page.evaluate(()=>ready)
 const frame=async i=>Buffer.from(await page.evaluate(i=>{draw(i);return canvas.toDataURL('image/jpeg',.965).split(',')[1]},i),'base64')
 if(process.argv[2]==='preview'){
 for(const i of process.argv.slice(3).map(Number))fs.writeFileSync('test'+i+'.jpg',await frame(i))
 return
 }
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-i','score.wav','-c:v','libx264','-threads','6','-preset','veryfast','-crf','16','-maxrate','2900k','-bufsize','4300k','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:a','aac','-b:a','160k','-movflags','+faststart','master.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(ff,'close')
 for(let i=0;i<1800;i++){
 const data=await frame(i)
 if(i===1755)fs.writeFileSync('poster.jpg',data)
 if(!ff.stdin.write(data))await once(ff.stdin,'drain')
 if([305,755,1349,1655,1799].includes(i))log('Capture Playwright — '+(i+1)+'/1800 images.')
 if(i%150===0)console.log(i,new Date().toTimeString())
 }
 ff.stdin.end()
 if((await done)[0]!==0||fs.statSync('master.mp4').size>=25000000)throw Error('Check encode')
 for(const [src,ext] of [['master.mp4','mp4'],['poster.jpg','jpg']])fs.copyFileSync(src,'../../web/public/video/sentinel-pitch.'+ext)
 log('MP4 et affiche JPEG exportés dans web/public/video/.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
