/* ui: original v8 behavior, with explicit shared game dependencies. */
DoodleDefender.systems.ui = function createUiSystem(game) {
let lastStacks=null,lastInks=null;
const renderedValues=new WeakMap();
function text(node,value){
  value=String(value);if(renderedValues.get(node)!==value){node.textContent=value;renderedValues.set(node,value)}
}
function setMsg(t){game.dom.message.textContent=t}

function updateUI(){
  game.api.syncDesktopCursor?.();
  game.api.updateScoreHUD();
  game.dom.$('quickBuildBtn').hidden=!game.state.running;
  game.dom.$('hubToolBtn').hidden=!game.state.running;
  game.api.syncScrapTutorial();
  game.api.updateChapterBackground();
  const app=game.dom.$('app'),menu=!game.state.running&&game.dom.startOverlay.style.display!=='none',wasMenu=app.classList?.contains?.('menu-view');
  app.classList?.toggle('menu-view',menu);
  const progressNote=game.dom.$('splashProgress');
  if(progressNote){
    const scraps=game.api.notebookSnapshot?.()?.scraps||0,best=game.state.best||1,parts=[];
    if(best>1)parts.push('Best wave '+best);
    if(scraps>0)parts.push(scraps+' saved scrap'+(scraps===1?'':'s'));
    progressNote.hidden=!parts.length;
    if(parts.length)text(progressNote,parts.join(' · '));
  }
  if(typeof wasMenu==='boolean'&&wasMenu!==menu)game.api.resize();
  const overtime=game.dom.$('bossOvertime'),bossWave=game.state.wave%5===0;
  const active=game.state.running&&!game.state.betweenWaves&&!game.state.inUpgrade&&!game.api.waveFinaleActive();
  const fighting=bossWave&&game.api.bossWavePhase()==='fight',arrival=game.api.bossArrivalSnapshot();
  overtime.style.display=active&&(fighting||game.state.timeLeft===0)&&!(fighting&&game.api.bossTypeForWave()==='wobblechomp')?'block':'none';
  if(fighting)text(overtime,'Defeat '+game.api.monsterName(game.api.bossTypeForWave()));
  else if(arrival)text(overtime,game.api.monsterName(game.api.bossTypeForWave())+' arriving · '+Math.ceil(arrival.left)+'s');
  else if(game.state.timeLeft===0)text(overtime,'Clear the remaining monsters · '+game.state.enemies.filter(e=>e.hp>0).length+' left');
  game.dom.$('waveCountdown').style.display=fighting||arrival?'none':'';
  game.dom.timeBar.style.display=fighting||arrival?'none':'';
  const hit=game.state.floaters.findLast(f=>f.hitMarker&&f.t>0),notice=game.dom.$('hitNotice');
  notice.style.display=hit?'block':'none';
  if(hit)text(notice,hit.source+' −'+Number(hit.amount.toFixed(1)));
  text(game.dom.$('liveWave'),game.state.wave);
  text(game.dom.$('pressure'),Number(game.api.wavePressure().toFixed(1))+'×');
  text(game.dom.waveEl,game.state.wave);text(game.dom.scoreEl,game.state.score);text(game.dom.killsEl,game.state.kills);text(game.dom.luckEl,game.state.stats.luck);text(game.dom.bestEl,game.state.best);
  const whiteTool=game.api.whiteBrothersFightSnapshot?.();
  game.dom.inkBar.style.width=game.api.wobbleInfiniteInk?.()?'100%':(100*game.state.stats.ink/game.state.stats.maxInk)+'%';
  game.dom.hpBar.style.width=(100*game.state.player.hp/game.state.player.maxHp)+'%';
  game.dom.timeBar.style.width=(100*game.state.timeLeft/game.state.waveTime)+'%';
  text(game.dom.inkText,game.api.wobbleInfiniteInk?.()?'∞':Math.ceil(game.state.stats.ink)+' / '+Math.ceil(game.state.stats.maxInk));
  text(game.dom.$('inkLabel'),whiteTool?.white>0?'WHITEOUT':'INK');
  game.dom.inkBar.style.backgroundColor=whiteTool?.white>0?'#a89db4':'';
  if(whiteTool?.white>0){game.dom.inkBar.style.width=(100*whiteTool.white/90)+'%';text(game.dom.inkText,Math.ceil(whiteTool.white)+' / 90');}
  text(game.dom.hpText,Math.ceil(game.state.player.hp)+' / '+Math.ceil(game.state.player.maxHp));
  text(game.dom.timeText,Math.max(0,Math.ceil(game.state.timeLeft)));
  text(game.dom.rerollsEl,game.state.rerolls);
  game.dom.$('rerollBtn').disabled=game.state.rerolls<=0||!game.state.inUpgrade;
  const fhm=game.dom.$('freehandMeter'), fhb=game.dom.$('freehandBar'), fht=game.dom.$('freehandText');
  if(game.state.stats.freehandLevel>0){
    fhm.style.display='block';
    if(game.state.stats.freehandBank>0){
      fhb.style.width=(100*game.state.stats.freehandBank/game.state.stats.freehandBankSize)+'%';
      fht.textContent=Math.ceil(game.state.stats.freehandBank)+' free ink ready';
    }else{
      fhb.style.width=(100*game.state.stats.freehandCharge/game.state.stats.freehandThreshold)+'%';
      fht.textContent=Math.floor(game.state.stats.freehandCharge)+' / '+game.state.stats.freehandThreshold;
    }
  }else{
    fhm.style.display='none';
  }

  const stacks=Object.entries(game.state.stacks).slice(-9),stackKey=JSON.stringify(stacks);
  if(stackKey!==lastStacks){lastStacks=stackKey;
    game.dom.upgradeList.innerHTML='';
    stacks.forEach(([k,v])=>{
      const b=document.createElement('div');b.className='badge';b.textContent=game.api.paperLabel(k)+' ×'+v;game.dom.upgradeList.appendChild(b);
    });
  }
  const inkKey=JSON.stringify(game.state.inks);
  if(inkKey!==lastInks){lastInks=inkKey;
    game.dom.inkTags.innerHTML='';
    const names={fire:'🔥 Fire',frost:'❄ Frost',electric:'⚡ Electric',poison:'☠ Poison',blast:'💥 Blast',vampire:'🩸 Vampire',gravity:'🧲 Gravity',repulsion:'↔ Repulsion',void:'◉ Void',chaos:'🌈 Chaos'};
    Object.keys(game.state.inks).forEach(k=>{
      if(game.state.inks[k]>0){
        const t=document.createElement('div');t.className='inktag';t.textContent=names[k]+' '+game.api.roman(game.state.inks[k]);game.dom.inkTags.appendChild(t)
      }
    });
  }
}

function roman(n){return ['','I','II','III','IV','V'][n]||n}

let synergyQueue=[],synergySeen=new Set(),synergyCurrent=null,synergyRevealsEnabled=true;
function showSynergySplash(name,desc,major=false){
  if(synergySeen.has(name)){game.api.setMsg('Synergy active again: '+game.api.paperLabel(name));return}
  if(synergyCurrent?.name===name||synergyQueue.some(d=>d.name===name))return;
  synergyQueue.push({name,desc,major});
}
function synergyRevealActive(){return !!synergyCurrent}
function resetSynergyReveals(){synergyQueue=[];synergySeen.clear();synergyCurrent=null;game.dom.$('synergySplash').style.display='none'}
function setSynergyRevealsEnabled(enabled){synergyRevealsEnabled=!!enabled;if(!enabled){synergyQueue=[];synergyCurrent=null;game.dom.$('synergySplash').style.display='none'}}
function beginSynergyReveal(){
  if(game.state.paused||!synergyRevealsEnabled||synergyCurrent||game.api.bossEntranceActive())return false;
  // Active effects are the source of truth. Recover an unacknowledged reveal
  // even if its transient notification was cleared before combat resumed.
  for(const d of game.catalog.synergyDefs)if(game.state.synergies.has(d.name)&&!synergySeen.has(d.name)&&!synergyQueue.some(q=>q.name===d.name))synergyQueue.push({name:d.name,desc:d.desc,major:!!d.major});
  // A replaced effect may have removed a synergy before the next wave begins.
  synergyQueue=synergyQueue.filter(d=>game.state.synergies.has(d.name));
  if(!synergyQueue.length)return false;
  synergyCurrent=synergyQueue.shift();const d=synergyCurrent,box=game.dom.$('synergySplash');
  game.dom.$('synergySplashName').textContent=game.api.paperLabel(d.name);
  game.dom.$('synergySplashDesc').textContent=d.desc;
  game.dom.$('synergyRevealLabel').textContent=d.major?'MAJOR SYNERGY!':'NEW SYNERGY!';
  const def=game.catalog.synergyDefs.find(x=>x.name===d.name),source=String(def?.req||'');
  const ingredients=game.catalog.upgrades.filter(u=>{const key={'Fire Ink':'fire','Frost Ink':'frost','Electric Ink':'electric','Poison Ink':'poison','Gravity Ink':'gravity','Blast Ink':'blast','Vampire Ink':'vampire','Repulsion Ink':'repulsion','Void Ink':'void','Chaos Ink':'chaos'}[u.name];return key?source.includes('inks.'+key):source.includes("stacks['"+u.name+"']")});
  game.dom.$('synergyRevealArt').innerHTML=ingredients.map(u=>'<div class="synergy-ingredient">'+game.api.upgradeArtworkMarkup(u)+'<span>'+game.api.paperLabel(u.name)+'</span></div>').join('<b aria-hidden="true">+</b>');
  box.dataset.major=String(d.major);box.style.display='grid';game.api.endDraw?.();game.api.stopSoundEffects();
  game.dom.$('continueSynergyBtn').focus?.();return true;
}
function continueSynergyReveal(){
  if(!synergyCurrent)return;synergySeen.add(synergyCurrent.name);synergyCurrent=null;game.dom.$('synergySplash').style.display='none';
  if(!beginSynergyReveal())game.dom.$('pauseBtn').focus?.();
}

function upgradeEffect(name,n=game.state.stacks[name]||0){
  const loopDetails=(levels,other)=>{const t=game.api.loopUtilityTuning(levels+(game.state.stacks[other]||0));return (t.refund*100).toFixed(1)+'% paid ink back; '+(t.repair*100).toFixed(1)+'% missing HP repair (ink-spend cap); +'+(t.damage*100).toFixed(1)+'% damage inside'};
  const f=v=>Number(v.toFixed(2)),s=game.state.stats,t=game.api.supportInkTuning(n),r=game.api.remainingInkTuning(n);
  const effects={
    'Bigger Ink Tank':()=>`+${35*n} max ink`, 'Quick Refill':()=>`+${f(game.api.regenStackEffect('Quick Refill',n))} ink/s; diminishing returns`,
    'Under the Desk':()=>game.catalog.upgrades.find(u=>u.name==='Under the Desk').desc,
    'Margin of Error':()=>game.catalog.upgrades.find(u=>u.name==='Margin of Error').desc,
    "Stevie's Terrible Idea":()=>game.catalog.upgrades.find(u=>u.name==="Stevie's Terrible Idea").desc,
    'Spitball Express':()=>game.catalog.upgrades.find(u=>u.name==='Spitball Express').desc,
    'Red Pen Corrections':()=>game.catalog.upgrades.find(u=>u.name==='Red Pen Corrections').desc,
    'Thick Ink':()=>`+${20*n} base wall HP`, 'First Aid':()=>`+${18*n} max HP; heals 18 per level`,
    'Fine Tip':()=>`${f((1-Math.pow(.9,n))*100)}% cheaper strokes (multiplicative)`,
    'Lucky Scribble':()=>`+${8*n} Luck — better rarity odds on rewards and rerolls`,
    'Clean Erasing':()=>`+${10*n} percentage points to erasing recovery; 60% cap, reduced by wall damage`,
    'Recycling':()=>`+${5*n} ink per kill; shared 8 ink/s budget`, 'Closed Loop':()=>`+${40*n}% closed-wall durability; `+loopDetails(n,'Fortress Geometry'),
    'Architect':()=>`+${15*n}% durability per intersection`, 'Patchwork':()=>`+${18*n} HP per repaired wall`,
    'Doodle Stitch':()=>`One-time unlock: connect open wall ends; connector HP 75% / 50% / 25% / then 0%; normal ink cost, old damage and lifetime retained`,
    'Patch Job':()=>`Up to ${2.5*n} HP per wall per kill; shared 10 HP/s budget`, 'Freehand':()=>`${40+(n-1)*20} free-ink bank; charge with ${s.freehandThreshold} spent ink`,
    'Living Fountain Pen':()=>`×${f(game.api.regenStackEffect('Living Fountain Pen',n))} ink regeneration; diminishing returns`,
    'Bottomless Pen':()=>`+${40*n} max ink; +${f(game.api.regenStackEffect('Bottomless Pen',n))} ink/s; diminishing returns`, 'Fortress Geometry':()=>`+${50*n}% closed-wall durability; `+loopDetails(n,'Closed Loop'),
    'Bandages':()=>`+${8*n} HP healed between waves`, 'Helmet':()=>`${f(Math.min(.55,.1*n)*100)}% damage reduction (cap 55%)`,
    'Electric Rocks':()=>`Level ${Math.min(6,n)}: paper balls charge a 48px wall patch for 2.4s; Electric Ink bursts hit up to 8 monsters for ${3+Math.min(6,n)} damage, with 1.1s wall recovery`,
    'Pocket Rocks':()=>`Paper-ball strength ×${n}; damage gains diminish toward 30 base damage, while Doodle Notes add throwing tricks; faster throws are preserved`,
    'Better Rocks':()=>`Paper-ball strength ×${n}; damage gains diminish toward 30 base damage, while Doodle Notes add throwing tricks; faster throws are preserved`,
    'Emergency Medicine':()=>`Up to ${2*n} HP per kill; shared 4.5 HP/s combat budget`, 'Really Good Rocks':()=>`Paper-ball strength ×${n}; damage gains diminish toward 30 base damage, while Doodle Notes add throwing tricks; faster throws are preserved`,
    'Stevie Has Had Enough':()=>`Paper-ball strength ×${n}; damage gains diminish toward 30 base damage, while Doodle Notes add throwing tricks; faster throws are preserved`,
    'Loaded Deck':()=>`One-time unlock: normal rewards are Uncommon or better`,
    'Reroll Coupon':()=>`+2 rerolls per level (inventory cap 5)`,
    'Collector':()=>`One-time unlock: ×1.8 selection weight for unowned upgrades`,
    'Greedy Goblin':()=>`One-time unlock: 4 normal reward choices`,
    'Fire Ink':()=>`${3+3*n} burn damage/s for ${f(1.5+.6*n)}s; synergies can boost this${game.state.stats.backdraft?' · BACKDRAFT: erase swollen walls to vent a flame front':''}`,
    'Frost Ink':()=>`${f(t.frostSlow*100)}% contact slow; freeze after ${f(t.frostCharge)}s contact for ${f(t.frostDuration)}s (half on bosses); 1.5s thaw recovery${game.state.stats.iceberg?' · ICEBERG: 4× wall HP; erasers cut through':''}`,
    'Poison Ink':()=>`${f(1+.55*n)} poison stacks/s on contact (cap 6); ${f((2+2.5*n)*.24)} damage/s per poison stack`,
    'Repulsion Ink':()=>`${r.repulsionDamage} impact damage and ${r.repulsionPush}px safe shove after every 0.8s contact; 0.12s stagger; bosses halve shove and stagger`,
    'Electric Ink':()=>{const t=game.api.electricTuning(n);return `${f(t.damage)} source damage; each jump retains 72% damage; up to ${t.count} additional enemies, ${t.range}px per hop within 360px of the source. Shared ${f(t.cooldown)}s hit recovery, ${f(t.stun)}s shock (bosses half), 1.25s shock recovery. Synergies cap at 8 jumps and 220px per hop.${game.state.stats.tesla?' · TESLA: 2s wall volleys, up to 8 targets, 160px, '+f(t.damage*4)+' damage each':''}`},
    'Blast Ink':()=>`${35+20*n} explosion damage; ${70+12*n}px radius; requires a 30px wall armed for 0.5s; synergies can boost this`,
    'Vampire Ink':()=>`${t.vampireDps} life-drain damage/s on contact; heals up to ${Number((t.vampireDps*t.vampireHeal).toFixed(3))} HP/s from actual damage, sharing the 4.5 HP/s budget`,
    'Gravity Ink':()=>`${t.gravityPull}px/s pull within ${t.gravityRange}px (range cap 64px; 60% pull on other bosses). No lingering slow, damage bonus or reduced wall bites. King Doodle is immune; his returnable shots get a slight wall nudge within 28px (maximum 8px per shot)`,
    'Void Ink':()=>`${r.voidDps} Void damage/s; executes ordinary enemies below ${f(r.voidExecute*100)}% HP (cap 30%); bosses take damage without execution`,
    'Chaos Ink':()=>`One random ink after every ${f(r.chaosInterval)}s contact; every roll works and adds ${r.chaosDamage} impact damage; rolls scale with Chaos level`,
    'Death Ink':()=>`+${5*n} base wall damage/s; +${f(Math.min(.4,.16+.04*n)*100)}% physical damage against enemies at half health or lower (cap 40%)`
  };
  return effects[name]?effects[name]():game.catalog.upgrades.find(u=>u.name===name)?.desc||'Active';
}
let activeInfo=null,pausedBeforeInfo=false,focusBeforeInfo=null,returnInfo=[];
const buildTabs=['tool','upgrades','synergies','stats'];
function selectBuildTab(id,focus=false){
 if(!buildTabs.includes(id))return false;
 for(const name of buildTabs){const active=name===id,button=game.dom.$('buildTab-'+name);button.setAttribute?.('aria-selected',String(active));button.tabIndex=active?0:-1;game.dom.$('buildPanel-'+name).hidden=!active;}
 game.dom.$('buildInspectorBody').scrollTop=0;if(focus)game.dom.$('buildTab-'+id).focus?.({preventScroll:true});return true;
}
for(const [index,id] of buildTabs.entries()){
 const button=game.dom.$('buildTab-'+id);button.onclick=()=>selectBuildTab(id);
 button.addEventListener('keydown',e=>{const next=e.key==='ArrowRight'?(index+1)%buildTabs.length:e.key==='ArrowLeft'?(index+buildTabs.length-1)%buildTabs.length:e.key==='Home'?0:e.key==='End'?buildTabs.length-1:null;if(next!==null){e.preventDefault();selectBuildTab(buildTabs[next],true);}});
}
function renderBuild(){
  selectBuildTab('tool');game.api.renderTool('buildTool');
  const s=game.state.stats,f=v=>Number(v.toFixed(2));
  const totals=[['Max ink',s.maxInk],['Ink regeneration',f(s.inkRegen)+' /s'],['Stroke cost',f(s.lineCost)+' ink/pixel'],
    ['Wall damage',f(s.wallDamage*game.api.inkColorFactor('red'))+' /s'],['Base wall HP',f(s.wallHp*game.api.inkColorFactor('gray'))],['Wall lifetime',s.wallLife+'s'],['Line width',s.lineWidth+'px'],
    ['Closed-wall multiplier','×'+f(s.closedBonus)],['Intersection bonus',f(s.intersectBonus*100)+'% each'],
    ['Stevie max HP',game.state.player.maxHp],['Damage reduction',f(s.playerArmor*100)+'%'],
    ['Doodle Scraps',Object.values(game.api.paperPayload()).reduce((sum,n)=>sum+n,0)+' collected'],['Throw reach',Math.round(game.api.paperRange())+'px'],['Paper-ball damage',f(s.rockDamage*game.api.inkColorFactor('brown'))],['Throw interval',s.rockRate?f(game.api.paperThrowInterval())+'s':'Not unlocked'],
    ['Walls per stroke',1],['Erase recovery',Math.round(s.eraseRefund*100)+'%'],['Ink per kill',s.refund],['Healing per kill',s.killHeal+' HP'],
    ['Between-wave healing',(5+s.playerRegen)+' HP'],['Luck',s.luck],['Rerolls available',game.state.rerolls],['Combat healing budget','4.5 HP/s'],['Kill ink refund budget','8 ink/s'],['Kill wall repair budget','10 HP/s shared']];
  const bottle=game.api.activeInkColor();totals.unshift(['Ink bottle',bottle?bottle.name+' · rank '+bottle.rank+' · +'+bottle.rank+'% '+bottle.benefit:'Graphite · no color bonus']);
  game.dom.$('buildInkBottle').textContent=bottle?bottle.name+' · Rank '+bottle.rank+' · +'+bottle.rank+'% '+bottle.benefit:'Graphite ink · No color bottle equipped';
  const highlights=[['Wall damage',f(s.wallDamage*game.api.inkColorFactor('red'))+' /s'],['Wall HP',f(s.wallHp*game.api.inkColorFactor('gray'))],['Ink capacity',f(s.maxInk)],['Ink refill',f(s.inkRegen)+' /s'],['Paper damage',f(s.rockDamage*game.api.inkColorFactor('brown'))],['Throw interval',s.rockRate?f(game.api.paperThrowInterval())+'s':'Not unlocked']];
  game.dom.$('buildHighlights').innerHTML=highlights.map(([name,value])=>'<div><span>'+name+'</span><strong>'+value+'</strong></div>').join('');
  game.dom.$('buildLuck').textContent='Your Luck: '+s.luck+'. '+game.api.luckExplanation();
  game.dom.$('buildStats').innerHTML=totals.map(([name,value])=>`<div class="build-stat">${name}<strong>${value}</strong></div>`).join('');
  game.dom.$('buildUpgrades').innerHTML=Object.entries(game.state.stacks).map(([name,n])=>{
    const u=game.catalog.upgrades.find(u=>u.name===name);
    return `<article class="build-entry"><h4>${game.api.paperLabel(name)} ×${n}</h4><p>${u?.desc||''}</p><p class="build-effect">${upgradeEffect(name,n)}</p></article>`;
  }).join('')||'<p>No upgrades yet. Earn your first one after a wave.</p>';
  game.dom.$('buildSynergies').innerHTML=game.catalog.synergyDefs.filter(def=>game.state.synergies.has(def.name)).map(def=>
    `<article class="build-entry"><h4>${def.major?'★ ':''}${game.api.paperLabel(def.name)}</h4><p>${def.desc}</p></article>`).join('')||'<p>No active synergies yet. Combine ink families and upgrades to unlock them.</p>';
  game.dom.$('buildDoodleScraps').innerHTML=game.api.doodleCatalogue().filter(n=>game.api.noteLevel(n.id)>0).map(n=>'<article class="build-entry"><h4>'+n.name+' ×'+game.api.noteLevel(n.id)+'</h4><p>'+n.rarity+' · '+n.desc+'</p></article>').join('')||'<p>No Doodle Scraps collected yet. Find them during a run after unlocking their Notebook project.</p>';
}
const infoButtons={desktopQuit:'desktopQuitCancel',whiteBrothers:'closeWhiteBrothersBtn',discoveries:'closeDiscoveriesBtn',betaScraps:'closeBetaScrapsBtn',backup:'closeBackupBtn',report:'closeReportBtn',doodle:'doodleTitle',lesson:'lessonTitle',hub:'closeHubBtn',pause:'resumeBtn',build:'closeBuildBtn',changelog:'closeChangelogBtn',compendium:'closeCompendiumBtn',monsterIntro:'continueMonsterIntroBtn',options:'closeOptionsBtn',statistics:'closeStatisticsBtn'};
function infoOpen(){return activeInfo!==null}
function openInfo(kind){
  if(kind==='pause'&&(!game.state.running||game.dom.startOverlay.style.display!=='none'))return;
  if(kind==='notebook')kind='betaScraps';
  if(game.api.wobbleRepairActive?.())return;
  if(activeInfo===kind||activeInfo==='monsterIntro')return;
  if(activeInfo){const history=[...returnInfo,...(['pause','hub','options'].includes(activeInfo)?[activeInfo]:[])];closeInfo(false);returnInfo=history.at(-1)===kind?history.slice(0,-1):history;}
  game.api.endDraw();pausedBeforeInfo=game.state.paused;focusBeforeInfo=document.activeElement;
  game.state.paused=true;activeInfo=kind;
  game.dom.$('pauseBtn').textContent='Resume';game.dom.$('pauseBtn').setAttribute?.('aria-label','Resume');game.dom.$('pauseBtn').title='Resume';
  if(kind==='pause'){
    game.api.renderGameSpeed();
    game.api.renderScorecard('pauseScorecard');game.dom.$('pauseScoreTitle').textContent='Scorecard · '+game.state.score.toLocaleString('en-US')+' points';
    game.dom.$('quitConfirmation').hidden=true;game.dom.$('pauseActions').hidden=false;
    game.dom.$('pauseSummary').textContent='Wave '+game.state.wave+' · '+game.state.tool.name+' · '+game.api.notebookSnapshot().runScraps+' scraps earned';
  }
  if(kind==='build')renderBuild();
  if(kind==='discoveries')game.api.renderDiscoveries(true);
  if(kind==='compendium')game.api.renderCompendium();
  if(kind==='betaScraps')game.api.renderBetaTree();
  if(kind==='options')game.api.renderOptions();
  if(kind==='report')game.api.renderProblemReport();
  if(kind==='backup')game.api.renderSaveBackup();
  if(kind==='statistics')game.api.renderStatistics();
  game.dom.$(kind+'Overlay').style.display='grid';game.api.updateScoreHUD();
  if(kind==='build')selectBuildTab('tool');
  if(kind==='betaScraps')game.api.openBetaTreeView();
  if(kind==='whiteBrothers')game.api.startWhiteBrothersPreview();
  game.dom.$(infoButtons[kind]).focus?.({preventScroll:true});
  const cards=game.dom.$(kind+'Overlay').querySelector?.('.build-box');
  if(cards)cards.scrollTop=0;
  if(kind==='monsterIntro')game.dom.$('monsterIntroCards').scrollTop=0;
  game.api.prepareDesktopPages?.(kind);if(kind==='options')game.api.resetSettingsBook?.();game.api.syncScrapTutorial();
  game.api.updateStevieGuides?.();
}
function closeInfo(back=true){
  if(!activeInfo)return;
  const kind=activeInfo,history=returnInfo,goBack=back&&history.at(-1);
  if(kind==='whiteBrothers')game.api.stopWhiteBrothersPreview();
  if(kind==='betaScraps'){if(game.api.scrapLessonPending()&&game.api.notebookSnapshot().betaPencilClaimed)game.api.finishScrapTutorial();game.api.cancelBetaGesture();}returnInfo=[];activeInfo=null;game.state.paused=pausedBeforeInfo;
  game.dom.$(kind+'Overlay').style.display='none';game.api.updateScoreHUD();
  if(kind==='lesson')game.api.dismissFirstLesson?.();
  if(kind==='doodle')game.api.dismissDoodleChoice?.();
  game.dom.$('pauseBtn').textContent='Pause';game.dom.$('pauseBtn').setAttribute?.('aria-label','Pause');game.dom.$('pauseBtn').title='Pause';
  if(goBack){openInfo(goBack);returnInfo=history.slice(0,-1);return}
  game.api.syncScrapTutorial();
  if(kind==='monsterIntro'||(focusBeforeInfo?.getClientRects&&focusBeforeInfo.getClientRects().length===0))game.dom.$(game.state.running?'pauseBtn':'splashHubBtn').focus?.();else focusBeforeInfo?.focus?.();
}
function handleInfoKey(e){
  if(game.api.handleStevieGuideKey?.(e))return;
  if(e.repeat&&game.api.controlKey('pause',e))return;
  if(game.api.firstLessonActive?.()){if(e.key==='Escape'){e.preventDefault?.();game.api.finishFirstLesson();return;}}
  if(game.api.wobbleRepairActive?.()){if(e.key==='Tab'){const panel=game.dom.$('wobbleRepairOverlay'),buttons=Array.from(panel.querySelectorAll?.('button')||[]).filter(b=>!b.hidden&&!b.disabled&&!b.closest('[hidden]'));const i=buttons.indexOf(document.activeElement);e.preventDefault?.();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus?.()}return;}
  if(synergyRevealActive()){
    if(e.key==='Tab'){e.preventDefault?.();game.dom.$('continueSynergyBtn').focus?.()}
    if(e.key==='Escape'){e.preventDefault?.();continueSynergyReveal()}
    return;
  }
  if(!activeInfo){
    if(game.api.controlKey('pause',e)&&!e.repeat&&!e.target?.isContentEditable&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)&&game.state.running&&!game.state.inUpgrade&&!game.state.betweenWaves&&!game.state.awaitingSpec){e.preventDefault();openInfo('pause')}
    return;
  }
  if(activeInfo==='betaScraps'&&game.api.handleBetaTreeKey(e))return;
  if(activeInfo==='options'&&e.key==='Escape'&&game.api.settingsBookBack?.()){e.preventDefault();return;}
  if(e.key==='Escape'||activeInfo==='pause'&&game.api.controlKey('pause',e)&&!e.repeat){
    e.preventDefault();
    if(activeInfo==='pause'&&!game.dom.$('quitConfirmation').hidden){game.dom.$('cancelQuitBtn').onclick();return}
    if(activeInfo==='monsterIntro')game.api.continueMonsterIntro();else closeInfo();
  }
  if(e.key==='Tab'){
    const overlay=game.dom.$(activeInfo+'Overlay');
    const controls=Array.from(overlay.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]')).filter(el=>!el.getClientRects||el.getClientRects().length>0);
    const first=controls[0],last=controls.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
}
function openCompendium(){openInfo('compendium')}
function closeCompendium(){if(activeInfo==='compendium')closeInfo()}
function openBuild(){openInfo('build')}
function closeBuild(){if(activeInfo==='build')closeInfo()}
function openChangelog(){openInfo('changelog')}
function closeChangelog(){if(activeInfo==='changelog')closeInfo()}

const api = { selectBuildTab, synergyRevealActive, resetSynergyReveals, setSynergyRevealsEnabled, beginSynergyReveal, continueSynergyReveal, openInfo, closeInfo, infoOpen, handleInfoKey, openCompendium, closeCompendium, openChangelog, closeChangelog, upgradeEffect, renderBuild, openBuild, closeBuild, setMsg, updateUI, roman, showSynergySplash };
Object.assign(game.api, api);
return api;
};
