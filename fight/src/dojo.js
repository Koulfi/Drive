import {Match,FLOOR} from './game.js';
import {matchArt} from './art.js';
import {styleFor,keyboard,symbols,notation} from './styles.js';
import {previewInput} from './combinations.js';

const techniques=ch=>[...ch.specials,ch.super,ch.super2];
const directions={n:'',f:'right',b:'left',d:'down',u:'up',air:''};
const labels={n:'Spécial',f:'Avant + Spécial',b:'Arrière + Spécial',d:'Bas + Spécial',u:'Haut + Spécial',air:'En saut + Spécial'};
export const studies=[
 ['Impacts et garde','Poing, frappe au corps, puis coup bloqué.'],
 ['Chute et relevé','Après un balayage, observe la reprise des appuis.'],
 ['Victoire',''],
 ['Coups de poing','Poing léger, poing fort, puis uppercut accroupi.'],
 ['Coups de pied','Pied léger, pied fort, puis balayage.'],
 ['Prise avant','Au contact, avant + poing fort.'],
 ['Projection arrière','Au contact, arrière + poing fort.'],
 ['Contre','Garde au dernier instant, puis poing léger.'],
 ['Dégagement','Poing fort dès la saisie ordinaire.'],
 ['Entrée en combat','À chaque manche, avant le signal du combat.'],
 ['Provocation','À l’arrêt · F pour J1, N pour J2 ou bouton Provoquer.']
];
function instruction(ch,mode){
 const style=styleFor(ch);
 if(mode>=13)return studies[mode-13][1]||style.response.title;
 if(mode===0)return style.title+' · Maintiens arrière pour te protéger.';
 if(mode===3)return style.motion.jumpName+' · Haut + avant ou arrière.';
 if(mode===4)return style.motion.dodgeName+' · Esquive, ou arrière + Esquive. 20 POW.';
 if(mode>10)return '100 POW · Spécial + '+(mode===11?'poing fort':'pied fort')+'.';
 if(mode>=5){
  const m=techniques(ch)[mode-5];
  return labels[m.easy]+(m.cost?' · '+m.cost+' POW':'');
 }
 return 'Enchaîne au contact. P = poing, K = pied, + = coup fort.';
}

// Each replay sends the actual inputs through the match, including meter,
// super freeze, airborne restrictions, hitstop and landing recovery.
function showcase(ch,partner,stage,mode){
 const m=techniques(ch)[mode-5],jump=mode===3,dodge=mode===4;
 const high=jump||m?.air||m?.type==='rise';
 const width=high?388:dodge?252:292,scale=1040/width;
 const match=new Match({chars:[ch,partner],stage,audio:{play(){}},onEnd(){},viewWidth:width});
 const [p,q]=match.f;
 const gap=jump?170:dodge?116:m.throw?27:m.type==='rise'?34:m.type==='proj'?94:m.air?77:56;
 const repeat=jump?70:51;
 let end;
 function reset(){
  match.newRound();match.phase='fight';match.t=0;
  p.meter=100;p.x=p.prevX=600-(jump?46:dodge?27:gap/2);
  q.x=q.prevX=p.x+gap;q.hidden=jump||dodge;
  if(m?.heal)p.hp=p.redHp=ch.hp*.65;
  end=m?205:repeat*2+10;
 }
 reset();
 return {
  match,
  advance(){
   const t=match.t,keys={};
   if(!m){
    if(t===10||t===repeat+10){
     keys[t===10?'right':'left']=true;
     keys[jump?'up':'dodge']=true;
    }
   }else if(m.air&&t===7)keys.up=true;
   else if(t===(m.air?20:12)){
    keys.sp=true;
    if(mode>10)keys[mode===11?'b':'d']=true;
    else if(directions[m.easy])keys[directions[m.easy]]=true;
   }
   match.update(keys,{});
   if(!m)match.camX=match.prevCamX=600-width/2;
   if(m&&t>23&&p.free&&!p.airborne&&!match.proj.length)end=Math.min(end,t+30);
   if(match.t>=end)reset();
  },
  status(){
   if(!m)return (jump?p.style.motion.jumpName:p.style.motion.dodgeName)+' · '+(match.t<repeat?'Avant':'Arrière');
   return m.name;
  },
  draw(g,alpha){
   g.setTransform(scale,0,0,scale,0,600-(high?218:212)*scale);
   match.draw(g,alpha,false);
   return 0;
  }
 };
}

