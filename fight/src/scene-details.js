/** Anchors are measured in each location's original panorama, before camera crop.
 * Light ends at the actual fixture. Reflections, water and emission share that anchor.
 */
const lights={
 temple:[[.583,.469,'gold'],[.968,.485,'gold'],[.154,.349,'sun']],
 rooftop:[[.788,.235,'pink'],[.96,.21,'red'],[.322,.46,'blue']],
 docks:[[.636,.39,'sun'],[.307,.46,'gold']],
 orbital:[[.345,.066,'blue'],[.501,.063,'blue'],[.724,.067,'blue'],[.937,.34,'blue']],
 opera:[[.5,.143,'gold'],[.194,.47,'gold'],[.809,.47,'gold']],
 tennis:[[.732,.33,'sun'],[.393,.05,'white'],[.944,.05,'white']],
 laboratory:[[.493,.304,'aqua'],[.396,.386,'aqua'],[.678,.388,'aqua']],
 reactor:[[.36,.083,'violet'],[.721,.08,'violet']],
 circus:[[.5,.414,'gold'],[.274,.37,'pink'],[.734,.38,'pink']],
 punkclub:[[.327,.16,'pink'],[.69,.16,'pink'],[.415,.152,'red'],[.59,.152,'red']],
 xenoworld:[[.32,.132,'blue'],[.454,.59,'aqua'],[.697,.433,'violet']],
 skatepark:[[.11,.244,'sun']],boardwalk:[[.48,.404,'sun']],
 office:[[.603,.29,'blue'],[.887,.45,'gold']],streetdance:[[.06,.186,'gold'],[.94,.229,'aqua']],
 riotstreet:[[.105,.18,'pink'],[.933,.191,'aqua']],
 filmset:[[.1,.24,'gold'],[.978,.28,'white'],[.478,.287,'sun']],
 jaipur:[[.558,.305,'sun']],sahel:[[.266,.405,'sun'],[.615,.343,'gold'],[.779,.343,'gold']],
 arcade:[[.505,.385,'aqua'],[.155,.39,'violet'],[.88,.373,'violet']],
 observatory:[[.652,.105,'blue'],[.123,.463,'gold'],[.738,.472,'gold']],
 concert:[[.162,.125,'gold'],[.333,.16,'aqua'],[.686,.155,'gold'],[.851,.132,'aqua']],
 stadium:[[.238,.146,'white'],[.315,.17,'white'],[.705,.164,'white'],[.793,.135,'white']],
 cathedral:[[.54,.114,'blue'],[.243,.49,'violet'],[.75,.496,'violet']],
 hospital:[[.233,.19,'aqua'],[.776,.185,'aqua']],
 olympus:[[.69,.418,'sun'],[.292,.547,'gold'],[.77,.547,'gold']],
 forge:[[.47,.615,'red'],[.112,.488,'red'],[.938,.525,'red']]
};
const colors={gold:'#ffbd65',white:'#eeffff',sun:'#ffbb57',aqua:'#3afff6',blue:'#7ebaff',red:'#ff5124',pink:'#ff317f',violet:'#9556ff'};
function light(g,x,y,w,h,tint,alpha){
 g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha*=alpha;
 const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,tint);l.addColorStop(.33,tint+'82');l.addColorStop(1,tint+'00');
 g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore();
}
export function sceneDetails(g,id,t,{x,y,w,h,width}){
 g.save();g.translate(x,y);g.scale(w/1000,h/333);
 const visible=(u,r=80)=>x+u*w/1000+r>0&&x+u*w/1000-r<width;
 g.globalCompositeOperation='screen';
 for(const [index,[u,v,key]]of (lights[id]||[]).entries()){
  const X=u*1000,Y=v*333;if(!visible(X))continue;
  const sun=key==='sun',switched=['reactor','riotstreet','arcade','punkclub','concert'].includes(id);
  const phase=t*(switched?.085:sun?.009:.038)+index*1.7,f=.5+.5*Math.sin(phase+.3*Math.sin(phase*3.1));
  const strength=.12+f*(switched?.48:.29),c=colors[key];
  light(g,X,Y,sun?96:40,sun?62:34,c,strength);
  light(g,X,Y,sun?117:36,3.8,c,strength*.76);
  if(!['sahel','tennis','stadium','skatepark'].includes(id))light(g,X,277,19+f*10,50,c,strength*.32);
 }
 if(id==='temple'||id==='xenoworld'||id==='forge'){
  const streams=id==='temple'?[[.553,.074,.021,.387,-.044],[.59,.03,.027,.421,-.044]]:
   id==='forge'?[[.474,.587,.035,.092,-.015],[.664,.44,.009,.245,-.007]]:[[.453,.48,.009,.193,0],[.544,.481,.01,.175,0]];
  for(const [u,v,breadth,depth,drift]of streams){
   const hot=id==='forge';g.strokeStyle=hot?'#ff8b23':'#cfefff';
   for(let i=0;i<38;i++){
    const a=(i*.373+t*(hot?.004:.01)*(1+i%3*.15))%1,q=a*a;
    const dx=(u+drift*q+Math.sin(i*37)*breadth*.5)*1000,dy=(v+depth*q)*333;
    g.globalAlpha=Math.sin(a*Math.PI)*.34;g.lineWidth=.55+i%4*.31;g.beginPath();g.moveTo(dx,dy);g.lineTo(dx+drift*30,dy+2+q*7);g.stroke();
   }
   for(let i=0;i<4;i++)light(g,(u+drift)*1000+Math.sin(t*.032+i)*11,(v+depth)*333-4*Math.cos(t*.029+i),24,13,hot?'#ff7123':'#d6ecff',.105);
  }
 }
 if(id==='docks'||id==='boardwalk'||id==='skatepark'){
  // Narrow caustics follow the waterline, separate from the dry quay and timber.
  const [u,v,r]=id==='docks'?[.64,.585,.19]:id==='boardwalk'?[.485,.61,.19]:[.117,.523,.088];
  for(let i=0;i<45;i++){
   const X=1000*(u+Math.sin(i*91)*r*.9)+Math.sin(i+t*.031)*2,Y=333*(v+.062*Math.cos(i*23))+Math.sin(t*.04+i)*.75;
   g.fillStyle='#ffe2ab';g.globalAlpha=(.5+.5*Math.sin(t*.052+i))*.36;
   g.fillRect(X,Y,1.3+i%7,1);
  }
 }
 if(id==='laboratory'){
  for(const [cx,top,bottom,r]of [[495,42,148,34],[397,85,154,12],[677,85,157,12]]){
   for(let i=0;i<16;i++){
    const q=(i*.273+t*.003*(1+i%5*.28))%1;
    g.globalAlpha=.6*Math.sin(q*Math.PI);g.lineWidth=.9;g.strokeStyle='#b9ffef';
    g.beginPath();g.arc(cx+Math.sin(i*71)*r*.7+Math.sin(q*7)*2,bottom-(bottom-top)*q,1.1+i%3*.7,0,Math.PI*2);g.stroke();
   }
  }
 }
 if(id==='reactor'){
  const power=Math.sin(t*.116);g.globalAlpha=.3+.32*power**2;
  for(let j=0;j<2;j++){
   g.strokeStyle=j?'#fceaff':'#9955ff';g.lineWidth=j?1.5:6;g.beginPath();
   for(let i=0;i<=36;i++){
    const a=i/36,amp=Math.sin(a*Math.PI),Y=28+amp*(Math.sin(t*.41+i*3.7)*7+Math.cos(t*.29+i*.85)*13);
    g.lineTo(360+a*360,Y);
   }g.stroke();
  }
 }
 if(['opera','circus','punkclub','filmset','concert','stadium'].includes(id)){
  for(const [i,[u,v,key]]of lights[id].entries()){
   if(key==='sun')continue;
   const X=u*1000,Y=v*333,end=X+Math.sin(t*.013+i*1.67)*89;
   const beam=g.createLinearGradient(X,Y,end,260);
   beam.addColorStop(0,colors[key]+'15');beam.addColorStop(1,colors[key]+'00');
   g.fillStyle=beam;
   for(let band=1;band<=5;band++){
    const radius=18+band*10;
    g.beginPath();g.moveTo(X,Y);g.lineTo(end-radius,260);g.lineTo(end+radius,260);g.closePath();g.fill();
   }
   light(g,end,262,54,10,colors[key],.13);
  }
 }
 g.restore();
}
