const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const viewport of [{width:1920,height:1080},{width:800,height:480},{width:393,height:851},{width:740,height:360}]){
   const desktop=viewport.width>=800;
   const page=await browser.newPage({viewport,hasTouch:!desktop,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(desktop=>{
    localStorage.setItem('saveStevieMusicMuted','yes');
    localStorage.setItem('saveStevieNotebookV1',JSON.stringify({version:2,scraps:10,lifetimeScraps:10,betaPencilClaimed:true,scrapTutorialDone:true}));
    if(desktop){
     let preferences={mode:'fullscreen',resolution:'1280x720',uiScale:1,renderScale:1,fullscreenRenderHeight:0,frameLimit:60};
     const snapshot=()=>({preferences,fullscreen:preferences.mode==='fullscreen',screenPixels:{width:1920,height:1080},scaleFactor:1.25});
     window.stevieDesktop={getDisplay:async()=>snapshot(),applyDisplay:async value=>{preferences={...preferences,...value};return snapshot();},onDisplayChanged(){}};
    }
   },desktop);
   await page.route('http://book.test/**',route=>route.fulfill({path:path.join(root,new URL(route.request().url()).pathname.slice(1)||'index.html')}));
   await page.goto('http://book.test/',{waitUntil:'domcontentloaded'});
   await page.click('#splashOptionsBtn');
   const cover=page.locator('#optionsOverlay .composition-cover');
   assert(await cover.isVisible());
   assert(await page.locator('#musicVolume').isHidden());
   await page.screenshot({path:'/tmp/settings-cover-'+viewport.width+'.png'});
   await page.click('#desktopSoundPanelTab');
   assert(await page.locator('#musicVolume').isVisible());
   await page.screenshot({path:'/tmp/settings-page-'+viewport.width+'.png'});
   assert(await page.locator('#desktopTestPanelTab').evaluate(tab=>{const rect=tab.getBoundingClientRect();return rect.top>=0&&rect.bottom<=innerHeight;}));
   await page.keyboard.press('Escape');
   assert(await cover.isVisible());
   if(desktop){
    await page.click('#desktopDisplayPanelTab');
    assert(await page.locator('#desktopResolution').isHidden());
    const resolution=page.locator('#desktopFullscreenResolution');
    assert(await resolution.isEnabled());
    if(await resolution.locator('option[value="540"]').count()){
     await resolution.selectOption('540');await page.click('#desktopApplyDisplay');
     await page.waitForFunction(()=>document.querySelector('#game').height===540);
     assert.match(await page.locator('#desktopRenderSize').textContent(),/× 540/);
     let display=await page.evaluate(()=>stevieDesktop.getDisplay());
     assert.equal(display.fullscreen,true);
     assert.equal(display.preferences.resolution,'1280x720');
     await page.selectOption('#desktopWindowMode','windowed');
     await page.selectOption('#desktopResolution','800x600');
     await page.click('#desktopApplyDisplay');
     await page.waitForFunction(async()=>!(await stevieDesktop.getDisplay()).fullscreen);
     await page.selectOption('#desktopWindowMode','fullscreen');
     assert.equal(await resolution.inputValue(),'540');
     await page.click('#desktopApplyDisplay');
     await page.waitForFunction(async()=> (await stevieDesktop.getDisplay()).fullscreen);
     display=await page.evaluate(()=>stevieDesktop.getDisplay());
     assert.equal(display.preferences.resolution,'800x600');
    }
    await page.click('#closeOptionsBtn');
   }else assert(await page.locator('#desktopDisplayPanelTab').isHidden());
   await page.click('#closeOptionsBtn');
   await page.click('#splashHubBtn');await page.click('#hubNotebookBtn');
   assert(await page.locator('#betaBookCover').isVisible());
   assert.equal(await page.locator('#betaTreeNodes button').count(),0);
   await page.screenshot({path:'/tmp/scrap-cover-'+viewport.width+'.png'});
   await page.click('#betaOverviewPageTab');
   assert.equal(await page.locator('#betaTreeNodes .beta-tree-node').count(),1);
   await page.click('#betaPage-inkTab');
   assert.equal(await page.locator('#betaTreeNodes .beta-tree-node').count(),4);
   assert.equal(await page.locator('#betaTreePaths path[data-to]').count(),3);
   await page.screenshot({path:'/tmp/scrap-page-'+viewport.width+'.png'});
   await page.click('#beta-node-inkTank');
   assert.match(await page.locator('#betaNodeTitle').textContent(),/Ink Well/);
   await page.keyboard.press('Escape');assert(await page.locator('#betaNodeNote').isHidden());
   await page.keyboard.press('Escape');assert(await page.locator('#betaBookCover').isVisible());
   await page.keyboard.press('Escape');assert(await page.locator('#hubOverlay').isVisible());
   assert.deepEqual(errors,[]);
   console.log('PASS: notebook covers, right tabs, isolated branches and navigation at '+viewport.width+'×'+viewport.height);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
