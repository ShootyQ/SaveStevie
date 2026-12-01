// Optional browser regression for enemy personality motion and canvas rendering.
const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
 try{
 for(const viewport of [{width:1280,height:900},{width:393,height:851}]){
  const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('saveStevieLessonsV1',JSON.stringify({draw:true,erase:true}));requestAnimationFrame=()=>0;localStorage.setItem('saveStevieMonsterIntros','off');localStorage.setItem('saveStevieMusicMuted','yes');Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined});});
  await page.route('http://127.0.0.1:8001/**',route=>{
   const name=new URL(route.request().url()).pathname.slice(1)||'index.html';let body;
   try{body=fs.readFileSync(path.join(root,name));}catch{return route.fulfill({status:404,body:''});}
   if(name==='game.js')body=body.toString('utf8').replace('const game = DoodleDefender.createGame();','const game = DoodleDefender.createGame();window.testGame=game;');
   return route.fulfill({body,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':name.endsWith('.png')?'image/png':name.endsWith('.svg')?'image/svg+xml':name.endsWith('.mp3')?'audio/mpeg':'text/html'});
  });
  await page.goto('http://127.0.0.1:8001/');await page.waitForFunction(()=>testGame.api.artworkReady(),null,{polling:50});await page.click('#startBtn');
  await page.evaluate(()=>{const g=testGame;g.api.resetRun();g.state.wave=2;g.state.timeLeft=0;g.state.enemies=[];g.api.waveComplete();});
  await page.waitForSelector('#waveOverlay',{state:'visible'});
  const report=page.locator('#waveOverlay .wave-summary-body');
  assert.equal(await report.evaluate(e=>getComputedStyle(e).scrollbarWidth),'none');
  assert.equal(await page.locator('#waveOverlay').evaluate(e=>getComputedStyle(e).overflowY),'hidden');
  await report.evaluate(e=>{const content=document.createElement('p');content.style.height='1200px';content.textContent='Long report test';e.appendChild(content);});
  await page.getByRole('button',{name:'Scroll wave report down',exact:true}).click();assert(await report.evaluate(e=>e.scrollTop>0));
  const button=await page.locator('#continueBtn').boundingBox();assert(button.y>=0&&button.y+button.height<=viewport.height);
  await report.focus();await page.keyboard.press('End');
  await page.screenshot({path:'/tmp/notebook-wave-'+viewport.width+'.png'});
  await page.click('#continueBtn');assert(await page.locator('#upgradeOverlay').isVisible());assert.deepEqual(errors,[]);
  console.log('PASS: '+viewport.width+' notebook arrows, hidden browser chrome, single report scroller, reachable Next page and reward transition');await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
