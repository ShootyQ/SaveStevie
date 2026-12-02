/* Native desktop preferences; web/Android keep their existing presentation. */
DoodleDefender.systems.desktopDisplay=function(game){
 const bridge=window.stevieDesktop;
 let preferences={mode:'windowed',resolution:'1280x720',uiScale:1,renderScale:1,fullscreenRenderHeight:null,frameLimit:60},lastDraw=-Infinity,busy=false;
 const presets=[1080,900,720,540];
 let monitor=null;
 function nativeHeight(){
  const height=monitor?.height||1080;
  const width=monitor?.width||1920;
  // The desktop battlefield has a CSS size cap. Compare presets against its
  // actual native backing size when fullscreen, including OS and UI scaling.
  const canvas=game.dom.canvas;
  if(preferences.mode==='fullscreen'&&canvas?.clientHeight){
   return Math.min(height,Math.floor(canvas.clientHeight*Math.min(2,window.devicePixelRatio||1)));
  }
  return Math.min(height,Math.round(width*9/16));
 }
 function fullscreenHeight(){
  if(preferences.fullscreenRenderHeight!=null)return preferences.fullscreenRenderHeight;
  if(preferences.renderScale===1)return 0;
  const height=nativeHeight(),available=presets.filter(value=>value<height);
  const closest=available.reduce((best,value)=>Math.abs(value-height*preferences.renderScale)<Math.abs(best-height*preferences.renderScale)?value:best,height);
  return closest===height?0:closest;
 }
 function showModeFields(mode){
  const fullscreen=mode==='fullscreen';
  game.dom.$('desktopWindowSizeField').hidden=fullscreen;
  game.dom.$('desktopQualityField').hidden=fullscreen;
  game.dom.$('desktopFullscreenField').hidden=!fullscreen;
  const picker=game.dom.$('desktopFullscreenResolution');
  const available=presets.filter(height=>height<=nativeHeight());
  picker.innerHTML='<option value="0">Native</option>'+available.map(height=>`<option value="${height}">${height}p</option>`).join('');
  const target=fullscreenHeight();
  picker.value=String(available.includes(target)?target:0);
 }
 function renderDesktopDisplay(snapshot){
  const section=game.dom.$('desktopDisplaySection');section.hidden=!bridge;if(!bridge)return;
  if(snapshot?.preferences)preferences={...snapshot.preferences};
  for(const [key,id] of [['mode','desktopWindowMode'],['resolution','desktopResolution'],['uiScale','desktopUiScale'],['renderScale','desktopRenderScale'],['frameLimit','desktopFrameLimit']])game.dom.$(id).value=String(preferences[key]);
  monitor=snapshot?.screenPixels||snapshot?.screenSize||monitor;
  showModeFields(preferences.mode);
  const size=snapshot?.windowSize,screen=snapshot?.screenPixels||snapshot?.screenSize;
  const fullscreen=snapshot?.fullscreen===true;
  const scaling=snapshot?.scaleFactor&&snapshot.scaleFactor!==1?' · '+Math.round(snapshot.scaleFactor*100)+'% display scaling':'';
  game.dom.$('desktopDisplayStatus').textContent=(fullscreen&&screen?'Fullscreen · '+screen.width+' × '+screen.height+' physical pixels'+scaling:size?'Window · '+size.width+' × '+size.height:'Choose your display settings.')+(snapshot?.saved===false?' Changes work for this visit; settings could not be saved.':'');
 }
 async function applyDesktopDisplay(reset=false){
  if(!bridge||busy)return;busy=true;game.dom.$('desktopApplyDisplay').disabled=true;
  try{
   const input=reset?{mode:'windowed',resolution:'1280x720',uiScale:1,renderScale:1,fullscreenRenderHeight:0,frameLimit:60}:{mode:game.dom.$('desktopWindowMode').value,resolution:game.dom.$('desktopResolution').value,uiScale:Number(game.dom.$('desktopUiScale').value),renderScale:Number(game.dom.$('desktopRenderScale').value),frameLimit:Number(game.dom.$('desktopFrameLimit').value)};
   if(!reset&&input.mode==='fullscreen')input.fullscreenRenderHeight=Number(game.dom.$('desktopFullscreenResolution').value);
   const snapshot=await bridge.applyDisplay(input);renderDesktopDisplay(snapshot);lastDraw=-Infinity;game.api.resize?.();
  }catch{game.dom.$('desktopDisplayStatus').textContent='Could not apply display settings. Please try again.';}
  finally{busy=false;game.dom.$('desktopApplyDisplay').disabled=false;}
 }
 function desktopRenderScale(nativePixels){
  if(!bridge)return 1;
  if(preferences.mode!=='fullscreen')return preferences.renderScale;
  const height=fullscreenHeight();
  return height&&nativePixels?Math.min(1,height/nativePixels):1;
 }
 function updateDesktopRenderSize(){
  const status=game.dom.$('desktopRenderSize');
  if(status)status.textContent=bridge&&preferences.mode==='fullscreen'?'Game render size · '+game.dom.canvas.width+' × '+game.dom.canvas.height:'';
 }
 function shouldDrawDesktopFrame(time){
  if(!bridge||!preferences.frameLimit)return true;const interval=1000/preferences.frameLimit;
  if(time-lastDraw<interval-.01)return false;lastDraw=Number.isFinite(lastDraw)?Math.max(lastDraw+interval,time-((time-lastDraw)%interval)):time;return true;
 }
 const api={renderDesktopDisplay,applyDesktopDisplay,desktopRenderScale,updateDesktopRenderSize,shouldDrawDesktopFrame};Object.assign(game.api,api);
 game.dom.$('desktopApplyDisplay').onclick=()=>applyDesktopDisplay();game.dom.$('desktopResetDisplay').onclick=()=>applyDesktopDisplay(true);
 game.dom.$('desktopWindowMode').onchange=()=>showModeFields(game.dom.$('desktopWindowMode').value);
 renderDesktopDisplay();if(bridge){bridge.getDisplay().then(snapshot=>{renderDesktopDisplay(snapshot);game.api.resize?.();}).catch(()=>{game.dom.$('desktopDisplayStatus').textContent='Desktop settings are temporarily unavailable.';});bridge.onDisplayChanged(snapshot=>{renderDesktopDisplay(snapshot);game.api.resize?.();});}
 return api;
};
