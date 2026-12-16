export function textWidth(str, scale = 1) { return str.length * 6 * scale - scale; }

/** Dessine du texte. opts : scale, color (ou tableau de 7 couleurs par ligne), shadow, outline, align. */
export function text(ctx, str, x, y, opts = {}) {
 const {scale:s=1,color='#fff',shadow,outline,align='left'}=opts;
 const value=String(str).toUpperCase(),limit=opts.maxWidth??Math.max(8,textWidth(value,s)+1.5*s);
 ctx.save();ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.lineJoin='round';
 ctx.font=(s>1.1?'italic 800 ':'700 ')+(s*10.15)+'px Tour,Arial,sans-serif';
 const base=y+7.13*s;
 if(shadow){ctx.fillStyle=shadow;ctx.fillText(value,x+.46*s,base+.58*s,limit);}
 if(outline){ctx.strokeStyle=outline;ctx.lineWidth=1.13*s;ctx.strokeText(value,x,base,limit);}
 if(Array.isArray(color)){
  const gradient=ctx.createLinearGradient(0,y,0,base);
  gradient.addColorStop(0,color[0]);gradient.addColorStop(.58,color[2]);gradient.addColorStop(1,color[4]);
  ctx.fillStyle=gradient;
 }else ctx.fillStyle=color;
 ctx.fillText(value,x,base,limit);ctx.restore();
}
export const FIRE = ['#fff7c2', '#ffe86b', '#ffd23a', '#ffab1f', '#ff7a14', '#f04a12', '#c8200f'];
export const ICE = ['#ffffff', '#d8f6ff', '#a9e8ff', '#6fd0ff', '#3fa8f5', '#2a78dd', '#2250b8'];
