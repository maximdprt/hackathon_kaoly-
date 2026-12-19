import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome'})
try{
for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:width===390?844:1000},locale:'fr-FR'})
 page.on('pageerror',e=>console.log('Erreur',e.message))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 for(const path of process.argv.slice(2)){
 const res=await page.goto(new URL('/'+path,process.env.URL_APP).href,{waitUntil:'networkidle',timeout:45000})
 const body=await page.locator('body').innerText()
 console.log(width,path,res.status(),await page.evaluate(()=>document.documentElement.scrollWidth),body.slice(0,width===390?80:580))
 if(/momentanément indisponibles|undefined|NaN|Page introuvable|Application error/.test(body))process.exitCode=1
 await page.screenshot({path:'../docs/screens/'+(path.split('?')[0].replaceAll('/','-')||'cockpit')+'-'+width+'.png',fullPage:true})
 }
 await page.close()
}
}finally{await browser.close()}