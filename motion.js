'use strict';

// Project a flexible leaf as narrow strips of the original PDF raster.
// Only the brief opening/closing sweep uses this extra canvas.
let sweep;
function stopSweep() {
  if (!sweep) return;
  cancelAnimationFrame(sweep.frame);
  sweep.layer.remove();
  sweep = null;
}

function bookGeometry() {
  const box = flip.getBoundsRect();
  const block = stage.getBoundingClientRect();
  return {
    spine: block.left + block.width/2 - (flip.getOrientation()==='portrait' ? box.pageWidth/2 : 0),
    top: block.top + (block.height-box.height)/2, width: box.pageWidth, height: box.height,
    single: flip.getOrientation() === 'portrait'
  };
}

function positionPaper() {
  const paper = get('paper');
  paper.hidden = !open || !immersive;
  if (paper.hidden || !flip) return;
  const {spine,top,width,height,single} = bookGeometry();
  const stageBox = stage.getBoundingClientRect();
  const leftPage = !single && current > 0;
  const rightPage = single || current < documentPdf.numPages - 1 || current === 0;
  const progress = current / Math.max(1,documentPdf.numPages - 1);
  Object.assign(paper.style, {
    left: spine - stageBox.left - (leftPage ? width : 0) + 'px',
    top: top - stageBox.top + 'px', height:height+'px',
    width: width * (leftPage && rightPage ? 2 : 1) + 'px'
  });
  paper.style.setProperty('--left',Math.round(progress * 6) + 'px');
  paper.style.setProperty('--right',Math.round((1-progress) * 6) + 'px');
}

function sweepPage(rect, geometry, storyIndex, closing) {
  stopSweep();
  const layer = document.createElement('canvas');
  const ctx = layer.getContext('2d');
  const scale = Math.min(devicePixelRatio,1.5);
  layer.width = innerWidth * scale;
  layer.height = innerHeight * scale;
  layer.className = 'sweep';
  layer.setAttribute('aria-hidden','true');
  document.body.append(layer);
  const front = storyIndex < 0 ? cover.firstElementChild : fan.children[storyIndex].firstElementChild;
  const back = openingPages.get(1) || canvases[1];
  const {spine,top,width,height,single} = geometry;
  const start = performance.now();
  const duration = closing ? 475 : single ? 505 : 620;
  const story = storyIndex >= 0;
  const isLeft = story && !single && issue.stories[storyIndex].page - 1 === current && current !== 0;
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = n => Math.max(0,Math.min(1,n));
  const smooth = n => n*n*(3-2*n);
  const count = single ? 42 : 72;
  function frame(now) {
    const time = clamp((now-start)/duration);
    const p = closing ? 1-time : time;
    const settle = smooth(clamp(p/(story ? 1 : .55)));
    const turn = story ? 0 : smooth(clamp((p-.24)/.76));
    const bend = Math.sin(turn*Math.PI);
    const w = mix(rect.width,width,settle);
    const h = mix(rect.height,height,settle);
    const hinge = mix(rect.left,spine-(isLeft ? width : 0),settle);
    const y = mix(rect.top,top,settle);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,innerWidth,innerHeight);
    ctx.globalAlpha = clamp((1-p)*8);
    ctx.save();
    ctx.translate(hinge,y+h/2);
    ctx.rotate((story ? 3 : issue.tilt)*Math.PI/180*(1-settle));
    let x=0;
    for(let i=0;i<count;i++) {
      const u=(i+.5)/count;
      const angle=turn*Math.PI + bend*(.5-u)*.84;
      const dx=w/count*Math.cos(angle);
      const reverse=dx<0;
      const source=reverse ? back : front;
      const lift=bend*h*(.06*u+.035*Math.sin(Math.PI*u));
      const left=Math.min(x,x+dx);
      const span=Math.abs(dx)+.75;
      const sy=-h/2-lift;
      const sh=h+lift*1.7;
      if (source && source.width>1) {
        ctx.drawImage(source,(reverse ? count-1-i : i)*source.width/count,0,source.width/count,source.height,left,sy,span,sh);
      } else {
        ctx.fillStyle='#f6f2e8';
        ctx.fillRect(left,sy,span,sh);
      }
      ctx.fillStyle='rgba(22,12,5,'+(bend*(.04+.28*Math.pow(Math.sin(angle),6))+.14*Math.exp(-u*40))+')';
      ctx.fillRect(left,sy,span,sh);
      x+=dx;
    }
    ctx.restore();
    if (time<1) sweep.frame=requestAnimationFrame(frame);
    else stopSweep();
  }
  sweep={layer,frame:requestAnimationFrame(frame)};
}

function moveLayers(x,y) {
  if (open || !effectiveMotion()) return;
  const amount = issue.depth ?? 1;
  const dx = (x/innerWidth-.5)*amount;
  const dy = (y/innerHeight-.5)*amount;
  stage.style.setProperty('--dx',dx+'px');
  stage.style.setProperty('--dy',dy+'px');
  stage.style.setProperty('--yaw',(-7+dx*12)+'deg');
  stage.style.setProperty('--pitch',(5-dy*9)+'deg');
  stage.style.setProperty('--glint',(40+dx*50)+'%');
}

// Portrait turns clone DOM nodes. A cloned canvas needs its bitmap copied too.
function keepTurnSurface(records) {
  for (const record of records) {
    for (const node of record.addedNodes) {
      if (!node.matches?.('.sheet')) continue;
      const source = canvases[Number(node.dataset.index)];
      const target = node.querySelector('canvas');
      if (source && source !== target) target.getContext('2d').drawImage(source,0,0);
    }
  }
}


// Keep the surrounding leaves visible while the stage changes size.
function gatherPages(source) {
  for (const card of [cover,...fan.children]) {
    if (card===source || card.disabled || card.hidden) continue;
    const rect=card.getBoundingClientRect();
    const ghost=document.createElement('canvas');
    ghost.className='leaving';
    ghost.setAttribute('aria-hidden','true');
    const bitmap=card.firstElementChild;
    ghost.width=Math.min(bitmap.width,620);
    ghost.height=Math.round(ghost.width*bitmap.height/bitmap.width);
    ghost.getContext('2d').drawImage(bitmap,0,0,ghost.width,ghost.height);
    Object.assign(ghost.style,{
      position:'fixed',left:(rect.left+rect.width/2-card.offsetWidth/2)+'px',
      top:(rect.top+rect.height/2-card.offsetHeight/2)+'px',width:card.offsetWidth+'px',
      height:card.offsetHeight+'px',pointerEvents:'none',zIndex:'10'
    });
    document.body.append(ghost);
    const angle=card===cover ? (selected<0?issue.tilt:13) : Number(card.style.getPropertyValue('--side'))*13;
    const x=innerWidth/2-(rect.left+rect.width/2);
    const anim=ghost.animate([
      {transform:'rotate('+angle+'deg)',opacity:Number(getComputedStyle(card).opacity)},
      {transform:'translateX('+x+'px) scale(.64)',opacity:0}
    ],{duration:330,easing:'cubic-bezier(.48,.03,.25,1)'});
    anim.onfinish=()=>ghost.remove();
  }
}

