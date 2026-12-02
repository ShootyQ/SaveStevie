/* A brief studio ident, never a loading gate or a replay on returning to menu. */
(() => {
 'use strict';
 const intro=document.getElementById('studioIntro'),logo=document.getElementById('studioIntroLogo');
 if(!intro||!logo||!document.body)return;
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){intro.hidden=true;return;}
 let finished=false,hold,exit,waiting,previousFocus,locked=[];
 const skip=document.getElementById('skipStudioIntro');
 function finish(){
  if(finished)return;finished=true;clearTimeout(hold);clearTimeout(exit);clearTimeout(waiting);
  intro.hidden=true;intro.classList.remove('studio-intro-visible','studio-intro-leaving');
  for(const [element,inert] of locked)element.inert=inert;
  document.removeEventListener('keydown',onKey,true);
  const target=previousFocus&&previousFocus!==document.body?previousFocus:document.getElementById('startBtn');
  target?.focus({preventScroll:true});
 }
 function leave(){
  if(finished)return;clearTimeout(hold);intro.classList.add('studio-intro-leaving');exit=setTimeout(finish,400);
 }
 function onKey(event){if(event.ctrlKey||event.altKey||event.metaKey||event.key==='Tab'||event.repeat)return;event.preventDefault();event.stopImmediatePropagation();finish();}
 function show(){
  if(finished)return;clearTimeout(waiting);
  intro.classList.add('studio-intro-visible');hold=setTimeout(leave,1800);
 }
 function begin(){
  previousFocus=document.activeElement;
  locked=[...document.body.children].filter(e=>e!==intro&&!['SCRIPT','STYLE','LINK'].includes(e.tagName)).map(e=>[e,e.inert]);
  for(const [element] of locked)element.inert=true;
  intro.hidden=false;skip.focus({preventScroll:true});
  document.addEventListener('keydown',onKey,true);
 }
 begin();
 intro.addEventListener('click',finish);
 logo.addEventListener('error',finish,{once:true});
 logo.addEventListener('load',()=>{if(logo.decode)logo.decode().then(show,finish);else show();},{once:true});
 waiting=setTimeout(finish,1200); // Missing/slow art must never hold up the menu.
 logo.src=document.getElementById('studioLogoPreload')?.getAttribute('href')||'assets/branding/shootyq-labs-logo.png';
})();
