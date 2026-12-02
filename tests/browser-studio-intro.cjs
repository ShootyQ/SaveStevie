const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 for(const scenario of ['auto','click','key','touch','reduced','missing','slow']){
  const context=await browser.newContext({viewport:scenario==='touch'?{width:393,height:851}:{width:1280,height:900},hasTouch:scenario==='touch',reducedMotion:scenario==='reduced'?'reduce':'no-preference'}),page=await context.newPage();
  await page.route('http://studio.test/**',async route=>{
   const name=new URL(route.request().url()).pathname.slice(1)||'index.html';
   if(name==='assets/branding/shootyq-labs-logo.png'){
    if(scenario==='missing')return route.fulfill({status:404,body:''});
    if(scenario==='slow')await new Promise(r=>setTimeout(r,1500));
    if(scenario==='auto')await new Promise(r=>setTimeout(r,450));
    return route.fulfill({contentType:'image/png',body:fs.readFileSync(path.join(root,'assets/branding/shootyq-labs-logo.png'))});
   }
   if(name==='index.html')return route.fulfill({contentType:'text/html',body:'<link rel="stylesheet" href="styles.css"><body><main id="app"><button id="startBtn">Play</button></main><section id="studioIntro" role="dialog" aria-modal="true"><img id="studioIntroLogo" alt="ShootyQ Labs"><button id="skipStudioIntro">Skip</button></section><script src="js/studio-intro.js"></script>'});
   return route.fulfill({contentType:name.endsWith('.js')?'text/javascript':'text/css',body:fs.readFileSync(path.join(root,name))});
  });
  await page.goto('http://studio.test/',{waitUntil:'domcontentloaded'});
  const intro=page.locator('#studioIntro');
  if(['reduced','missing','slow'].includes(scenario)){
   await page.waitForTimeout(1700);assert(await intro.isHidden());assert.equal(await page.locator('#app').evaluate(e=>e.inert),false);
  }else{
   await intro.waitFor({state:'visible'});
   if(scenario==='auto')assert(await intro.evaluate(el=>!el.classList.contains('studio-intro-visible')&&el.contains(document.elementFromPoint(innerWidth/2,innerHeight/2))),'studio screen covers the menu before the artwork loads');
   assert(await page.locator('#app').evaluate(e=>e.inert));
   const rect=await page.locator('#studioIntroLogo').boundingBox();assert(rect.width<=await page.evaluate(()=>innerWidth));
   if(scenario==='click')await page.click('#skipStudioIntro');
   if(scenario==='key')await page.keyboard.press('Space');
   if(scenario==='touch')await page.tap('#skipStudioIntro');
   await intro.waitFor({state:'hidden',timeout:4000});assert.equal(await page.locator('#app').evaluate(e=>e.inert),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'startBtn');
  }
  console.log('PASS: studio intro '+scenario);await context.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