// The partner uses normal attacks so defense, stun, knockdown and wake-up
// have exactly their match timings. Solo studies leave the entire arc visible.
function study(ch,partner,stage,mode){
 const solo=(mode>=15&&mode<=17)||mode>=22,width=solo?232:mode>=18?322:276,scale=1040/width;
 const match=new Match({chars:[ch,partner],stage,audio:{play(){}},onEnd(){},viewWidth:width});
 const [p,q]=match.f;
 const end=[154,123,150,106,108,124,126,78,67,97,125][mode-13];
 function reset(){
  match.newRound();match.phase='fight';match.t=0;
  p.x=p.prevX=solo?594:580;q.x=q.prevX=p.x+(solo?95:mode>=18?32:41);
  q.hidden=solo;
  if(mode===22)match.phase='intro';
 }
 reset();
 return {
  match,
  advance(){
   const t=match.t,keys={},other={};
   if(mode>=22){
    if(mode===23&&t===10)keys.taunt=true;
   }else if(mode===18||mode===19){
    if(t===10){keys[mode===18?'right':'left']=true;keys.b=true;}
   }else if(mode===20){
    if(t===10)other.b=true;
    if(t>=14&&t<=17)keys.left=true;
    if(t===18)keys.a=true;
   }else if(mode===21){
    if(t===10){other.left=true;other.b=true;}
    if(t===15)keys.b=true;
   }else if(mode===13){
    if(t===10||t===105)other.a=true;
    if(t===55)other.c=true;
    if(t>=97&&t<129)keys.guard=true;
    if(q.x-p.x>42&&q.free&&t<104)other.left=true;
   }else if(mode===14){
    if(t===13){other.down=true;other.d=true;}
   }else if(mode===15){
    if(t===10)p.set('win',8);
   }else{
    const leg=mode===17;
    if(t===8)keys[leg?'c':'a']=true;
    if(t===32||t===69)keys[leg?'d':'b']=true;
    if(t===69)keys.down=true;
   }
   match.update(keys,other);
   if(solo)match.camX=match.prevCamX=600-width/2;
   if(match.t>=end)reset();
  },
  status(){
   if(mode===22)return p.style.presence.entrance;
   if(mode===23)return p.style.presence.taunt;
   if(mode===18)return p.style.grapple.front;
   if(mode===19)return p.style.grapple.back;
   if(mode===20)return p.style.grapple.counter.name;
   if(mode===21)return match.calls[0]?.name==='DEGAGEMENT !'?'Dégagement réussi':'Saisie adverse';
   if(mode===15)return p.style.response.title;
   if(mode===14)return ({airhit:'Projection',down:'Au sol',getup:'Relevé'})[p.state]||'Garde';
   if(mode===13)return p.state==='blockstun'?'Coup bloqué':p.state==='hit'?p.hitPose==='hitHi'?'Impact haut':'Impact au corps':'Garde';
   return (mode===17?['Pied léger','Pied fort','Balayage']:['Poing léger','Poing fort','Uppercut'])[match.t<30?0:match.t<65?1:2];
  },
  draw(g,alpha){
   g.setTransform(scale,0,0,scale,0,600-211*scale);
   match.draw(g,alpha,false);
   return 0;
  }
 };
}
// Use the same buttons, contact checks, camera units and pose renderer as a
// real match. One partner is enough for all demonstrations, even on mobile.
export function demonstration(ch,partner,stage,mode){
 if(mode>=13)return study(ch,partner,stage,mode);
 if(mode>=3)return showcase(ch,partner,stage,mode);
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
 const buttons=[el('stance'),el('hand'),el('foot'),el('jump'),el('dodge')];
 const special=el('special');
 for(const c of characters)cast.add(new Option(c.name,c.id));
 let index=0,mode=0,slow=false,session=0,demo=null,last=0,acc=0,raf=0,lit=-1;
 let tokens=[];
 function restart(){
  if(!modal.open)return;
  const ch=characters[index];
  demo=demonstration(ch,characters[index===1?0:1],homeStage(ch),mode);
  last=0;acc=0;lit=-1;canvas.style.opacity=1;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
  for(const t of tokens)t.classList.remove('lit');
  tokens=buttons[mode]?.querySelectorAll('b')||[];
  special.value=mode>=5?String(mode):'';
  special.classList.toggle('active',mode>=5);
  el('instruction').textContent=instruction(ch,mode);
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
  const title=new Option('Gestes, spéciaux et furies','');
  title.disabled=true;
  special.replaceChildren(title);
  const group=label=>{
   const box=document.createElement('optgroup');box.label=label;special.append(box);return box;
  };
  const basics=group('Gestes de combat'),moves=group('Spéciaux et furies');
  const grips=group('Prises et contres'),show=group('Personnalité');
  studies.forEach(([label],k)=>(k>=9?show:k>=5?grips:basics).append(new Option(label,String(k+13))));
  techniques(ch).forEach((m,k)=>moves.append(new Option((k>5?'Furie '+(k-5)+' · ':'')+m.name,String(k+5))));
  special.disabled=true;
  style.combos.forEach(({name,keys},k)=>{
   const b=buttons[k+1];
   b.innerHTML='<span>'+name+'<small>Clavier · '+notation(keys,keyboard)+'</small></span><span class="dojo-keys">'+
    [...keys].map(key=>'<b>'+symbols[key]+'</b>').join('')+'</span>';
  });
  buttons.forEach(b=>b.disabled=true);
  state.textContent='Chargement…';
  await Promise.all([preparation,matchArt([ch.id,partner.id],homeStage(ch).id)]);
  if(job!==session||!modal.open)return;
  special.disabled=false;buttons.forEach(b=>b.disabled=false);restart();
 }
 el('open').onclick=()=>{
  input.reset();modal.showModal();mode=0;
  select(getIndex());cancelAnimationFrame(raf);raf=requestAnimationFrame(draw);
 };
 modal.onclose=()=>{session++;demo=null;cancelAnimationFrame(raf);input.reset();document.activeElement?.blur();};
 cast.onchange=()=>select(cast.selectedIndex);
 el('prev').onclick=()=>select(index-1);
 el('next').onclick=()=>select(index+1);
 buttons.forEach((b,i)=>b.onclick=()=>{mode=i;restart();});
 special.onchange=()=>{mode=Number(special.value);restart();};
 el('speed').onclick=()=>{slow=!slow;el('speed').setAttribute('aria-pressed',String(slow));};
 el('replay').onclick=()=>{if(demo)restart();};
 el('practice').onclick=()=>{modal.close();practice(index);};
}
