// Real animation, interruption, accessibility and persistence regressions for Settings.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const fs=require('node:fs'),root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const viewport of [{width:1920,height:1080},{width:800,height:480},{width:393,height:851},{width:740,height:360}]){
  const page=await browser.newPage({viewport,hasTouch:viewport.width<800}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('saveStevieMusicMuted','yes'));
  await page.route('http://settings.test/**',route=>{const file=new URL(route.request().url()).pathname.slice(1)||'index.html';if(file==='game.js')return route.fulfill({body:fs.readFileSync(path.join(root,file),'utf8').replace('const game = DoodleDefender.createGame();','const game = DoodleDefender.createGame();window.testGame=game;'),contentType:'text/javascript'});return route.fulfill({path:path.join(root,file)});});
  await page.goto('http://settings.test/',{waitUntil:'domcontentloaded'});await page.click('#splashOptionsBtn');
  const layout=page.locator('#optionsOverlay .composition-layout'),body=page.locator('#optionsOverlay .desktop-settings-body');
  if(process.env.SETTINGS_WIDTH&&viewport.width!==Number(process.env.SETTINGS_WIDTH)){await page.close();continue;}
  const settled=()=>page.waitForFunction(()=>!document.querySelector('#optionsOverlay .settings-turning'));
  const choose=async id=>{await page.click('#'+id+'Tab');await settled();assert.equal(await page.locator('#'+id+'Tab').getAttribute('aria-selected'),'true');assert(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+2),id+' fits the working page');};
  await choose('desktopSoundPanel');assert(await page.locator('#musicVolume').isVisible());
  await page.locator('#musicVolume').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#musicVolume').inputValue(),'1');
  await page.locator('#desktopSoundPanelTab').focus();await page.keyboard.press('ArrowDown');await settled();assert.equal(await page.evaluate(()=>document.activeElement.id),'desktopControlsPanelTab');
  await page.keyboard.press('End');await settled();assert.equal(await page.evaluate(()=>document.activeElement.id),'desktopTestPanelTab');await page.keyboard.press('Home');await settled();
  await page.evaluate(()=>{document.querySelector('#desktopNotebookPanelTab').click();document.querySelector('#desktopSavePanelTab').click();document.querySelector('#desktopSoundPanelTab').click();});
  await settled();assert.equal(await page.locator('#desktopSoundPanelTab').getAttribute('aria-selected'),'true');
  await page.evaluate(()=>{document.querySelector('#desktopControlsPanelTab').click();document.querySelector('#closeOptionsBtn').click();});await settled();assert(await page.locator('#optionsOverlay .composition-cover').isVisible());
  await choose('desktopNotebookPanel');await page.click('#optionsScrapsBtn');assert(await page.locator('#betaScrapsOverlay').isVisible());await page.keyboard.press('Escape');assert(await page.locator('#optionsOverlay').isVisible());
  await choose('desktopSavePanel');await page.click('#openBackupBtn');assert(await page.locator('#backupOverlay').isVisible());await page.keyboard.press('Escape');
  await choose('desktopTestPanel');await page.click('#desktopTestBuildTab');assert(await page.locator('#testUpgrade').isVisible());await page.click('#desktopTestExtrasTab');assert(await page.locator('#openWhiteBrothersBtn').isVisible());
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#desktopSoundPanelTab').click();assert.equal(await layout.evaluate(e=>e.classList.contains('settings-turning')),false);
  await page.locator('#musicVolume').focus();await page.keyboard.press('End');assert.equal(await page.locator('#musicVolumeValue').textContent(),'100%');
  const tabs=await page.locator('#optionsOverlay .composition-tabs button:visible').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height};}));
  assert(tabs.every(r=>r.left>=0&&r.right<=viewport.width&&r.top>=0&&r.bottom<=viewport.height&&r.height>=44),'all notes visible and touch-sized at '+viewport.width+': '+JSON.stringify(tabs));
  assert(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'working page has no horizontal overflow');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:'/tmp/settings-final-'+viewport.width+'.png'});
  await page.reload();await page.click('#splashOptionsBtn');await choose('desktopSoundPanel');assert.equal(await page.locator('#musicVolume').inputValue(),'100');
  // Hiding the overlay midway through a turn must release the animation.
  await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>{document.querySelector('#desktopControlsPanelTab').click();document.querySelector('#optionsOverlay').style.display='none';});
  await page.waitForFunction(()=>!document.querySelector('#optionsOverlay .settings-turning'));
  await page.evaluate(()=>{const a=testGame.api;a.returnToMenu();a.setFirstLessonsEnabled(false);a.setMonsterIntrosEnabled(false);a.resetRun();a.openInfo('pause');});
  await page.click('#pauseSettingsBtn');await choose('desktopSoundPanel');assert(await page.evaluate(()=>testGame.state.paused));await page.keyboard.press('Escape');await settled();await page.keyboard.press('Escape');assert(await page.locator('#pauseOverlay').isVisible());assert(await page.evaluate(()=>testGame.state.paused));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS: Settings page turns, interruption, keyboard, nested dialogs, touch bounds and saved audio at '+viewport.width+'×'+viewport.height);
 }}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
