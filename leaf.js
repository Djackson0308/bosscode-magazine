'use strict';
// StPageFlip drives navigation, fold geometry, and touch cancellation.
// An optional raster surface gives the sheet a bowed profile in depth.
const leaf=document.getElementById('leaf');
const underlay=document.createElement('canvas');
let leafFrame=0;
let leafScale=1;
let restKey='';
let turn=null;
let slowFrames=0;
let conserve=false;
function sculpt(){
  return open && immersive && flip && !quietScene;
}
function releaseLeaf(){
  cancelAnimationFrame(leafFrame);
  leafFrame=0;
  turn=null;
  restKey='';
  leaf.hidden=true;
  spreads.classList.remove('projected');
  get('paper').classList.remove('projected');
  leaf.width=leaf.height=underlay.width=underlay.height=1;
}
function setSurface(w,h){
  leafScale=Math.min(devicePixelRatio,conserve?1:1.55,Math.sqrt(2900000/((w+62)*(h+84))));
  const width=Math.ceil((w+62)*leafScale),height=Math.ceil((h+84)*leafScale);
  if(leaf.width!==width || leaf.height!==height){
    leaf.width=width;leaf.height=height;
    leaf.style.width=w+62+'px';
    leaf.style.height=h+84+'px';
  }
}
function pageArch(u){
  const profile=.68;
  return profile*(.036*Math.sin(Math.PI*Math.pow(u,.61))-.008*Math.exp(-u*22));
}
function sheetPath(ctx,w,h,offset=0){
  ctx.beginPath();
  for(let i=0;i<=40;i++){
    const u=i/40;
    ctx.lineTo(w*u,-pageArch(u)*h+offset);
  }
  for(let i=40;i>=0;i--){
    const u=i/40;
    ctx.lineTo(w*u,h-pageArch(u)*h+offset);
  }
  ctx.closePath();
}
function standingPage(ctx,index,side,x,y,w,h){
  if(index<0 || index>=canvases.length || canvases[index].width<2) return;
  const source=canvases[index];
  const progress=index/Math.max(1,canvases.length-1);
  const stack=2+Math.round(7*(side===1?1-progress:progress));
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(side,1);
  ctx.save();
  ctx.shadowColor='rgba(31,16,9,.48)';
  ctx.shadowBlur=20*leafScale;
  ctx.shadowOffsetY=10*leafScale;
  sheetPath(ctx,w,h,stack);
  ctx.fillStyle='#6e6356';ctx.fill();
  ctx.restore();
  for(let i=stack;i>0;i--){
    sheetPath(ctx,w+i*.6,h,i);
    ctx.fillStyle=i%2?'#e1dacd':'#a3998a';ctx.fill();
  }
  const cols=Math.ceil(w*leafScale);
  // One physical output column per sample keeps the text sharp near the gutter.
  for(let i=0;i<cols;i++){
    const u=(i+.5)/cols;
    const lift=pageArch(u)*h;
    const sx=(side>0?i:cols-1-i)*source.width/cols;
    ctx.drawImage(source,sx,0,source.width/cols,source.height,i/leafScale,-lift,1.04/leafScale,h);
  }
  sheetPath(ctx,w,h);
  const light=ctx.createLinearGradient(0,0,w,0);
  for(const [at,color] of [[0,'#110a07aa'],[.009,'#1a0c0750'],[.04,'#28140718'],[.12,'#ffffff0c'],[.27,'#ffffff00'],[.92,'#00000000'],[.99,'#38251409'],[1,'#ffffff6b']]) light.addColorStop(at,color);
  ctx.fillStyle=light;ctx.fill();
  ctx.restore();
}
function restLayout(){
  const {width:w,height:h,single}=bookGeometry();
  const x=single?31:31+w;
  return {w,h,single,x,y:42};
}
function drawBase(target,layout,left,right){
  const {x,y,w,h,single}=layout;
  const ctx=target.getContext('2d');
  ctx.setTransform(leafScale,0,0,leafScale,0,0);
  ctx.clearRect(0,0,target.width/leafScale,target.height/leafScale);
  if(!single) standingPage(ctx,left,-1,x,y,w,h);
  standingPage(ctx,right,1,x,y,w,h);
}
function paintRest(){
  if(!sculpt()){releaseLeaf();return;}
  if(flip.getState()!=='read') return;
  const layout=restLayout();
  const {single,w,h}=layout;
  const last=lastVisible();
  if(!rendered.has(current)||!rendered.has(last)||w<1||h<1) {releaseLeaf();return;}
  const key=[current,last,single,w,h,document.body.dataset.view,resolution()].join('/');
  if(restKey===key && !leaf.hidden) return;
  setSurface(single?w:w*2,h);
  const firstOnLeft=!single && current!==0;
  drawBase(leaf,layout,firstOnLeft?current:-1,firstOnLeft?(current===last?-1:last):current);
  restKey=key;
  leaf.hidden=false;
  spreads.classList.add('projected');
  get('paper').classList.add('projected');
}
function beginTurn(){
  if(!sculpt()||leaf.hidden||conserve||flip.getOrientation()==='portrait'||current===0||current===lastVisible())return false;
  const calc=flip.getFlipController().getCalculation();
  if(!calc)return false;
  const direction=calc.getDirection()===0?1:-1;
  const front=direction>0?current+1:current;
  const back=front+direction;
  const under=back+direction;
  if(!rendered.has(back)||!rendered.has(under))return false;
  const layout=restLayout();
  underlay.width=leaf.width;underlay.height=leaf.height;
  drawBase(underlay,layout,direction>0?current:under,direction>0?under:current+1);
  turn={layout,direction,front,back};
  restKey='';
  return true;
}
function projectTurn(calc){
  const {layout:{x,y,w,h},direction,front,back}=turn;
  const t=Math.min(1,Math.max(0,calc.getFlippingProgress()/100));
  const bow=Math.sin(Math.PI*t);
  const lower=calc.getCorner()==='bottom';
  const ctx=leaf.getContext('2d');
  ctx.resetTransform();
  ctx.clearRect(0,0,leaf.width,leaf.height);
  ctx.drawImage(underlay,0,0);
  ctx.setTransform(leafScale,0,0,leafScale,x*leafScale,y*leafScale);
  ctx.save();
  ctx.scale(direction,1);
  const shade=ctx.createLinearGradient(-w,0,w,0);
  const edge=.5+.47*Math.cos(t*Math.PI);
  shade.addColorStop(0,'#0000');
  shade.addColorStop(edge,'rgba(16,8,3,'+.30*bow+')');
  shade.addColorStop(1,'#0000');
  ctx.fillStyle=shade;ctx.fillRect(-w,0,2*w,h);
  ctx.restore();
  // The free corner leads the far edge. Integrate each local tangent to
  // keep a continuous curved sheet, changing the PDF surface at the fold.
  const columns=96;
  let px=0;
  for(let i=0;i<columns;i++){
    const u=(i+.5)/columns;
    const theta=t*Math.PI+bow*(u-.45)*1.26;
    const dx=direction*w/columns*Math.cos(theta);
    const flipped=Math.cos(theta)<0;
    const src=canvases[flipped?back:front];
    const j=dx<0?columns-1-i:i;
    const lift=bow*h*.055*Math.sin(u*1.8);
    const base=-pageArch(u)*h*(1-bow);
    const top=base-lift*(lower?.5:1.6);
    const span=Math.abs(dx)+.74;
    const left=Math.min(px,px+dx);
    const height=h+lift*1.5;
    ctx.drawImage(src,j*src.width/columns,0,src.width/columns,src.height,left,top,span,height);
    const dark=bow*(.04+.36*Math.pow(Math.sin(theta),8));
    ctx.fillStyle='rgba(26,14,6,'+dark+')';
    ctx.fillRect(left,top,span,height);
    const gloss=bow*.24*Math.exp(-Math.pow((u-t)*8,2));
    ctx.fillStyle='rgba(255,251,244,'+gloss+')';
    ctx.fillRect(left,top,span,height);
    px+=dx;
  }
}
function trackLeaf(now){
  if(!open||!immersive||!flip){releaseLeaf();return;}
  const calc=flip.getFlipController().getCalculation();
  if(!calc || flip.getState()==='read'){
    turn=null;
    leafFrame=0;
    underlay.width=underlay.height=1;
    if(slowFrames>8) conserve=true;
    paintRest();
    return;
  }
  if(turn || beginTurn()){
    if(turn.last && now-turn.last>40)slowFrames++;
    turn.last=now;
    projectTurn(calc);
  } else {
    leaf.hidden=true;
    restKey='';
    spreads.classList.remove('projected');
    get('paper').classList.remove('projected');
  }
  leafFrame=requestAnimationFrame(trackLeaf);
}
function connectLeaf(){
  flip.on('changeState',({data})=>{
    if(data!=='read' && !leafFrame && sculpt()) leafFrame=requestAnimationFrame(trackLeaf);
  });
  // Remap the existing engine's timed frames without affecting direct dragging.
  const render=flip.getRender();
  if(!render)return;
  const animate=render.startAnimation.bind(render);
  render.startAnimation=(frames,duration,done)=>{
    if(frames.length<3 || !effectiveMotion()) return animate(frames,duration,done);
    const eased=frames.map((frame,i)=>{
      const p=i/(frames.length-1);
      const progress=p*.32+.68*p*p*(3-2*p);
      return frames[Math.round(progress*(frames.length-1))];
    });
    return animate(eased,duration,done);
  };
}


