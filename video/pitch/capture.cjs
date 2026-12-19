// Captures à jour de l'app (serveur local) pour le film d'ouverture : node capture.cjs [base]
const {chromium}=require('../../web/node_modules/playwright')
const base=process.argv[2]||'http://localhost:3200'
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1.5})
 await ctx.addInitScript(()=>{try{localStorage.sentinelRole='admin';localStorage.navRail='0'}catch{}})
 const page=await ctx.newPage()
 const shot=async(url,name,wait=1500)=>{await page.goto(base+url,{waitUntil:'networkidle',timeout:120000});await page.waitForTimeout(wait);await page.addStyleTag({content:'nextjs-portal{display:none!important}'});await page.screenshot({path:'shots/'+name+'.png'});console.log(name)}
 await shot('/','dash')
 await shot('/agents?status=en_attente','agents')
 await shot('/clients?tri=score','clients')
 await shot('/argent?vue=devis','devis')
 await shot('/app','app-1')
 const steps=await page.locator('ol li button, ol li a, [role=tab]').all()
 console.log('steps',steps.length)
 for(let i=0;i<steps.length&&i<6;i++){try{await steps[i].click();await page.waitForTimeout(1600);await page.screenshot({path:'shots/app-step'+i+'.png'});console.log('step',i)}catch(e){console.log('skip',i,e.message.slice(0,80))}}
 await shot('/app/admin','app-admin')
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})
