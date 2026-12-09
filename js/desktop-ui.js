/* Desktop notebook pages retain real controls and their event handlers. */
DoodleDefender.systems.desktopUi=function(game){
 const enabled=!!window.stevieDesktop||!!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
 document.documentElement?.classList?.toggle('desktop-ui',enabled);
 document.documentElement?.classList?.toggle('desktop-app',!!window.stevieDesktop);
 const books=new WeakMap(),settingsMenus=new WeakMap();let queued=false;
 function makeTabs(nav,items,select){
  nav.setAttribute('role','tablist');nav.setAttribute('aria-orientation','vertical');
  items.forEach((item,i)=>{const button=document.createElement('button');button.type='button';button.id=item.id+'Tab';button.textContent=item.label;if(item.short){button.dataset.short=item.short;button.setAttribute('aria-label',item.label);}button.setAttribute('role','tab');button.setAttribute('aria-controls',item.id);item.button=button;nav.appendChild(button);button.onclick=()=>select(i);button.onkeydown=event=>{const keys={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1};if(event.key in keys||event.key==='Home'||event.key==='End'){event.preventDefault();const visible=items.filter(x=>!x.button.hidden),at=visible.indexOf(item),next=event.key==='Home'?0:event.key==='End'?visible.length-1:(at+(keys[event.key]||0)+visible.length)%visible.length;if(select(items.indexOf(visible[next]))!==false)visible[next].button.focus();}};});
 }
 function setHidden(node,hidden){if(node.hidden!==hidden)node.hidden=hidden;}
 function prepareSettings(card){
  let menu=settingsMenus.get(card);if(menu)return menu;
  card.classList.add('desktop-settings');
  const sectionFor=id=>game.dom.$(id).closest('.option-section'),display=game.dom.$('desktopDisplaySection'),dev=card.querySelector('.dev-mode-section'),links=card.querySelector('.options-links'),storage=game.dom.$('optionsStorageNote');
  const layout=document.createElement('div');layout.className='desktop-settings-layout composition-layout';
  const nav=document.createElement('nav');nav.className='desktop-settings-nav composition-tabs';nav.setAttribute('aria-label','Settings categories');
  const body=document.createElement('div');body.className='desktop-settings-body composition-page';
  const cover=document.createElement('div');cover.className='composition-cover';cover.setAttribute('aria-hidden','true');
  const nameplate=document.createElement('span');nameplate.textContent='Settings';cover.appendChild(nameplate);
  const page=document.createElement('div');page.className='composition-settings-page';
  const pageNav=document.createElement('nav');pageNav.className='composition-page-nav';pageNav.setAttribute('aria-label','Settings page sections');pageNav.hidden=true;
  const previous=document.createElement('button'),next=document.createElement('button');previous.type=next.type='button';previous.textContent='↑ Previous';next.textContent='Next ↓';pageNav.append(previous,next);
  const facing=document.createElement('aside');facing.className='settings-facing-page';facing.setAttribute('aria-hidden','true');
  const chapter=document.createElement('span'),title=document.createElement('h3'),drawing=document.createElement('img'),caption=document.createElement('p'),signature=document.createElement('span');
  chapter.className='settings-chapter';drawing.alt='';drawing.draggable=false;signature.className='settings-signature';signature.textContent='Stevie’s notebook';
  facing.append(chapter,title,drawing,caption,signature);
  const working=document.createElement('div');working.className='settings-working-page';working.append(body,pageNav);
  const leaf=document.createElement('div');leaf.className='settings-turning-leaf';leaf.setAttribute('aria-hidden','true');
  page.append(facing,working,cover,leaf);layout.append(page,nav);
  function updateSectionNav(){
   const overflow=body.scrollHeight>body.clientHeight+2;
   setHidden(pageNav,!overflow||layout.classList.contains('composition-closed'));
   previous.disabled=body.scrollTop<2;
   next.disabled=body.scrollTop+body.clientHeight>=body.scrollHeight-2;
  }
  previous.onclick=()=>body.scrollBy(0,-Math.max(48,body.clientHeight-24));
  next.onclick=()=>body.scrollBy(0,Math.max(48,body.clientHeight-24));
  body.addEventListener('scroll',updateSectionNav);
  if(typeof ResizeObserver==='function')new ResizeObserver(updateSectionNav).observe(body);
  const items=[{id:'desktopSoundPanel',label:'Sound & music',short:'Sound',nodes:[sectionFor('musicVolume')]},{id:'desktopControlsPanel',label:'Controls',nodes:[sectionFor('optionsIntros')]},{id:'desktopDisplayPanel',label:'Display',nodes:[display]},{id:'desktopNotebookPanel',label:'Notebook',nodes:[sectionFor('optionsScrapsBtn')]},{id:'desktopSavePanel',label:'Saves & support',short:'Saves',nodes:[sectionFor('openBackupBtn'),links,storage]},{id:'desktopTestPanel',label:'Test a fight',short:'Test',nodes:[dev]}];
  for(const item of items){const panel=document.createElement('section');panel.id=item.id;panel.className='desktop-settings-panel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',item.id+'Tab');panel.tabIndex=0;item.panel=panel;for(const node of item.nodes)if(node)panel.appendChild(node);body.appendChild(panel);}
  card.appendChild(layout);
  const illustrations=['sound','controls','display','notebook','saves','test'];
  const captions=['A little music. A little mayhem. Find your perfect classroom soundtrack.','Make room for your best ideas. Set up the way you draw and erase.','A clear view of the classroom. Make the notebook fit your screen.','Small scraps. Big ideas. Your next project starts here.','Keep the good pages safe. Your progress has a home in this notebook.','The scratch page. A place to try something wonderfully ridiculous.'];
  let turn=null,pending=null,midpoint=null,turnFrom=-1,turnTo=-1;
  function paint(index){
   menu.selected=index;layout.classList.toggle('composition-closed',index===-1);setHidden(cover,index!==-1);setHidden(working,index===-1);setHidden(facing,index===-1);
   game.dom.$('closeOptionsBtn').textContent=index===-1?'Close':'Back';
   const first=items.findIndex(item=>!item.button.hidden);
   for(const [i,item] of items.entries()){setHidden(item.panel,i!==index);item.button.setAttribute('aria-selected',String(i===index));item.button.tabIndex=i===(index<0?first:index)?0:-1;}
   if(index>=0){chapter.textContent='SETTINGS / '+String(index+1).padStart(2,'0');title.textContent=items[index].label;drawing.src='assets/art/ui/settings-doodle-'+illustrations[index]+'.svg';caption.textContent=captions[index];}
   if(index===5&&game.dom.$('testLabPanel').hidden){const focusedTab=nav.contains(document.activeElement)?document.activeElement:null;game.api.openTestLab();focusedTab?.focus({preventScroll:true});}
   body.scrollTop=0;updateSectionNav();game.api.updateStevieGuides?.();
  }
  function cancelTurn(){
   clearTimeout(midpoint);midpoint=null;pending=null;
   if(turn){turn.onfinish=null;turn.cancel();turn=null;}
   layout.classList.remove('settings-turning','settings-opening');leaf.classList.remove('settings-cover-leaf');
  }
  menu={items,selected:-1,cancelTurn,select(index,immediate=false){
   if(index>=items.length||index< -1||index>=0&&items[index].button.hidden)return false;
   if(immediate){cancelTurn();paint(index);return;}
   if(turn){pending=index;return;}
   if(index===this.selected)return;
   if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||typeof leaf.animate!=='function'){paint(index);return;}
   turnFrom=this.selected;turnTo=index;const opening=turnFrom===-1||index===-1,duration=opening?450:320;
   layout.classList.add('settings-turning');layout.classList.toggle('settings-opening',opening);leaf.classList.toggle('settings-cover-leaf',opening);
   // The live controls are never copied into the turning decoration.
   if(turnFrom===-1)paint(index);
   const backwards=index<turnFrom;
   turn=leaf.animate([{transform:'rotateY('+ (backwards?-170:0)+'deg)',opacity:0},{transform:'rotateY('+ (backwards?-135:-35)+'deg)',opacity:1,offset:.2},{transform:'rotateY('+ (backwards?-35:-135)+'deg)',opacity:1,offset:.8},{transform:'rotateY('+ (backwards?0:-170)+'deg)',opacity:0}],{duration,easing:'cubic-bezier(.3,.05,.25,1)'});
   if(turnFrom!==-1)midpoint=setTimeout(()=>{midpoint=null;paint(index);},duration/2);
   turn.onfinish=()=>{if(midpoint){clearTimeout(midpoint);midpoint=null;}paint(index);const nextIndex=pending;cancelTurn();if(nextIndex!==null&&nextIndex!==index)menu.select(nextIndex);};
  }};
  makeTabs(nav,items,index=>menu.select(index));items[2].button.hidden=display.hidden;
  for(const [i,item] of items.entries()){
   const icon=document.createElement('img');icon.src='assets/art/ui/settings-doodle-'+illustrations[i]+'.svg';icon.alt='';icon.draggable=false;
   const label=document.createElement('span');label.textContent=item.label;item.button.replaceChildren(icon,label);item.button.removeAttribute('data-short');
  }
  menu.select(-1,true);settingsMenus.set(card,menu);
  // Hiding Settings (including nested dialogs) ends the decorative turn immediately.
  new MutationObserver(()=>{if(!card.getClientRects().length&&turn){const destination=pending??turnTo;cancelTurn();paint(destination);}}).observe(game.dom.$('optionsOverlay'),{attributes:true,attributeFilter:['style','hidden']});
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',()=>{if(turn){const destination=pending??turnTo;cancelTurn();paint(destination);}});
  // Keep the touch preferences in the phone layout; desktop gets its actual controls.
  for(const id of ['eraserToggle','eraserLeft','eraserSize'])game.dom.$(id).closest('label').classList.add('desktop-touch-option');
  const controls=items[1].nodes[0],map=document.createElement('dl');map.className='desktop-control-map';
  for(const [action,key] of [['Inspect build','B'],['Rewards','1–4 inspect · Enter confirm · R reroll'],['Menus','Esc back · Tab focus'],['Fullscreen','F11']]){const term=document.createElement('dt'),value=document.createElement('dd');term.textContent=action;value.textContent=key;map.append(term,value);}controls.insertBefore(map,controls.querySelector('.desktop-bindings'));
  // Separate encounter setup from the starting build, with shared Start controls.
  const test=game.dom.$('testLabPanel'),testNav=document.createElement('nav');testNav.className='desktop-test-tabs';testNav.setAttribute('aria-label','Test setup');
  const setup=document.createElement('div'),build=document.createElement('div'),extras=document.createElement('div');setup.id='desktopTestEncounter';build.id='desktopTestBuild';extras.id='desktopTestExtras';let inBuild=false;
  const previewButtons=['openWhiteBrothersBtn','openWobblePreviewBtn'].map(id=>game.dom.$(id));
  for(const child of [...test.children]){if(child.id==='testLabNotice'||child.querySelector?.('#startTestBtn'))continue;if(child.tagName==='H4')inBuild=true;(inBuild?build:setup).appendChild(child);}
  extras.append(...previewButtons,game.dom.$('devModeBtn'),game.dom.$('devModeNote'),setup.querySelector('.option-help'));test.prepend(testNav,setup,build,extras);const testItems=[{id:setup.id,label:'Encounter',panel:setup},{id:build.id,label:'Starting build',panel:build},{id:extras.id,label:'Extras',panel:extras}];
  menu.selectTest=index=>{for(const [i,item] of testItems.entries()){setHidden(item.panel,i!==index);item.button.setAttribute('aria-selected',String(i===index));item.button.tabIndex=i===index?0:-1;}};
  for(const item of testItems){item.panel.setAttribute('role','tabpanel');item.panel.setAttribute('aria-labelledby',item.id+'Tab');}makeTabs(testNav,testItems,index=>menu.selectTest(index));testNav.setAttribute('aria-orientation','horizontal');menu.selectTest(0);
  game.dom.$('testLabBtn').classList.add('desktop-touch-option');
  game.dom.$('desktopApplyDisplay').textContent='Apply changes';game.dom.$('desktopResetDisplay').textContent='Reset defaults';
  game.dom.$('startTestBtn').textContent='Start test';game.dom.$('repeatTestBtn').textContent='Repeat last';
  return menu;
 }
 function syncDesktopSocketChip(){
  const chip=document.getElementById('desktopRewardSockets');if(!chip)return;
  const effects=game.api.equippedEffects?.()||[],slots=game.state.tool?.slots||2,toolName=game.state.tool?.name||'Pencil';
  const names=effects.length?effects.map(e=>game.api.paperLabel(e.name)).join(' + '):'No ink effects yet';
  chip.textContent=toolName+' · '+effects.length+'/'+slots+' sockets ('+names+')';
 }
 function prepareDesktopRewards(card){
  if(card.classList.contains('desktop-rewards')){syncDesktopSocketChip();syncDesktopRewardPanel();return;}
  card.classList.add('desktop-rewards');
  const heading=card.querySelector('.reward-heading'),inspectBtn=game.dom.$('inspectToolBtn');
  if(heading&&inspectBtn&&!document.getElementById('desktopRewardSockets')){
   const tools=document.createElement('div');tools.className='desktop-reward-tools';
   const chip=document.createElement('span');chip.id='desktopRewardSockets';chip.className='desktop-socket-chip';
   heading.insertBefore(tools,inspectBtn);tools.append(chip,inspectBtn);
  }
  const rerollBtn=game.dom.$('rerollBtn');
  if(rerollBtn&&!rerollBtn.querySelector('kbd')){const k=document.createElement('kbd');k.textContent='R';rerollBtn.append(' ',k);}
  const layout=document.createElement('div');layout.className='desktop-reward-layout';const choices=document.createElement('div');choices.className='desktop-reward-choices';const preview=document.createElement('aside');preview.className='desktop-reward-preview';preview.setAttribute('aria-label','Selected upgrade');
  const empty=document.createElement('div');empty.id='rewardPreviewEmpty';empty.className='reward-preview-empty';const emptyHeading=document.createElement('h3'),note=document.createElement('p');emptyHeading.textContent='What will you try?';note.textContent='Click a card or press 1–4 to inspect it. Enter confirms, R rerolls.';empty.append(emptyHeading,note);preview.appendChild(empty);
  for(const selector of ['.reward-build','.reward-rules','#devRewardPicker','#cards','#synergyNote']){const node=card.querySelector(selector);if(node)choices.appendChild(node);}
  preview.append(game.dom.$('upgradeDetails'),game.dom.$('effectReplacement'));layout.append(choices,preview);card.insertBefore(layout,card.querySelector('.cardactions'));
  const hint=document.createElement('p');hint.className='desktop-reward-keys';hint.textContent='1–4 inspect · Enter confirm · R reroll · Esc clear';card.querySelector('.cardactions').appendChild(hint);syncDesktopSocketChip();syncDesktopRewardPanel();
 }
 function syncDesktopRewardPanel(){const empty=document.getElementById('rewardPreviewEmpty');if(!empty)return;const details=game.dom.$('upgradeDetails'),replacement=game.dom.$('effectReplacement');setHidden(empty,!details.hidden||!replacement.hidden);}
 const scrollUpdaters=[];
 function prepareDesktopPages(kind){
  for(const fn of scrollUpdaters)fn();
  const settings=game.dom.$('optionsOverlay')?.querySelector?.('.options-book');
  if(settings?.getClientRects().length)prepareSettings(settings);
  if(!enabled||!document.querySelectorAll)return;
  const overlay=kind?game.dom.$(kind+'Overlay'):null;
  for(const card of (overlay||document).querySelectorAll('.cardbox')){
   if(!card.getClientRects().length||card.closest('#betaScrapsOverlay,#wobbleRepairOverlay,#startOverlay'))continue;
   if(card.closest('#buildOverlay,#changelogOverlay,#discoveriesOverlay,#compendiumOverlay,#whiteBrothersOverlay,#monsterIntroOverlay,#waveOverlay,#specializeOverlay,#desktopQuitOverlay,#pauseOverlay'))continue;
   if(card.closest('#hubOverlay')){card.classList.add('desktop-hub');continue;}
   if(card.closest('#optionsOverlay')){prepareSettings(card);continue;}
   if(card.closest('#upgradeOverlay')){prepareDesktopRewards(card);continue;}
   if(card.closest('#gameOverOverlay,#victoryOverlay')){card.classList.add('desktop-results');continue;}
   let book=books.get(card);
   if(!book){
    const root=card.querySelector(':scope > .recess-page,:scope > .notebook-sheet')||card;
    const content=document.createElement('div');content.className='desktop-page-content';
    const stage=document.createElement('div');stage.className='desktop-page-stage';stage.appendChild(content);
    for(const child of [...root.children])if(!child.matches('.build-heading'))content.appendChild(child);
    const nav=document.createElement('nav');nav.className='desktop-page-nav';nav.setAttribute('aria-label','Notebook pages');
    const prev=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span');prev.textContent='← Previous';next.textContent='Next →';label.setAttribute('aria-live','polite');nav.append(prev,label,next);root.append(stage,nav);card.classList.add('desktop-book');root.classList.add('desktop-page-root');
    book={card,content,stage,nav,prev,next,label,index:0,units:[],lists:[]};books.set(card,book);prev.onclick=()=>show(book,book.index-1);next.onclick=()=>show(book,book.index+1);
   }
   rebuild(book);
  }
 }
 function settingsBookBack(){
  const card=game.dom.$('optionsOverlay')?.querySelector?.('.options-book');
  const menu=card&&settingsMenus.get(card);
  if(!menu||menu.selected<0)return false;
  const tab=menu.items[menu.selected].button;
  menu.select(-1);tab.tabIndex=0;menu.items[0].button.tabIndex=tab===menu.items[0].button?0:-1;tab.focus();
  return true;
 }
 function resetSettingsBook(){
  const card=game.dom.$('optionsOverlay')?.querySelector?.('.options-book');
  if(card?.getClientRects().length)prepareSettings(card).select(-1,true);
 }
 function rebuild(b){
  for(const n of b.content.querySelectorAll('[data-desktop-page-hidden]'))n.removeAttribute('data-desktop-page-hidden');b.content.style.transform='';b.content.style.width='';
  const units=[],lists=[];
  for(const n of [...b.content.children]){
   if(n.hidden||getComputedStyle(n).display==='none')continue;
   const list=n.matches('#monsterCards,#changelogEntries,#monsterIntroCards,#buildUpgrades,#buildSynergies,#buildDoodleScraps')?n:n.querySelector('#monsterCards,#changelogEntries,#monsterIntroCards,#buildUpgrades,#buildSynergies,#buildDoodleScraps');
   if(list&&list.children.length){lists.push(list);for(const child of [...list.children])units.push({node:n,item:child});}
   else units.push({node:n,item:null});
  }
  b.units=units;b.lists=lists;
  b.nav.hidden=true;paint(b,units.map((_,i)=>i));
  if(b.content.scrollHeight<=b.stage.clientHeight+2){b.pages=[units.map((_,i)=>i)];show(b,0);return;}
  b.nav.hidden=false;
  // Pack complete rows and related headings into each page, rather than one block per page.
  const pages=[];let page=[];
  for(let i=0;i<units.length;i++){
   const group=[i];if(/^H[234]$/.test(units[i].node.tagName)&&i+1<units.length)group.push(++i);
   const candidate=page.concat(group);paint(b,candidate);
   if(page.length&&b.content.scrollHeight>b.stage.clientHeight+2){pages.push(page);page=group;}else page=candidate;
  }
  if(page.length)pages.push(page);b.pages=pages;b.nav.hidden=pages.length<2;
  show(b,Math.min(b.index,Math.max(0,pages.length-1)));
 }
 function paint(b,indices){
  const selected=indices.map(i=>b.units[i]);
  for(const n of [...b.content.children])n.toggleAttribute('data-desktop-page-hidden',!selected.some(u=>u.node===n));
  for(const list of b.lists)for(const n of [...list.children])n.toggleAttribute('data-desktop-page-hidden',!selected.some(u=>u.item===n));
 }
 function show(b,index){
  b.index=Math.max(0,Math.min(index,(b.pages?.length||1)-1));paint(b,b.pages?.[b.index]||[]);
  b.prev.disabled=b.index<=0;b.next.disabled=b.index>=(b.pages?.length||1)-1;b.label.textContent='Page '+(b.index+1)+' of '+(b.pages?.length||1);
  b.content.style.transform='';b.content.style.width='';
  const natural=b.content.scrollHeight,available=b.stage.clientHeight,scale=Math.min(1,available/Math.max(1,natural));
  if(scale<1){b.content.style.transform='scale('+scale+')';b.content.style.width=(100/scale)+'%';b.content.style.transformOrigin='top left';}
  game.api.updateStevieGuides?.();
 }
 function revealDesktopTarget(target){
  if(!enabled||!target?.closest)return;const card=target.closest('.cardbox');if(!card)return;
  const menu=settingsMenus.get(card);if(menu){const index=menu.items.findIndex(item=>item.panel.contains(target));if(index>=0)menu.select(index);if(target.closest('#desktopTestEncounter'))menu.selectTest(0);if(target.closest('#desktopTestBuild'))menu.selectTest(1);if(target.closest('#desktopTestExtras'))menu.selectTest(2);return;}
  const b=books.get(card);if(!b)return;const unit=b.units.findIndex(u=>(u.item||u.node).contains(target)),index=b.pages.findIndex(page=>page.includes(unit));if(index>=0)show(b,index);
 }
 if(enabled&&typeof MutationObserver!=='undefined'){
  new MutationObserver(changes=>{if(queued||!changes.some(c=>c.target.closest?.('.cardbox')&&!c.target.closest('.desktop-page-nav')))return;queued=true;requestAnimationFrame(()=>{queued=false;prepareDesktopPages();game.api.updateStevieGuides?.();});}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',()=>prepareDesktopPages());
 }
 // Paper arrow tabs supplement wheel, touch and keyboard scrolling.
 if(typeof ResizeObserver==='function')for(const [selector,label] of [['#waveOverlay .wave-summary-body','Wave report'],['#betaNodeNote','Upgrade note'],['#changelogEntries','Update notes']]){
  const page=document.querySelector(selector);if(!page)continue;
  page.tabIndex=0;page.setAttribute('aria-label',label);
  const controls=document.createElement('div');controls.className='notebook-scroll-controls';
  const hint=document.createElement('span');hint.textContent='More on this page';controls.appendChild(hint);
  const buttons=[['↑','Scroll '+label.toLowerCase()+' up',-1],['↓','Scroll '+label.toLowerCase()+' down',1]].map(([text,label,direction])=>{
   const button=document.createElement('button');button.type='button';button.textContent=text;button.setAttribute('aria-label',label);
   button.onclick=()=>page.scrollBy({top:direction*Math.max(100,page.clientHeight*.65),behavior:'auto'});controls.appendChild(button);return button;
  });
  if(selector==='#betaNodeNote')page.prepend(controls);else page.after(controls);
  function update(){
   const visible=page.getClientRects().length>0,overflow=page.scrollHeight>page.clientHeight+2;
   const hidden=!visible||!overflow;if(controls.hidden!==hidden)controls.hidden=hidden;buttons[0].disabled=page.scrollTop<=1;buttons[1].disabled=page.scrollTop+page.clientHeight>=page.scrollHeight-2;
  }
  scrollUpdaters.push(update);
  page.addEventListener('scroll',update,{passive:true});new ResizeObserver(update).observe(page);
  new MutationObserver(update).observe(page,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']});
  window.addEventListener('resize',update);update();
 }
 const api={makeCompositionTabs:makeTabs,settingsBookBack,resetSettingsBook,syncDesktopRewardPanel,syncDesktopSocketChip,desktopUiEnabled:()=>enabled,prepareDesktopPages,revealDesktopTarget};Object.assign(game.api,api);return api;
};
