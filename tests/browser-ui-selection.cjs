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
  await page.evaluate(()=>{testGame.api.resetRun();testGame.api.gameOver();});
  const label=page.locator('#deathNoteHeading');await label.scrollIntoViewIfNeeded();const rect=await label.boundingBox();
  await page.mouse.move(rect.x+2,rect.y+rect.height/2);await page.mouse.down();await page.mouse.move(rect.x+rect.width-2,rect.y+rect.height/2,{steps:8});await page.mouse.up();
  assert.equal(await page.evaluate(()=>window.getSelection().toString()),'','dragging game labels cannot highlight text');
  assert.equal(await page.locator('.stevie-note img').first().evaluate(e=>{const event=new Event('dragstart',{bubbles:true,cancelable:true});e.dispatchEvent(event);return event.defaultPrevented;}),true);
  assert.equal(await page.evaluate(()=>{const img=document.createElement('img');document.body.appendChild(img);const e=new Event('dragstart',{bubbles:true,cancelable:true});img.dispatchEvent(e);img.remove();return e.defaultPrevented;}),true,'dynamic art cannot be dragged');
  await page.evaluate(()=>testGame.api.openInfo('backup'));await page.fill('#backupText','Backup selection remains usable');await page.locator('#backupText').focus();await page.keyboard.press('ControlOrMeta+a');
  assert.equal(await page.locator('#backupText').evaluate(e=>e.value.slice(e.selectionStart,e.selectionEnd)),'Backup selection remains usable');
  await page.keyboard.insertText('Replacement backup text');assert.equal(await page.inputValue('#backupText'),'Replacement backup text');
  assert.equal(await page.locator('#backupText').evaluate(e=>getComputedStyle(e).userSelect),'text');
  assert.deepEqual(errors,[]);console.log('PASS: '+viewport.width+' no UI text highlight, static/dynamic artwork drag blocked, backup text selection and editing preserved');await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
