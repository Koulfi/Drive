const $=id=>document.getElementById(id);
export function createMenu({audio,input,launch,home,characters,getCharacter}){
 const choices=[...document.querySelectorAll('#lobby [data-mode]')];
 const options=$('options'),guide=$('guide'),listen=$('listen');
 const cast=$('voice-cast'),cue=$('voice-cue');
 for(const ch of characters)cast.add(new Option(ch.name,ch.id));
 const audition=()=>characters[cast.selectedIndex]||getCharacter();
 let cursor=0,preview=false;
 function select(i,play=false){
  if(i===cursor)return;
  choices[cursor].classList.remove('selected');cursor=i;
  choices[cursor].classList.add('selected');
  if(play)audio.play('move');
 }
 function stopPreview(){
  if(!preview)return;
  audio.music(false);preview=false;listen.textContent='Écouter le thème';
 }
 function start(mode){
  stopPreview();input.reset();document.activeElement?.blur();
  audio.play('ok');launch(mode);
 }
 for(const [i,el] of choices.entries()){
  el.onpointerenter=e=>{if(e.pointerType==='mouse')select(i);};
  el.onfocus=()=>select(i);
  el.onclick=()=>start(el.dataset.mode);
 }
 $('home').onclick=home;
 function open(dialog){
  // A preview must never replace the soundtrack of a running match.
  listen.hidden=['fight','mini'].includes(document.body.dataset.scene);
  if(dialog===options)cast.value=getCharacter().id;
  input.reset();dialog.showModal();
 }
 $('options-open').onclick=()=>open(options);
 $('guide-open').onclick=()=>open(guide);
 for(const dialog of [guide,options]){
  dialog.onclose=()=>{stopPreview();audio.voices.stop(0);input.reset();document.activeElement?.blur();};
  dialog.onclick=e=>{
   if(e.target!==dialog)return;
   const r=dialog.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  };
 }
 $('filter').onchange=e=>document.body.classList.toggle('crt',e.target.checked);
 for(const name of ['music','fx','voice']){
  const slider=$(name+'-volume');
  const set=()=>{
   slider.nextElementSibling.value=slider.value;
   audio.setVolume(name,Number(slider.value)/100);
  };
  try{const saved=localStorage.getItem('furie98.'+name);if(saved!==null)slider.value=saved;}catch{}
  set();slider.oninput=set;
  slider.onchange=()=>{
   try{localStorage.setItem('furie98.'+name,slider.value);}catch{}
   if(name==='fx')audio.play('hitL');
   if(name==='voice')audio.voice(audition(),cue.value,0);
  };
 }
 function enable(){if(audio.muted)audio.toggleMute();else if(!audio.ready)audio.init();}
 listen.onclick=()=>{
  if(preview){stopPreview();return;}
  enable();audio.score.intensity=0;audio.music(true,Math.max(0,+$('arena').value));
  preview=true;listen.textContent='Arrêter la musique';
 };
 $('arena').onchange=()=>{if(preview)audio.music(true,Math.max(0,+$('arena').value));};
 function hearVoice(){
  enable();
  audio.voice(audition(),cue.value,0);
 }
 $('voice-test').onclick=hearVoice;
 for(const [id,delta] of [['voice-prev',-1],['voice-next',1]]){
  $(id).onclick=()=>{
   cast.selectedIndex=(cast.selectedIndex+delta+characters.length)%characters.length;
   hearVoice();
  };
 }
 const dodge=document.querySelector('[data-k=dodge]'),hint=dodge.querySelector('small');
 const provoke=document.querySelector('[data-k=taunt]');
 function updateDodge(match){
  const player=match.f[0];
  const ready=String(match.phase==='fight'&&player.free&&!player.tauntT&&!player.invul);
  if(provoke.dataset.ready!==ready)provoke.dataset.ready=ready;
  const msg=match.phase==='fight'?match.f[0].dodgeStatus:'Attente';
  if(hint.textContent!==msg){hint.textContent=msg;dodge.dataset.ready=String(msg==='Prête');}
 }
 return {
  modal:()=>options.open||guide.open||$('dojo').open,
  toggleFilter(){ $('filter').click(); },
  updateDodge,
  navigate(m){
   if(m.up||m.left)select((cursor+choices.length-1)%choices.length,true);
   if(m.down||m.right)select((cursor+1)%choices.length,true);
   if(m.ok)start(choices[cursor].dataset.mode);
  }
 };
}
