// Notebook presentation must not alter the saved upgrade economy or map controls.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 for(const viewport of [{width:1920,height:1080},{width:800,height:480},{width:393,height:851},{width:740,height:360}].filter(v=>!process.env.STEVIE_TEST_WIDTH||v.width===Number(process.env.STEVIE_TEST_WIDTH))){
  const page=await browser.newPage({viewport,hasTouch:viewport.width<800}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('saveStevieMusicMuted','yes');if(!localStorage.getItem('saveStevieNotebookV1'))localStorage.setItem('saveStevieNotebookV1',JSON.stringify({version:2,scraps:100,lifetimeScraps:100,betaPencilClaimed:true,scrapTutorialDone:true,levels:{starterEraser:1}}));});
  await page.route('http://scrap.test/**',route=>{const file=new URL(route.request().url()).pathname.slice(1)||'index.html';if(file==='game.js')return route.fulfill({body:fs.readFileSync(path.join(root,file),'utf8').replace('const game = DoodleDefender.createGame();','const game = DoodleDefender.createGame();window.testGame=game;'),contentType:'text/javascript'});return route.fulfill({path:path.join(root,file)});});
  await page.goto('http://scrap.test/',{waitUntil:'domcontentloaded'});await page.click('#splashHubBtn');await page.click('#hubNotebookBtn');
  const settled=()=>page.waitForFunction(()=>!document.querySelector('#betaTreeViewport.scrap-book-turning'));
  assert(await page.locator('#betaBookCover').isVisible());
  await page.click('#betaOverviewPageTab');await settled();assert.equal(await page.locator('.beta-tree-node').count(),1);
  await page.evaluate(()=>{document.querySelector('#betaPage-paperTab').click();document.querySelector('#betaPage-shapesTab').click();document.querySelector('#betaPage-inkTab').click();});
  await settled();assert.equal(await page.locator('#betaPage-inkTab').getAttribute('aria-selected'),'true');assert.equal(await page.locator('.beta-tree-node').count(),4);
  await page.locator('#betaPage-inkTab').focus();await page.keyboard.press('ArrowDown');await settled();assert.equal(await page.evaluate(()=>document.activeElement.id),'betaPage-fortTab');
  await page.keyboard.press('Home');await settled();assert.equal(await page.locator('#betaOverviewPageTab').getAttribute('aria-selected'),'true');
  await page.click('#betaPage-inkTab');await settled();
  const bank=await page.evaluate(()=>testGame.api.notebookSnapshot().scraps);
  await page.click('#beta-node-inkTank');assert.equal(await page.evaluate(()=>testGame.api.notebookSnapshot().scraps),bank,'inspection never spends');
  assert(await page.locator('#betaBuyNode').isEnabled());await page.click('#betaBuyNode');assert.equal(await page.evaluate(()=>testGame.api.notebookSnapshot().levels.inkTank),1);assert.equal(await page.evaluate(()=>testGame.api.notebookSnapshot().scraps),bank-5);
  await page.keyboard.press('Escape');assert(await page.locator('#betaNodeNote').isHidden());
  await page.locator('#betaTreeViewport').focus();const before=await page.evaluate(()=>testGame.api.betaViewSnapshot());await page.keyboard.press('+');assert((await page.evaluate(()=>testGame.api.betaViewSnapshot().scale))>before.scale);await page.keyboard.press('Home');
  const paper=await page.locator('#betaTreeViewport').boundingBox(),inset=viewport.height<=500?64:72;
  const scraps=await page.locator('.beta-tree-node').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));
  assert(scraps.every(r=>r.top>=paper.y+inset-1&&r.bottom<=paper.y+paper.height-(viewport.height<=500?56:72)+1),'Fit page keeps upgrade scraps inside the paper: '+JSON.stringify({paper,scraps,view:await page.evaluate(()=>testGame.api.betaViewSnapshot())}));
  const tabs=await page.locator('#betaBookTabs button').evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,h:r.height};}));
  assert(tabs.every(r=>r.x>=0&&r.y>=0&&r.right<=viewport.width&&r.bottom<=viewport.height&&r.h>=44),'all seven notes visible and touch-sized: '+JSON.stringify(tabs));
  assert(await page.locator('#betaBookTabs img').evaluateAll(ns=>ns.every(n=>n.complete&&n.naturalWidth>0)),'all original doodles load');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'/tmp/scrap-notebook-'+viewport.width+'.png'});
  for(const branch of ['paper','fort','survival','elements','shapes']){await page.click('#betaPage-'+branch+'Tab');await settled();const bounds=await page.locator('.beta-tree-node').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));assert(bounds.every(r=>r.top>=paper.y+inset-2&&r.bottom<=paper.y+paper.height-(viewport.height<=500?56:72)+2),branch+' scraps stay on the fitted paper');}
  await page.emulateMedia({reducedMotion:'reduce'});await page.click('#betaPage-paperTab');assert.equal(await page.locator('#betaTreeViewport').evaluate(e=>e.classList.contains('scrap-book-turning')),false);
  await page.keyboard.press('Escape');assert(await page.locator('#betaBookCover').isVisible());await page.click('#closeBetaScrapsBtn');assert(await page.locator('#hubOverlay').isVisible());
  await page.reload();await page.click('#splashHubBtn');await page.click('#hubNotebookBtn');assert.equal(await page.evaluate(()=>testGame.api.notebookSnapshot().levels.inkTank),1);assert.equal(await page.evaluate(()=>testGame.api.notebookSnapshot().scraps),95);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>{document.querySelector('#betaPage-inkTab').click();document.querySelector('#betaScrapsOverlay').style.display='none';});await settled();
  assert.deepEqual(errors,[]);await page.close();console.log('PASS: Scrap notebook notes, turns, rapid selection, focus, purchases, saved ranks, map keys and reduced motion at '+viewport.width+'×'+viewport.height);
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
