const RATIO=320/224;
const PLAY_SCENES=new Set(['select','vs','fight','preparing','mini','rematch','continue','ending']);
/** Pure viewport calculation, also used by the phone-size regression checks. */
export function gameLayout({width,height,touch=false,immersive=false,safe={},scene='fight'}) {
 const left=safe.left||0,right=safe.right||0,top=safe.top||0,bottom=safe.bottom||0;
 if(!immersive) { const ratio=scene==='fight'?16/9:RATIO; const scale=Math.max(.2,Math.min((width-32)/320,(height-(width<700?240:180))/224));const w=320*scale;return {width:w,height:w/ratio,x:0,y:0,portrait:height>width}; }
 const portrait=height>=width;
 if(!portrait) return {width,height,x:0,y:0,portrait:false};
 const usableW=Math.max(100,width-left-right),toolbar=48;
 const controlHeight=touch&&portrait?218:0,sideSpace=touch&&!portrait?280:0;
 const availableW=Math.max(100,usableW-sideSpace-12),availableH=Math.max(80,height-top-bottom-toolbar-controlHeight-12);
 const w=Math.min(availableW,availableH*RATIO),h=w/RATIO;
 return {width:w,height:h,x:left+(usableW-w)/2,y:top+toolbar+(availableH-h)/2,portrait};
}
export function createMobileUI({screen,onPause,onMenu,onAction,onReset,getScene,onLayout}) {
 const body=document.body,root=document.documentElement;
 const coarse=matchMedia('(pointer: coarse)');let manual=false,nativeWasOpen=false,touchOverride=null;
 function isTouch(){return touchOverride??(coarse.matches||navigator.maxTouchPoints>0);}
 function safeArea(){const css=getComputedStyle(root);return Object.fromEntries(['left','right','top','bottom'].map(k=>[k,parseFloat(css.getPropertyValue('--safe-'+k))||0]));}
 function fit(){
  const viewport=window.visualViewport,w=viewport?.width||innerWidth,h=viewport?.height||innerHeight;
  root.style.setProperty('--game-vw',w+'px');root.style.setProperty('--game-vh',h+'px');
  const touch=isTouch();body.classList.toggle('touch',touch);
  const immersive=PLAY_SCENES.has(getScene())&&(manual||!!document.fullscreenElement||touch);
  body.classList.toggle('immersive',immersive);body.classList.toggle('phone-portrait',h>=w);
  const box=gameLayout({width:w,height:h,touch,immersive,safe:safeArea(),scene:getScene()});
  screen.style.width=box.width+'px';screen.style.height=box.height+'px';
  onLayout?.(box);
  screen.style.left=immersive?box.x+'px':'';screen.style.top=immersive?box.y+'px':'';
  document.getElementById('mobile-expand').textContent=document.fullscreenElement?'Réduire ↙':'Plein écran ↗';
  document.getElementById('rotate-hint').hidden=!(immersive&&touch&&box.portrait);
 }
 async function enter(){
  manual=true;fit();
  if(!document.fullscreenElement&&root.requestFullscreen){try{await root.requestFullscreen({navigationUI:'hide'});}catch{/* CSS immersive mode remains available on Safari and restricted browsers. */}}
  if(isTouch()&&document.fullscreenElement){try{await window.screen.orientation?.lock?.('landscape');}catch{}}
  fit();
 }
 async function exit(){manual=false;if(document.fullscreenElement){try{await document.exitFullscreen();}catch{}}fit();}
 document.getElementById('fullscreen').onclick=()=>manual||document.fullscreenElement?exit():enter();
 document.getElementById('mobile-expand').onclick=()=>document.fullscreenElement?exit():enter();
 document.getElementById('mobile-menu').onclick=async()=>{onReset();onMenu();await exit();window.scrollTo(0,0);};
 document.getElementById('mobile-pause').onclick=()=>onPause();
 document.getElementById('mobile-action').onclick=()=>onAction();
 document.addEventListener('fullscreenchange',()=>{if(nativeWasOpen&&!document.fullscreenElement)manual=false;nativeWasOpen=!!document.fullscreenElement;onReset();fit();});
 addEventListener('resize',()=>{onReset();fit();});window.visualViewport?.addEventListener('resize',fit);
 addEventListener('orientationchange',()=>{onReset();onPause(true);fit();});coarse.addEventListener?.('change',fit);
 const toggle=document.getElementById('touch-toggle');toggle.checked=isTouch();toggle.onchange=()=>{touchOverride=toggle.checked;onReset();fit();};
 fit();
 return {fit,enter,exit,isTouch,update(){fit();},launch(){if(isTouch())enter();}};
}
