import {Match,FLOOR} from './game.js';
import {matchArt} from './art.js';
import {styleFor,keyboard,symbols,notation} from './styles.js';
import {previewInput} from './combinations.js';

// Use the same buttons, contact checks, camera units and pose renderer as a
// real match. One partner is enough for all demonstrations, even on mobile.
export function demonstration(ch,partner,stage,mode){
 const match=new Match({chars:[ch,partner],stage,audio:{play(){}},onEnd(){},viewWidth:260});
 const [p,q]=match.f,walking=mode===0;
 const route=p.style.combos[mode-1];
 const run=Math.round(62/ch.walk);
 let next=0;
 function reset(){
  match.newRound();match.phase='fight';match.t=0;
  p.x=walking?552:545;q.x=walking?800:645;
  p.prevX=p.x;q.prevX=q.x;next=0;
 }
 reset();
 return {
  match,
  advance(){
   const t=match.t,keys={};
   if(walking){
    if(t>=25&&t<25+run)keys.right=true;
    if(t>=48+run&&t<48+run*2.28)keys.left=true;
    else if(t>=48+run*2.28)keys.guard=true;
   }else if(t<run)keys.right=true;
   else if(t>=run+6){
    Object.assign(keys,previewInput(p,route.keys,next));
    if(Object.keys(keys).length)next++;
   }
   match.update(keys,{});
   if(match.t>run+(walking?102+Math.ceil(run*1.28):104))reset();
  },
  status(){
   if(walking)return p.holdBack?(p.state==='walk'?'Recul':'Garde fermée'):p.state==='walk'?'Avancée':'Garde';
   if(!next)return 'Approche';
   if(p.combo===3)return '3 coups réussis';
   return 'Frappe '+next+' / 3';
  },
  draw(g,alpha){
   const blend=match.frozen?1:alpha,t=match.t+alpha;
   const cam=walking?454:match.prevCamX+(match.camX-match.prevCamX)*blend;
   g.setTransform(4,0,0,4,0,-4*61);
   stage.draw(g,cam,t,260);
   if(!walking)q.draw(g,cam,FLOOR,blend,t);
   p.draw(g,cam,FLOOR,blend,t);
   if(!walking)for(const e of match.fx)match.drawFx(g,e,cam);
   return next;
  }
 };
}
export function createDojo({characters,homeStage,preparation,input,getIndex,practice}){
 const el=id=>document.getElementById('dojo-'+id);
 const modal=document.getElementById('dojo'),cast=el('cast'),state=el('state');
 const canvas=el('view'),g=canvas.getContext('2d');
 const buttons=[el('stance'),el('hand'),el('foot')];
 for(const c of characters)cast.add(new Option(c.name,c.id));
 let index=0,mode=0,slow=false,session=0,demo=null,last=0,acc=0,raf=0,lit=-1;
 let tokens=[];
 function restart(){
  if(!modal.open)return;
  const ch=characters[index];
  demo=demonstration(ch,characters[index===1?0:1],homeStage(ch),mode);
  last=0;acc=0;lit=-1;canvas.style.opacity=1;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
  tokens=buttons[mode].querySelectorAll('b');
 }
 function draw(now){
  if(!modal.open)return;
  if(demo){
   acc+=Math.min(4,Math.max(0,now-(last||now))*.06)*(slow?.5:1);
   last=now;
   while(acc>=1){demo.advance();acc--;}
   const step=demo.draw(g,acc),label=demo.status();
   if(state.textContent!==label)state.textContent=label;
   if(step!==lit){
    tokens.forEach((token,i)=>token.classList.toggle('lit',i<step));
    lit=step;
   }
  }
  raf=requestAnimationFrame(draw);
 }
 async function select(i){
  const job=++session;
  demo=null;canvas.style.opacity=0;
  index=cast.selectedIndex=(i+characters.length)%characters.length;
  const ch=characters[index],style=styleFor(ch),partner=characters[index===1?0:1];
  el('count').textContent=String(index+1).padStart(2,'0')+' / '+characters.length;
  buttons[0].textContent=style.title;
  style.combos.forEach(({name,keys},k)=>{
   const b=buttons[k+1];
   b.innerHTML='<span>'+name+'<small>Clavier · '+notation(keys,keyboard)+'</small></span><span class="dojo-keys">'+
    [...keys].map(key=>'<b>'+symbols[key]+'</b>').join('')+'</span>';
  });
  buttons.forEach(b=>b.disabled=true);
  state.textContent='Chargement…';
  await Promise.all([preparation,matchArt([ch.id,partner.id],homeStage(ch).id)]);
  if(job!==session||!modal.open)return;
  buttons.forEach(b=>b.disabled=false);restart();
 }
 el('open').onclick=()=>{
  input.reset();modal.showModal();mode=0;
  select(getIndex());cancelAnimationFrame(raf);raf=requestAnimationFrame(draw);
 };
 modal.onclose=()=>{session++;demo=null;cancelAnimationFrame(raf);input.reset();document.activeElement?.blur();};
 cast.onchange=()=>select(cast.selectedIndex);
 el('prev').onclick=()=>select(index-1);
 el('next').onclick=()=>select(index+1);
 buttons.forEach((b,i)=>b.onclick=()=>{
  for(const t of tokens)t.classList.remove('lit');
  mode=i;restart();
 });
 el('speed').onclick=()=>{slow=!slow;el('speed').setAttribute('aria-pressed',String(slow));};
 el('replay').onclick=()=>{if(demo)restart();};
 el('practice').onclick=()=>{modal.close();practice(index);};
}
