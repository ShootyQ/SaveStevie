/* The permanent Scrap Tree uses the existing saved Notebook economy. */
DoodleDefender.systems.betaScraps=function(game){
 const $=game.dom.$,width=2400,height=2600,hub={x:1200,y:1000};
 // Keep the real label accessible while giving each written word a pencil baseline.
 function handwrite(element){
  const doc=element.ownerDocument;if(!doc)return;
  const text=element.textContent;element.textContent='';
  for(const part of text.split(/(\s+)/)){
   if(!part)continue;
   if(/^\s+$/.test(part)){element.appendChild(doc.createTextNode(part));continue;}
   const word=doc.createElement('span');word.className='scribble-word';
   for(const character of part){const letter=doc.createElement('span');letter.className='scribble-letter';letter.textContent=character;word.appendChild(letter);}
   element.appendChild(word);
  }
 }
 const branches=[
  {id:'paper',name:'Paper ←',title:'Crumpled Paper',x:980,y:962,w:145,first:'rocks'},
  {id:'ink',name:'Ink Lab ↖',title:'Ink Lab',x:930,y:660,w:240,first:'inkTank'},
  {id:'fort',name:'Fort ↗',title:'Fort Building',x:1240,y:660,w:180,first:'tool'},
  {id:'survival',name:'Survival →',title:'Survival Kit',x:1275,y:962,w:150,first:'health'},
  {id:'elements',name:'Weird ink ↘',title:'Weird Ink Club',x:1250,y:1260,w:175,first:'inkLater'},
  {id:'shapes',name:'Shapes ↙',title:'Shape Studies',x:985,y:1260,w:175,first:'circles'}
 ];
 const definitions=[
  {id:'start',name:'Fresh Pencil',desc:'Stevie: Start here! Grab your free pencil, then pick a direction. Buying one rank opens every connected next scrap. Forks are choices, not permanent commitments: you can buy both sides. Your saved purchases stay with you.',x:1040,y:1040,w:320},
  {id:'rocks',perk:'rocks',name:'Better Scrunch',parent:'start',branch:'paper',x:520,y:1006,w:300},
  {id:'doodleScraps',perk:'doodleScraps',name:'Doodle Notes',parent:'rocks',branch:'paper',x:140,y:796,w:300},
  {id:'rerolls',perk:'rerolls',name:'Lunch Money',parent:'rocks',branch:'paper',x:140,y:1236,w:300},
  {id:'inkTank',perk:'inkTank',name:'Bigger Ink Well',parent:'start',branch:'ink',x:720,y:386,w:300},
  {id:'inkRegen',perk:'inkRegen',name:'Refill Practice',parent:'inkTank',branch:'ink',x:500,y:96,w:300},
  {id:'startingUpgrade',perk:'startingUpgrade',name:'Head Start',parent:'inkTank',branch:'ink',x:1150,y:226,w:300},
  {id:'extraChoice',perk:'extraChoice',name:'Extra Credit',parent:'inkTank',branch:'ink',x:890,y:96,w:300},
  {id:'tool',perk:'tool',name:'Pencil Case',parent:'start',branch:'fort',x:1430,y:396,w:300},
  {id:'health',perk:'health',name:'Lunchbox Band-Aids',parent:'start',branch:'survival',x:1610,y:1006,w:300},
  {id:'starterEraser',perk:'starterEraser',name:'Starter Eraser',parent:'health',branch:'survival',x:1980,y:786,w:300},
  {id:'luck',perk:'luck',name:'Lucky Eraser',parent:'health',branch:'survival',x:1980,y:1246,w:300},
  {id:'inkLater',name:'Weird Ink Club',desc:'Not school approved. Beat wave 20 to open your ink collection. One color slot, free switching between runs, and endless ranks at +1 percentage point each. Equip one bottle before a run: its color changes your drawn ink and its ranks grant a bonus. Switching bottles between runs is free.',parent:'start',club:true,branch:'elements',x:1410,y:1596,w:300},
  {id:'circles',perk:'circles',name:'Circle Studies',parent:'start',branch:'shapes',x:650,y:1596,w:300},
  {id:'turretRange',perk:'turretRange',name:'Long Paper Barrel',parent:'circles',branch:'shapes',x:100,y:1906,w:300},
  {id:'turretDuration',perk:'turretDuration',name:'Stubborn Folds',parent:'circles',branch:'shapes',x:500,y:1906,w:300},
  {id:'turretCapacity',perk:'turretCapacity',name:'Cannon Club',parent:'circles',branch:'shapes',x:900,y:1906,w:300},
  {id:'turretRate',perk:'turretRate',name:'Busy Barrels',parent:'turretRange',branch:'shapes',x:220,y:2276,w:300},
  {id:'turretFold',perk:'turretFold',name:'Quick Origami',parent:'turretDuration',branch:'shapes',x:740,y:2276,w:300}
 ];
 for(const [i,c] of game.catalog.inkColors.entries())definitions.push({id:'ink-'+c.id,name:c.name,color:c,parent:'inkLater',branch:'elements',x:1330+i%3*350,y:1906+Math.floor(i/3)*244,w:300});
 const nodes=new Map(definitions.map(n=>[n.id,n]));
 const nodeRank=(id,p)=>id==='start'?Number(p.betaPencilClaimed===true):id==='inkLater'?Number(p.inkClubClaimed===true):nodes.get(id)?.color?p.inkColors[nodes.get(id).color.id]||0:p.levels[nodes.get(id)?.perk]||0;
 let selected='start',noteOpen=false,view={scale:1,x:0,y:0},pointers=new Map(),gesture=null,suppressClick=false,touchGesture=false,lastViewport=null,tapTarget=null,gestureConsumed=false,ignoreNativeClickUntil=0;
 const bookTabs=$('betaBookTabs');
 const pages=[{id:'betaOverviewPage',label:'Overview',branch:'overview'},...branches.map(branch=>({id:'betaPage-'+branch.id,label:branch.title,short:branch.name.replace(/ [^ ]+$/,''),branch:branch.id}))];
 let bookPage='overview',bookTurn=null;
 let turnLeaf=null,mapWindow=null;
 const interactiveBook=!!bookTabs.ownerDocument;
 function visibleNode(node){return bookPage==='overview'?node.id==='start':node.branch===bookPage;}
 function updateBookPage(){
  const closed=bookPage===null;
  $('betaBookCover').hidden=!closed;
  $('betaScrapsOverlay').classList?.toggle('composition-closed',closed);
  $('betaTreeViewport').tabIndex=closed?-1:0;
  const activePage=pages.find(page=>page.branch===bookPage);
  if(activePage)$('betaTreeBoard').setAttribute('aria-labelledby',activePage.button.id);
  $('betaTreeTitle').textContent=activePage?.label||'Scrap Tree';
  $('betaFit').textContent='Fit page ↗';
  for(const [index,page] of pages.entries())if(page.button){
   const active=page.branch===bookPage;
   page.button.setAttribute('aria-selected',String(active));
   page.button.tabIndex=active||closed&&index===0?0:-1;
  }
 }
 function cancelBookTurn(){if(bookTurn){bookTurn.cancel();bookTurn=null;}$('betaTreeViewport').classList?.remove('scrap-book-turning');}
 function animateBookTurn(from,to){
  cancelBookTurn();
  if(!turnLeaf||from===to||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||typeof turnLeaf.animate!=='function')return;
  const opening=from===null||to===null,backward=to===null||pages.findIndex(p=>p.branch===to)<pages.findIndex(p=>p.branch===from);
  turnLeaf.classList.toggle('scrap-cover-leaf',opening);$('betaTreeViewport').classList.add('scrap-book-turning');
  bookTurn=turnLeaf.animate([{transform:'rotateY('+(backward?-170:0)+'deg)',opacity:0},{transform:'rotateY('+(backward?-135:-35)+'deg)',opacity:1,offset:.2},{transform:'rotateY('+(backward?-35:-135)+'deg)',opacity:1,offset:.8},{transform:'rotateY('+(backward?0:-170)+'deg)',opacity:0}],{duration:opening?450:320,easing:'cubic-bezier(.3,.05,.25,1)'});
  bookTurn.onfinish=()=>cancelBookTurn();
 }
 function openBookPage(branch,immediate=false){
  const previous=bookPage;
  if(branch===bookPage){if(immediate)cancelBookTurn();return;}
  cancelBetaGesture();foldBetaNote();bookPage=branch;
  updateBookPage();renderBetaTree();
  if(branch==='overview'&&game.api.scrapLessonPending()&&!game.api.notebookSnapshot().betaPencilClaimed)centerAt(nodes.get('start'));
  else fitBetaTree();
  game.api.syncScrapTutorial();
  if(immediate)cancelBookTurn();else animateBookTurn(previous,branch);
 }
 function closeBookPage(){
  const tab=pages.find(page=>page.branch===bookPage)?.button;
  const previous=bookPage;cancelBetaGesture();foldBetaNote();bookPage=null;updateBookPage();renderBetaTree();
  animateBookTurn(previous,null);
  if(tab){pages[0].button.tabIndex=-1;tab.tabIndex=0;tab.focus({preventScroll:true});}
  game.api.syncScrapTutorial();
 }
 function backFromBook(){
  if(interactiveBook&&game.api.scrapLessonPending()&&game.api.notebookSnapshot().betaPencilClaimed)return false;
  if(noteOpen){foldBetaNote();$('beta-node-'+selected)?.focus?.({preventScroll:true});return true;}
  if(interactiveBook&&bookPage!==null){closeBookPage();return true;}
  return false;
 }
 if(interactiveBook){
  game.api.makeCompositionTabs(bookTabs,pages,index=>{
   if(index!==0&&game.api.scrapLessonPending()&&!game.api.notebookSnapshot().betaPencilClaimed)return false;
   openBookPage(pages[index].branch);
  });
  const icons=['overview','paper','ink','fort','survival','elements','shapes'],shortLabels=['Overview','Paper','Ink Lab','Fort','Survival','Weird ink','Shapes'];
  const build=document.documentElement?.dataset?.build,assetVersion=build?'?v='+build:'';
  for(const [index,page] of pages.entries()){
   page.button.setAttribute('aria-controls','betaTreeBoard');page.button.setAttribute('aria-label',page.label);page.button.removeAttribute('data-short');
   const icon=document.createElement('img');icon.src='assets/art/ui/scrap-doodle-'+icons[index]+'.svg'+assetVersion;icon.alt='';icon.draggable=false;
   const label=document.createElement('span');label.className='scrap-tab-label';label.textContent=page.label;
   const short=document.createElement('span');short.className='scrap-tab-short';short.textContent=shortLabels[index];short.setAttribute('aria-hidden','true');page.button.replaceChildren(icon,label,short);
  }
  mapWindow=document.createElement('div');mapWindow.className='scrap-map-window';mapWindow.appendChild($('betaTreeBoard'));$('betaTreeViewport').prepend(mapWindow);
  turnLeaf=document.createElement('div');turnLeaf.className='scrap-turning-leaf';turnLeaf.setAttribute('aria-hidden','true');$('betaTreeViewport').appendChild(turnLeaf);
  new MutationObserver(()=>{if(!$('betaScrapsOverlay').getClientRects().length)cancelBookTurn();}).observe($('betaScrapsOverlay'),{attributes:true,attributeFilter:['style','hidden']});
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',cancelBookTurn);
 }
 function betaNodeState(id){
  const n=nodes.get(id);if(!n)return null;
  const p=game.api.notebookSnapshot();
  if(n.club||n.color){const rank=n.club?Number(p.inkClubClaimed):p.inkColors[n.color.id],max=n.club?1:Infinity,price=n.club?0:game.api.inkColorPrice(n.color.id);let reason='';
   if(!game.api.inkClubAvailable())reason='Beat wave 20 to open Weird Ink Club';
   else if(n.club&&rank)reason='Collection open';
   else if(!game.api.canSpendScraps())reason='Finish this run before purchasing';
   else if(!p.betaPencilClaimed)reason='Claim the free Fresh Pencil first';
   else if(n.color&&!p.inkClubClaimed)reason='Open Weird Ink Club first';
   else if(price>p.scraps)reason='Need '+(price-p.scraps)+' more scraps';
   return {id,rank,max,price,reason,canBuy:!reason,owned:n.club&&!!rank,perk:null,parent:n.parent,unlocked:game.api.inkClubAvailable()&&p.betaPencilClaimed&&(n.club||p.inkClubClaimed)};
  }
  const perk=game.catalog.notebookPerks.find(k=>k.id===n.perk),rank=perk?p.levels[n.perk]:id==='start'?Number(p.betaPencilClaimed===true):0;
  const price=id==='start'?0:perk?game.api.notebookPerkPrice(n.perk):null,max=perk?.max??1;
  let reason='';
  if(n.later)reason='Coming later · not purchasable';
  else if(n.perk==='circles'&&!game.api.shapeStudiesAvailable())reason='Beat the wave 10 boss to open Shapes';
  else if(n.link)reason='Included with your Pencil Case ranks';
  else if(rank>=max)reason='Fully owned';
  else if(!game.api.canSpendScraps())reason='Finish this run before purchasing';
  else if(id!=='start'&&!p.betaPencilClaimed)reason='Claim the free Fresh Pencil first';
  else if(n.parent&&rank===0&&!nodeRank(n.parent,p))reason='Buy '+nodes.get(n.parent).name+' once to open this scrap';
  else if(n.perk==='starterEraser'&&!p.lifetimeScraps)reason='Available after your first adventure';
  else if(price!==null&&p.scraps<price)reason='Need '+(price-p.scraps)+' more scraps';
  return {id,rank,max,price,reason,canBuy:!reason,owned:rank>=max,perk,parent:n.parent||null,unlocked:!n.later&&(n.perk!=='circles'||game.api.shapeStudiesAvailable())&&(id==='start'||p.betaPencilClaimed===true&&(rank>0||nodeRank(n.parent,p)>0))};
 }
 function buyBetaNode(id){
  const state=betaNodeState(id);if(!state?.canBuy)return false;
  const n=nodes.get(id);const bought=n.club?game.api.claimInkClub():n.color?game.api.buyInkColor(n.color.id):id==='start'?game.api.claimBetaPencil():game.api.buyNotebookPerk(state.perk.id);
  if(bought){selected=id;if(id==='tool')previewRank=state.rank+1;renderBetaTree();$('betaTreeStatus').textContent=(id==='start'?'Pencil acquired! Choose a branch.':n.color?n.name+' rank '+(state.rank+1)+' saved. Equip this bottle to use its color and bonus next run.':n.club?'Weird Ink Club opened. Choose an ink bottle.':state.perk.name+' is ready for your next run.')+(game.api.notebookSnapshot().storageIssue?' Saving is unavailable; this lasts for this visit.':'');($('betaBuyNode').disabled?$('betaFoldNote'):$('betaBuyNode')).focus?.({preventScroll:true});game.api.syncScrapTutorial();}
  return bought;
 }
 const toolNames=['Fresh pencil','Orange crush','Star student','Clickety teal','Green machine','Purple click','Blue scribbler','Love-letter pen','Jade nib','Space ink','Big ideas'];
 let previewRank=0;
 $('caseRank').innerHTML=toolNames.map((name,rank)=>`<option value="${rank}">${rank} · ${name}</option>`).join('');
 function renderToolPreview(state){
  $('caseRank').value=String(previewRank);
  $('casePrev').disabled=previewRank===0;
  $('caseNext').disabled=previewRank===state.max;
  $('caseToolArt').innerHTML=game.api.toolIllustration(previewRank);
  $('caseToolStatus').textContent=previewRank===state.rank?'Current tool':previewRank<state.rank?'Collected':previewRank===state.rank+1?'Next upgrade':'Locked until rank '+previewRank;
  $('caseToolEffect').textContent=state.perk.effect(previewRank);
 }
 function browseTool(rank){
  if(!noteOpen||selected!=='tool')return;
  previewRank=game.api.clamp(rank,0,toolNames.length-1);
  renderToolPreview(betaNodeState('tool'));
  positionNote();
 }
 $('casePrev').onclick=()=>{browseTool(previewRank-1);if($('casePrev').disabled)$('caseRank').focus?.();};
 $('caseNext').onclick=()=>{browseTool(previewRank+1);if($('caseNext').disabled)$('caseRank').focus?.();};
 $('caseRank').onchange=()=>browseTool(Number($('caseRank').value));
 function renderDetails(){
  const n=nodes.get(selected),s=betaNodeState(selected),p=game.api.notebookSnapshot();
  $('betaNodeTitle').textContent=n.name;$('betaNodeTier').textContent=n.id==='start'?'START HERE · FREE':n.later?'STEVIE’S FUTURE HOMEWORK':(branches.find(b=>b.id===n.branch)?.title||'Pencil Case')+' · Rank '+s.rank+' / '+(n.color?'∞':s.max);
  $('betaNodeDescription').textContent=n.color?'+1 percentage point of '+n.color.benefit+' per rank, while this color is equipped. Next rank costs 5 × rank² scraps. Your drawn lines take this color; elemental effects keep their own animations.':s.perk?s.perk.desc:n.desc;
  $('betaNodeEffect').textContent=n.color?'Rank '+s.rank+' · +'+s.rank+'% '+n.color.benefit:s.perk?s.perk.effect(s.rank):n.link?'+'+p.levels.tool*8+' base wall HP from your drawing tool':'';
  const children=definitions.filter(d=>d.parent===n.id&&!d.later),childNames=children.map(d=>d.name).join(' and ');
  $('betaNodeRequirement').textContent=s.reason||(children.length&&s.rank===0?'One rank opens '+childNames+'. ':'')+'Next: '+(n.color?'rank '+(s.rank+1)+' · +'+(s.rank+1)+'%':s.perk?s.perk.effect(s.rank+1):'Open the branches');
  $('betaNodeNote').classList?.toggle('pencil-case-note',n.id==='tool');
  $('betaNodeArt').innerHTML=n.color?'<div class="ink-bottle" style="--bottle:'+n.color.hex+'" aria-hidden="true"><span>INK</span></div>':'';
  $('pencilCaseBrowser').hidden=n.id!=='tool';
  if(n.id==='tool')renderToolPreview(s);
  const equip=$('betaEquipInk');equip.hidden=!n.color;equip.disabled=!s.unlocked||s.rank===0||!game.api.canSpendScraps();equip.textContent=p.inkColor===n.color?.id?'✓ Selected · put this bottle back':'Choose this color · one slot';equip.onclick=()=>game.api.selectInkColor(p.inkColor===n.color.id?null:n.color.id);
  $('betaNodeNote').classList?.toggle('ink-color-note',!!n.color);
  const button=$('betaBuyNode');button.disabled=!s.canBuy;button.textContent=n.link?'View Pencil Case →':s.reason||('Spend '+s.price+' scraps → '+(n.club?'open the club':n.id==='start'?'grab my pencil':'rank '+(s.rank+1)));
  if(n.id==='tool'&&s.canBuy)button.textContent='Upgrade to '+toolNames[s.rank+1]+' · '+s.price+' scraps';
  if(n.link){button.disabled=false;button.onclick=()=>selectBetaNode(n.link,true);}else button.onclick=()=>buyBetaNode(selected);
 }
 function positionNote(){
  if(!noteOpen)return;
  const n=nodes.get(selected),b=bounds(),note=$('betaNodeNote'),r=note.getBoundingClientRect(),w=r.width||Math.min(360,b.w-24),h=r.height||350;
  if(selected==='tool'){
   note.style.left=Math.max(12,(b.w-w)/2)+'px';
   note.style.top=Math.max(8,(b.h-h)/2)+'px';
   return;
  }
  const x=view.x+(n.x+n.w/2)*view.scale,y=view.y+n.y*view.scale;
  note.style.left=Math.max(12,Math.min(b.w-w-12,x-w/2))+'px';
  const below=y+88*view.scale+16,above=y-h-20;
  note.style.top=Math.max(85,Math.min(b.h-h-75,below+h<b.h-75?below:above>=85?above:below))+'px';
 }
 function foldBetaNote(){noteOpen=false;$('betaNodeNote').hidden=true;for(const n of definitions)$('beta-node-'+n.id)?.setAttribute?.('aria-pressed','false');game.api.syncScrapTutorial();}
 function selectBetaNode(id,center=true){
  if(!nodes.has(id))return;
  if(interactiveBook&&!visibleNode(nodes.get(id)))openBookPage(nodes.get(id).branch||'overview',true);
  selected=id;if(id==='tool')previewRank=betaNodeState(id).rank;noteOpen=true;$('betaNodeNote').hidden=false;
  for(const n of definitions)$('beta-node-'+n.id)?.setAttribute?.('aria-pressed',String(n.id===selected));
  renderDetails();$('betaTreeStatus').textContent='';if(center)centerAt(nodes.get(id));positionNote();game.api.syncScrapTutorial();
 }
 function scrapTreeLessonStage(){if(interactiveBook&&bookPage===null)return 'treeCover';return game.api.notebookSnapshot().betaPencilClaimed?'treeDone':noteOpen&&selected==='start'?'treeBuy':'treeOpen';}
 function openBetaTreeView(){
  if(interactiveBook){cancelBookTurn();foldBetaNote();bookPage=null;updateBookPage();renderBetaTree();return;}
  foldBetaNote();const b=bounds();
  if(game.api.scrapLessonPending()&&!game.api.notebookSnapshot().betaPencilClaimed){centerAt(nodes.get('start'));return;}
  if(b.w>=700){fitBetaTree();return;}
  view.scale=Math.min(1.4,Math.max(.95,b.h/height*1.2));view.x=b.w/2-hub.x*view.scale;view.y=b.h/2-hub.y*view.scale;applyView();
 }
 function handleBetaTreeKey(e){if(e.key!=='Escape'||!backFromBook())return false;e.preventDefault?.();return true;}
 function renderBetaTree(){
  const p=game.api.notebookSnapshot();$('betaTreeBank').textContent=p.scraps;
  $('betaHeldTool').innerHTML=game.api.toolIllustration(p.levels.tool,'');
  const grip=game.api.toolGrip(p.levels.tool);$('betaHeldTool').style.top=(930-74*grip.y)+'px';$('betaHeldTool').style.transformOrigin=(grip.x*100)+'% '+(grip.y*100)+'%';
  const list=$('betaTreeNodes');list.innerHTML='';
  for(const b of branches){if(interactiveBook&&bookPage!=='overview')continue;const heading=document.createElement('button');heading.className='beta-branch-title';heading.id='beta-branch-'+b.id;heading.setAttribute?.('aria-label',b.title+' branch');heading.style.left=b.x+'px';heading.style.top=(b.y-4)+'px';heading.style.width=b.w+'px';heading.textContent=b.name;heading.onclick=()=>{if(interactiveBook)openBookPage(b.id);else selectBetaNode(b.first);};list.appendChild(heading);}
  for(const n of definitions){if(interactiveBook&&!visibleNode(n))continue;const state=betaNodeState(n.id),button=document.createElement('button');button.id='beta-node-'+n.id;button.className='beta-tree-node'+(n.later?' future':state.rank>0?' owned':state.canBuy?' available':' locked');
   button.setAttribute?.('data-buyable',String(state.canBuy));
   if(n.color){button.classList?.add('ink-color-node');button.style.setProperty?.('--ink-color',n.color.hex);}
   button.style.left=n.x+'px';button.style.top=n.y+'px';button.style.width=n.w+'px';button.setAttribute?.('aria-pressed',String(noteOpen&&selected===n.id));
   if(n.id==='tool'){const preview=document.createElement('div');preview.className='case-node-preview';preview.innerHTML=game.api.toolIllustration(p.levels.tool,'');button.appendChild(preview);}
   const title=document.createElement('strong'),label=document.createElement('span');title.textContent=n.name;label.textContent=n.color?'Rank '+state.rank+' · '+state.price+' scraps'+(p.inkColor===n.color.id?' · SELECTED':''):n.club?(state.owned?'✓ Collection open':game.api.inkClubAvailable()?'Free · open collection':'Beat wave 20 · locked'):n.perk==='circles'&&!game.api.shapeStudiesAvailable()?'Beat wave 10 · Shapes locked':n.later?'later…':n.id==='start'?(state.owned?'✓ Start complete':'0 scraps · start here'):state.owned?'✓ Complete':!state.unlocked&&state.rank===0?'After '+nodes.get(n.parent).name:state.rank+' / '+state.max+' · '+state.price+' scraps';button.appendChild(title);label.className='beta-node-state';button.appendChild(label);const cue=document.createElement('span');cue.className='beta-node-action';cue.textContent=n.later?'Preview →':state.owned?'✓ View →':!state.unlocked?'🔒 Inspect →':'Open →';button.appendChild(cue);button.setAttribute?.('aria-label',n.name+'. '+label.textContent+'. Open to inspect.'+(state.reason?' '+state.reason:''));button.onclick=()=>selectBetaNode(n.id);list.appendChild(button);
  }
  for(const element of list.querySelectorAll?.('.beta-branch-title,strong,.beta-tree-node > span')||[])handwrite(element);
  renderPaths();renderDetails();positionNote();$('betaTreeStatus').textContent=p.storageIssue?'Saving is unavailable; purchases last for this visit.':nodes.get(selected)?.color||nodes.get(selected)?.club?'One bottle per run. Your selected color and its bonus apply when you start.':'Permanent upgrades apply to your next run. Follow the lines to open connected scraps.';
 }
 function renderPaths(){
  const p=game.api.notebookSnapshot(),parts=['<defs><marker id="betaArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="m1 1 7 4-7 4" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker></defs>'];
  for(const n of definitions){
   if(!n.parent||interactiveBook&&(!visibleNode(n)||n.parent==='start'))continue;const parent=nodes.get(n.parent),root=n.parent==='start',from=root?hub:{x:parent.x+parent.w/2,y:parent.y+44},to={x:n.x+n.w/2,y:n.y+44},dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length;
   // Leave and enter at paper edges, so paths do not cross the labels.
   const edge=(w,h)=>Math.min((w/2+14)/Math.max(Math.abs(ux),.001),(h/2+14)/Math.max(Math.abs(uy),.001));
   const leave=root?180:edge(parent.w,88),enter=edge(n.w,88),x=from.x+ux*leave,y=from.y+uy*leave,tx=to.x-ux*enter,ty=to.y-uy*enter,open=(n.club||n.color)?betaNodeState(n.id).unlocked:!n.later&&(nodeRank(n.parent,p)>0||nodeRank(n.id,p)>0);
   const path=n.color?`M${parent.x+parent.w+12} ${parent.y+44} H2370 V${n.y-28} H${n.x+n.w/2} V${n.y-12}`:`M${x.toFixed(1)} ${y.toFixed(1)} Q${((x+tx)/2-uy*18).toFixed(1)} ${((y+ty)/2+ux*18).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
   parts.push(`<path data-from="${n.parent}" data-to="${n.id}" d="${path}" fill="none" stroke="${open?'#53594b':'#9b9587'}" stroke-width="${open?5:3}" ${open?'':'stroke-dasharray="7 7"'} marker-end="url(#betaArrow)"/>`);
  }
  if(interactiveBook&&bookPage==='overview'){
   for(const branch of branches){
    const x=branch.x+branch.w/2,y=branch.y+20;
    const dx=x-hub.x,dy=y-hub.y;
    const length=Math.hypot(dx,dy);
    if(length<140)continue;
    const startX=hub.x+dx*110/length,startY=hub.y+dy*110/length;
    parts.push(`<path d="M${startX} ${startY} Q${(startX+x)/2+12} ${(startY+y)/2} ${x} ${y}" fill="none" stroke="#53594b" stroke-width="4" marker-end="url(#betaArrow)"/>`);
   }
  }
  $('betaTreePaths').innerHTML=parts.join('');
 }
 function betaTreeSnapshot(){return definitions.map(n=>({id:n.id,parent:n.parent||null,branch:n.branch||null,later:!!n.later,x:n.x,y:n.y,w:n.w,h:88}));}
 const bounds=()=>{const r=$('betaTreeViewport').getBoundingClientRect();return {w:r.width,h:r.height,left:r.left,top:r.top};};
 const paperInsets=()=>{const short=window.matchMedia?.('(max-height: 500px)').matches;return interactiveBook?{x:16,top:short?64:72,bottom:short?56:72}:{x:0,top:0,bottom:0};};
 function applyView(){
  const b=bounds(),pad=paperInsets(),pageW=width*view.scale,pageH=height*view.scale;
  view.x=pageW<=b.w?(b.w-pageW)/2:Math.max(b.w-pageW-pad.x,Math.min(pad.x,view.x));
  view.y=pageH<=b.h?(b.h+pad.top-pad.bottom-pageH)/2:Math.max(b.h-pageH-pad.bottom,Math.min(pad.top,view.y));
  lastViewport={w:b.w,h:b.h};
  // Native focus scrolling must not become a second camera on older browsers.
  $('betaTreeViewport').scrollLeft=0;$('betaTreeViewport').scrollTop=0;
  $('betaTreeBoard').style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.scale+')';positionNote();game.api.updateStevieGuides?.();
 }
 function fitBetaTree(){
  foldBetaNote();
  if(interactiveBook&&bookPage===null){openBookPage('overview');return;}
  const b=bounds();
  const items=!interactiveBook?[]:bookPage==='overview'?[...branches,nodes.get('start'),{x:1070,y:735,w:250}]:definitions.filter(visibleNode);
  const left=items.length?Math.min(...items.map(n=>n.x))-70:0;
  const right=items.length?Math.max(...items.map(n=>n.x+n.w))+90:width;
  const top=items.length?Math.min(...items.map(n=>n.y))-76:0;
  const bottom=items.length?Math.max(...items.map(n=>n.y+Math.max(155,($('beta-node-'+n.id)?.offsetHeight||0)+30))):height;
  // Fit the upgrade scraps inside the actual paper, clear of the cover edges.
  const pad=paperInsets();
  const area=interactiveBook?{x:pad.x,y:pad.top,w:b.w-2*pad.x,h:b.h-pad.top-pad.bottom}:{x:12,y:50,w:b.w-24,h:b.h-100};
  view.scale=Math.min(1,Math.max(.12,Math.min(area.w/(right-left),area.h/(bottom-top))));
  view.x=area.x+(area.w-(right+left)*view.scale)/2;view.y=area.y+(area.h-(top+bottom)*view.scale)/2;applyView();
 }
 function zoomBetaTree(factor,point=null){const b=bounds(),anchor=point||{x:b.w/2,y:b.h/2},old=view.scale;view.scale=Math.min(2.5,Math.max(.12,old*factor));view.x=anchor.x-(anchor.x-view.x)*view.scale/old;view.y=anchor.y-(anchor.y-view.y)*view.scale/old;applyView();}
 function centerAt(n){const b=bounds();view.scale=Math.min(1,Math.max(.6,(b.w-32)/(n.w+30)));view.x=b.w/2-(n.x+n.w/2)*view.scale;view.y=(noteOpen?b.h*.3:b.h/2)-(n.y+24)*view.scale;applyView();}
 function betaViewSnapshot(){return {...view};}
 function cancelBetaGesture(){const ids=[...pointers.keys()];pointers.clear();gesture=null;tapTarget=null;gestureConsumed=true;ignoreNativeClickUntil=performance.now()+500;for(const id of ids)try{$('betaTreeViewport').releasePointerCapture?.(id);}catch{}}
 const viewport=$('betaTreeViewport');
 function relative(e){const b=bounds();return {x:e.clientX-b.left,y:e.clientY-b.top};}
 function beginGesture(){const ps=[...pointers.values()];gesture={points:ps.map(p=>({...p})),view:{...view}};}
 viewport.addEventListener('pointerdown',e=>{if(e.button>0||interactiveBook&&bookPage===null)return;if(!pointers.size){suppressClick=false;gestureConsumed=false;ignoreNativeClickUntil=0;touchGesture=e.pointerType==='touch'||e.pointerType==='pen';tapTarget=e.target?.closest?.('.beta-tree-node,.beta-branch-title')||null;}if(e.target?.closest?.('.beta-node-note,.beta-map-note'))return;pointers.set(e.pointerId,relative(e));beginGesture();if(pointers.size>1){foldBetaNote();suppressClick=true;gestureConsumed=true;for(const id of pointers.keys())viewport.setPointerCapture?.(id);}});
 viewport.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;pointers.set(e.pointerId,relative(e));const ps=[...pointers.values()];
  if(ps.length===1){const dx=ps[0].x-gesture.points[0].x,dy=ps[0].y-gesture.points[0].y;if(!suppressClick&&Math.hypot(dx,dy)>(touchGesture?10:5)){foldBetaNote();suppressClick=true;gestureConsumed=true;viewport.setPointerCapture?.(e.pointerId);}if(!suppressClick)return;view.x=gesture.view.x+dx;view.y=gesture.view.y+dy;}
  else{const a=gesture.points[0],b=gesture.points[1],startDistance=Math.hypot(a.x-b.x,a.y-b.y)||1,mid={x:(ps[0].x+ps[1].x)/2,y:(ps[0].y+ps[1].y)/2},oldMid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};view.scale=Math.min(2.5,Math.max(.12,gesture.view.scale*Math.hypot(ps[0].x-ps[1].x,ps[0].y-ps[1].y)/startDistance));view.x=mid.x-(oldMid.x-gesture.view.x)*view.scale/gesture.view.scale;view.y=mid.y-(oldMid.y-gesture.view.y)*view.scale/gesture.view.scale;}
  e.preventDefault?.();applyView();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,e=>{
  // A child's implicit touch capture is released when the map takes over.
  // Only loss of the map's own capture ends its tracked gesture.
  if(event==='lostpointercapture'&&e.target!==viewport||!pointers.has(e.pointerId))return;
  pointers.delete(e.pointerId);
  const touchTap=event==='pointerup'&&!pointers.size&&touchGesture&&!gestureConsumed;
  if(event!=='pointerup'){gestureConsumed=true;tapTarget=null;}
  if(pointers.size)beginGesture();else gesture=null;
  if(touchTap){
   e.preventDefault?.();ignoreNativeClickUntil=performance.now()+500;
   const target=tapTarget;tapTarget=null;
   if(target)target.click?.();else foldBetaNote();
  }
 });
 viewport.addEventListener('click',e=>{if(e.target?.closest?.('.beta-map-note'))return;if(suppressClick||e.isTrusted&&e.detail>0&&performance.now()<ignoreNativeClickUntil){e.preventDefault();e.stopPropagation();suppressClick=false;}},true);
 viewport.addEventListener('wheel',e=>{if(e.target?.closest?.('.beta-node-note')||interactiveBook&&bookPage===null)return;e.preventDefault();foldBetaNote();zoomBetaTree(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.004),relative(e));},{passive:false});
 viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;const moves={ArrowLeft:[70,0],ArrowRight:[-70,0],ArrowUp:[0,70],ArrowDown:[0,-70]};if(moves[e.key]){e.preventDefault();view.x+=moves[e.key][0];view.y+=moves[e.key][1];applyView();}else if(['+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')fitBetaTree();else zoomBetaTree(e.key==='-'?.8:1.25);}});
 viewport.addEventListener('focusin',e=>{if(pointers.size||!e.target.matches?.(':focus-visible'))return;const branch=branches.find(b=>'beta-branch-'+b.id===e.target.id);if(branch){centerAt(branch);return;}const n=definitions.find(n=>'beta-node-'+n.id===e.target.id);if(!n)return;const b=bounds(),x=view.x+n.x*view.scale,y=view.y+n.y*view.scale;if(x<0||y<0||x+n.w*view.scale>b.w||y+88*view.scale>b.h)centerAt(n);});
 $('betaFit').onclick=fitBetaTree;$('betaFoldNote').onclick=()=>{foldBetaNote();$('beta-node-'+selected)?.focus?.({preventScroll:true});};
 viewport.addEventListener('click',e=>{if(e.target===viewport||e.target===mapWindow||e.target===$('betaTreeBoard'))foldBetaNote();});
 $('hubNotebookBtn').onclick=$('optionsScrapsBtn').onclick=()=>game.api.openInfo('betaScraps');$('closeBetaScrapsBtn').onclick=()=>{if(!interactiveBook||!backFromBook())game.api.closeInfo();};
 window.addEventListener('resize',()=>{
  if($('betaScrapsOverlay').style.display!=='grid'||!lastViewport)return;
  const b=bounds(),cx=(lastViewport.w/2-view.x)/view.scale,cy=(lastViewport.h/2-view.y)/view.scale;
  cancelBookTurn();cancelBetaGesture();view.x=b.w/2-cx*view.scale;view.y=b.h/2-cy*view.scale;applyView();
 });
 window.addEventListener('blur',cancelBetaGesture);
 for(const element of document.querySelectorAll?.('.beta-new-note,.beta-new-doodle figcaption')||[])handwrite(element);
 const api={scrapTreeLessonStage,betaTreeSnapshot,openBetaTreeView,foldBetaNote,handleBetaTreeKey,betaNodeState,buyBetaNode,renderBetaTree,selectBetaNode,fitBetaTree,zoomBetaTree,betaViewSnapshot,cancelBetaGesture};Object.assign(game.api,api);return api;
};
