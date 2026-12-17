'use strict';

const get = (id) => document.getElementById(id);
const stage = get('stage');
const cover = get('cover');
const spreads = get('spreads');
const focus = get('focus');
const menu = get('pages');
const nav = document.querySelector('nav');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canvases = [];
const rendered = new Set();
let documentPdf, flip, ratio, current = 0, open = false;
let immersive = !reducedMotion.matches && !(navigator.deviceMemory && navigator.deviceMemory <= 2);
let generation = 0;
let activeRender;
let queue = Promise.resolve();

async function draw(index, canvas, width, tracked=true) {
  const page = await documentPdf.getPage(index + 1);
  const original = page.getViewport({scale: 1});
  const viewport = page.getViewport({scale: width / original.width});
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const task = page.render({canvasContext: canvas.getContext('2d', {alpha: false}), viewport});
  if (tracked) activeRender = task;
  try {
    await task.promise;
  } finally {
    if (tracked) activeRender = undefined;
    page.cleanup();
  }
}

function layoutFocus() {
  const width = Math.min(focus.clientWidth - 24, (focus.clientHeight - 24) * ratio);
  focus.style.setProperty('--focus-width', Math.round(width * Number(get('zoom').value) / 100) + 'px');
}


const textCache = new Map();
const openingPages = new Map();
function copySurface(from,to,width=from.width) {
  to.width=width;
  to.height=Math.round(from.height*width/from.width);
  to.getContext('2d').drawImage(from,0,0,to.width,to.height);
}
function placePreview(index,source) {
  if(source && !rendered.has(index) && canvases[index]) copySurface(source,canvases[index]);
}
const focusCanvas = focus.querySelector('canvas');
let selectedPage = 0;

// Retain the last readable view while a distant spread is rasterized.
// Only one temporary surface may survive a rapid series of requests.
let hold;
function holdView() {
  if (hold || !open || !immersive && focusCanvas.width<2) return;
  const box=stage.getBoundingClientRect();
  const snapshot=document.createElement('canvas');
  const scale=Math.min(1,1400/box.width);
  snapshot.width=Math.ceil(box.width*scale);
  snapshot.height=Math.ceil(box.height*scale);
  const ctx=snapshot.getContext('2d');
  ctx.scale(scale,scale);
  const sources=!immersive ? [focusCanvas] : !leaf.hidden ? [leaf] :
    canvases.slice(current,lastVisible()+1);
  for(const source of sources) {
    const r=source.getBoundingClientRect();
    if(source.width>1 && r.width) ctx.drawImage(source,r.left-box.left,r.top-box.top,r.width,r.height);
  }
  snapshot.className='held-page';
  snapshot.setAttribute('aria-hidden','true');
  stage.append(snapshot);
  stage.classList.add('holding');
  hold=snapshot;
}
function revealView(fade=true) {
  if(!hold) return;
  const old=hold;
  hold=null;
  stage.classList.remove('holding');
  if(fade && effectiveMotion() && !quietScene) {
    old.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-out'}).finished.then(()=>old.remove(),()=>old.remove());
  } else old.remove();
}


let lastOpenedBy;
const effectiveMotion = () => immersive && !reducedMotion.matches && issue.motion!==false;
const resolution = () => Math.min(1400,Math.max(650,Math.ceil(stage.clientHeight*ratio*devicePixelRatio*1.3)));
function release(index) {
  canvases[index].width = canvases[index].height = 1;
  rendered.delete(index);
}
function lastVisible() {
  if (!immersive || !flip || flip.getOrientation()==='portrait' || current===0) return current;
  return Math.min(current+1,documentPdf.numPages-1);
}
async function visibleText(token,indices) {
  const lines=[];
  for (const index of indices) {
    if (!textCache.has(index)) {
      const page = await documentPdf.getPage(index+1);
      const content = await page.getTextContent();
      textCache.set(index,content.items.map(item=>item.str).join(' '));
      if(textCache.size>8) textCache.delete(textCache.keys().next().value);
    }
    const text=textCache.get(index).trim();
    lines.push('Page '+(index+1)+'. '+(text || 'Image page. The original PDF has no extractable text here.'));
  }
  if(token===generation && open) get('transcript').textContent=lines.join(' ');
}
async function renderSheet(index) {
  if (!canvases[index] || rendered.has(index)) return;
  try {
    const sheet = canvases[index];
    // Keep the preview in place until the full PDF raster is complete.
    if (sheet.width > 1) {
      const next=document.createElement('canvas');
      await draw(index,next,resolution());
      copySurface(next,sheet);
      next.width=next.height=1;
    } else {
      await draw(index,sheet,resolution());
    }
    if ((index===1 || index===2) && !openingPages.has(index)) {
      const preview=document.createElement('canvas');
      copySurface(sheet,preview,480);
      openingPages.set(index,preview);
    }
    rendered.add(index);
  } catch(error) {
    release(index);
    throw error;
  }
}
function update() {
  const token=++generation;
  get('status').textContent='';
  activeRender?.cancel();
  syncReader();
  positionPaper();
  if (!open) {
    revealView(false);
    get('transcript').textContent='';
    get('position').textContent='';
    focusCanvas.width=focusCanvas.height=1;
    for (let i=3;i<canvases.length;i++) if(canvases[i].width>1) release(i);
    return;
  }
  const first=current;
  const last=lastVisible();
  if (selectedPage<first || selectedPage>last) selectedPage=first;
  menu.value=selectedPage;
  get('prev').disabled=first===0;
  get('next').disabled=last===documentPdf.numPages-1;
  get('position').textContent=(last===first?'Page '+(first+1):'Pages '+(first+1)+' and '+(last+1))+' of '+documentPdf.numPages;
  refreshSection();
  const visible=last===first?[first]:[first,last];
  queue=queue.then(async()=>{
    if(token!==generation || !open) return;
    if (!immersive) {
      for (const i of rendered) release(i);
      layoutFocus();
      focusCanvas.setAttribute('aria-label','Page '+(first+1));
      const bitmap=document.createElement('canvas');
      try {
        await draw(first,bitmap,Math.min(2600,Math.max(1600,Math.ceil(focusCanvas.clientWidth*devicePixelRatio))));
        if(token===generation) copySurface(bitmap,focusCanvas);
      } finally { bitmap.width=bitmap.height=1; }
      if(token===generation) revealView(false);
    } else {
      focusCanvas.width=focusCanvas.height=1;
      const nearby=[...new Set([...visible,last+1,first-1,last+2,first-2])];
      for(let i=0;i<canvases.length;i++) if(canvases[i].width>1 && !nearby.includes(i)) release(i);
      for(const index of nearby) {
        if(token!==generation || !open) return;
        if(index===last+1 && issue.previewPages) {
          await new Promise(ok=>setTimeout(ok,190));
          if(token!==generation || !open)return;
        }
        await renderSheet(index);
        if(index===last && token===generation) { paintRest(); revealView(); }
      }
    }
    if(token===generation) { paintRest(); await visibleText(token,visible); }
  }).catch(error=>{
    if(error.name!=='RenderingCancelledException') {
      if(token===generation) revealView(false);
      console.error(error);
      get('status').textContent='Page unavailable. Select the page again to retry.';
    }
  });
}

function showMode() {
  document.body.classList.toggle('reading', open); get('read').hidden = open; cover.hidden = open;
  nav.hidden = !open;
  spreads.hidden = !open || !immersive;
  focus.hidden = !open || immersive;
  get('mode').textContent = immersive ? 'Focus mode' : 'Immersive mode';
  get('magnify').hidden = immersive;
  if (open && immersive) {
    const target=selectedPage;
    if (!flip) {
      flip = new St.PageFlip(spreads, {
        width: Math.round(1000 * ratio), height: 1000, size: 'stretch',
        minWidth: 235, maxWidth: 800, minHeight: 185, maxHeight: 1100,
        startPage: target, showCover: true, usePortrait: true, flippingTime: issue.duration,
        maxShadowOpacity: .64, autoSize: false, mobileScrollSupport: true
      });
      let orientation;
      flip.on('flip', ({data}) => {
        if(!open || !immersive) return;
        const returning = orientation==='landscape' && flip.getOrientation()==='portrait';
        orientation=flip.getOrientation();
        if(returning && data===current && selectedPage===data+1) {
          flip.turnToPage(selectedPage);
          return;
        }
        current = data;
        update();
      });
      new MutationObserver(keepTurnSurface).observe(spreads,{childList:true,subtree:true});

      flip.loadFromHTML(spreads.querySelectorAll('.sheet'));
      connectLeaf();
    }
    flip.update();
    flip.turnToPage(target);
    selectedPage=target;
  }
  update();
}

function go(index) {
  if (!Number.isInteger(index) || !open || index < 0 || index >= documentPdf.numPages) return;
  stopSweep();
  if (immersive && !rendered.has(index)) holdView();
  selectedPage=index;
  if (immersive) {
    flip.getRender().finishAnimation();
    releaseLeaf();
    flip.turnToPage(index);
    menu.value=index;
  } else {
    current = index;
    focus.scrollTo(0, 0);
    update();
  }
}

let lastStep=-Infinity;
function step(direction) {
  if(!open || (direction>0 ? get('next') : get('prev')).disabled) return;
  const now=performance.now();
  if(now-lastStep<240 || (immersive && (turn || flip?.getState()!=='read'))) return;
  lastStep=now;
  stopSweep();
  if (immersive && !effectiveMotion()) {go(direction>0?lastVisible()+1:current-1);return;}
  if (open && immersive) {
    if (direction > 0) flip.flipNext('bottom');
    else flip.flipPrev('bottom');
  } else go(current + direction);
}


function clearMotion() {
  finishFold(false);
  document.querySelectorAll('.leaving').forEach(node=>node.remove());
  if(flip && flip.getState()!=='read') flip.getRender().finishAnimation();
  stopSweep();
  for (const element of [spreads,cover,fan,get('number'),...fan.children]) {
    for (const animation of element.getAnimations()) animation.cancel();
  }
}
function enterStory(index) {
  if(open || cover.disabled) return;
  clearMotion();
  lastOpenedBy = document.activeElement;
  const from = index<0?cover:fan.children[index];
  const rect=from.getBoundingClientRect();
  if(effectiveMotion()) gatherPages(from);
  selectedPage=index<0 ? Math.min(1,documentPdf.numPages-1) : issue.stories[index].page-1;
  if (immersive) {
    if (index<0) {
      for(const [i,source] of openingPages) placePreview(i,source);
    } else {
      placePreview(selectedPage,from.firstElementChild);
    }
  }
  if(!immersive) {
    const src=index<0?openingPages.get(selectedPage):from.firstElementChild;
    if(src)copySurface(src,focusCanvas);
  }
  current=selectedPage;
  get('zoom').value=100;
  focus.scrollTo(0,0);
  open=true;
  showMode();
  if(effectiveMotion()) {
    const geometry=bookGeometry();
    sweepPage(rect,geometry,index,false);
    spreads.animate([
      {opacity:0,transform:'scale(.84) translateY(3%)'},
      {opacity:1,transform:'scale(1) translateY(0)'}
    ],{duration:430,easing:'cubic-bezier(.22,.7,.25,1)'});
  }
  get('close').focus({preventScroll:true});
}
function closeBook() {
  if(!open) return;
  setWindowFit(false);
  clearMotion();
  const geometry=effectiveMotion()?bookGeometry():null;
  open=false;
  selectStory(-1);
  showMode();
  if(geometry) {
    sweepPage(cover.getBoundingClientRect(),geometry,-1,true);
    cover.animate([{opacity:0,offset:0},{opacity:0,offset:.72},{opacity:1}],{duration:495});
    for(const card of fan.children) card.animate([{opacity:0,scale:.65},{opacity:1,scale:1}],{duration:520,easing:'ease-out'});
  }
  (lastOpenedBy?.matches('button:enabled')?lastOpenedBy:cover).focus({preventScroll:true});
}
cover.onclick=()=>enterStory(-1);
get('close').onclick=closeBook;
get('mode').onclick=()=>{
  clearMotion();
  if(open && !immersive) holdView();
  else if(open && rendered.has(selectedPage)) copySurface(canvases[selectedPage],focusCanvas);
  if (open) current=selectedPage;
  focus.scrollTo(0,0);
  immersive=!immersive;
  showMode();
};

reducedMotion.onchange = () => {
  if (reducedMotion.matches && documentPdf) {
    clearMotion();
    immersive = false;
    showMode();
  }
};
get('prev').onclick = () => step(-1);
get('next').onclick = () => step(1);
menu.onchange = () => go(Number(menu.value));
get('zoom').oninput = layoutFocus;
get('zoom').onchange = () => {if(open && !immersive) update();};
function setWindowFit(active) {
  document.body.classList.toggle('windowFit',active);
  const label=active?'Restore reader header':document.fullscreenElement?'Exit fullscreen':'Toggle fullscreen';
  get('full').title=label;
  get('full').setAttribute('aria-label',label);
  get('full').setAttribute('aria-pressed',String(active||!!document.fullscreenElement));
}
document.addEventListener('fullscreenchange',()=>setWindowFit(false));
get('full').onclick = async () => {
  if(document.body.classList.contains('windowFit')) {setWindowFit(false);return;}
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if(!document.fullscreenElement) {
      setWindowFit(true);
      get('position').textContent+=' Browser fullscreen unavailable. Expanded within the window. Press Escape to restore.';
    }
  }
};
document.addEventListener('keydown', (event) => {
  if(event.defaultPrevented||event.repeat||event.target.closest?.('.lmPlayer'))return;
  if(open && event.key==='Escape' && !get('drawer').hidden){toggleDrawer(false);get('browse').focus();return;}
  if(event.key==='Escape' && document.body.classList.contains('windowFit')){setWindowFit(false);return;}
  if (!open && event.key==='Escape') selectStory(-1);
  if (!open || /^(INPUT|SELECT)$/.test(event.target.tagName)) return;
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
  if (event.key === 'Escape' && !document.fullscreenElement) get('close').click();
});
new ResizeObserver(() => {
  if (open && immersive && flip) requestAnimationFrame(fitBook);
  if (open && !immersive) layoutFocus();
}).observe(stage);

// Only the original publication's manifest opts into pre-existing editorial images.
// Never use a custom manager cover as a substitute for an interior or PDF page.
const earlyArt=new Map();
function earlyPage(index){
  const url=issue.previewPages?.[index+1];
  if(!url)return Promise.resolve(null);
  if(!earlyArt.has(index))earlyArt.set(index,(async()=>{
    const img=new Image();img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
    img.fetchPriority=index<2?'high':'low';
    img.src=url;
    try{await Promise.race([img.decode(),new Promise((_,fail)=>setTimeout(fail,6000))]);
      if(img.naturalWidth>0 && img.naturalHeight>0)return img;
    }catch{}
    return null;
  })());
  return earlyArt.get(index);
}
async function paintEarly(index,dest,width){
  const img=await earlyPage(index);if(!img)return false;
  copySurface(img,dest,Math.min(img.naturalWidth,width));return true;
}
function prepareOpening(){
  if(!issue.previewPages)return;
  for(const i of [1,2])earlyPage(i).then(img=>{
    if(!img||openingPages.has(i))return;
    const tile=document.createElement('canvas');copySurface(img,tile,Math.min(img.naturalWidth,880));openingPages.set(i,tile);
    earlyArt.delete(i);
    if(!open)return;
    if(immersive&&canvases[i]?.width===1&&!rendered.has(i))placePreview(i,tile);
    if(!immersive&&current===i&&focusCanvas.width<2)copySurface(tile,focusCanvas);
  });
}


async function init() {
  if(issue.loadingCover){
    const im=new Image();im.crossOrigin='anonymous';im.referrerPolicy='no-referrer';im.fetchPriority='high';
    im.onload=()=>{if(!documentPdf&&cover.disabled)copySurface(im,cover.firstElementChild,Math.min(1100,im.naturalWidth))};
    im.src=issue.loadingCover;
  }
  const front=paintEarly(0,cover.firstElementChild,1100).then(ok=>{
    if(ok){cover.dataset.preview='ready';prepareOpening();}
    return ok;
  });
  if (typeof issueDocument === 'undefined') {
    // A cached bootstrap can still load this version of the reader.
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    documentPdf = await pdfjsLib.getDocument({url:issue.file, isEvalSupported:false, disableAutoFetch:true, disableStream:true, rangeChunkSize:524288}).promise;
  } else {
    documentPdf = await issueDocument;
  }
  if(issue.autoFeatures){
    const n=documentPdf.numPages;
    issue.stories=[...new Set([2,Math.round(.38*n),Math.round(.7*n)])].filter(p=>p>1&&p<=n).sort((a,b)=>a-b).map(page=>({page,title:'Page '+page}));
    mountFeatures();
  }
  if(documentPdf.numPages===1) { immersive=false; get("mode").hidden=true; }
  const first = (await documentPdf.getPage(1)).getViewport({scale:1});
  ratio = first.width / first.height;
  get('total').textContent=' / '+documentPdf.numPages;
  stage.style.setProperty('--ratio',ratio);
  for (let index = 0; index < documentPdf.numPages; index++) {
    menu.add(new Option(String(index + 1), index));
    const sheet = document.createElement('div');
    sheet.className = 'sheet';
    sheet.dataset.index=index;
    if (index === 0 || (index === documentPdf.numPages - 1 && documentPdf.numPages%2===0)) sheet.dataset.density = 'hard';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Issue ' + issue.number + ', page ' + (index + 1));
    sheet.append(canvas);
    spreads.append(sheet);
    canvases.push(canvas);
  }

  const preview=await front;
  if(!preview)await draw(0,cover.firstElementChild,1100);
  earlyArt.delete(0);
  get('status').textContent='';
  cover.disabled=get('mode').disabled=false;
  showMode();
  if(!preview && effectiveMotion()) cover.animate([{translate:'0 25px',opacity:0},{translate:'0 0',opacity:1}],{duration:350});
  for(const [i,card] of Array.from(fan.children).entries()) {
    const index=Number(card.dataset.page);
    if(!canvases[index]) {card.hidden=stories.children[i].hidden=true; continue;}
    try {
      if(!(await paintEarly(index,card.firstElementChild,750))){
        // Give an immediate Read click the first PDF ranges and rendering slot.
        await new Promise(ok=>setTimeout(ok,160));
        if(open)await queue;
        await draw(index,card.firstElementChild,750,false);
      }
      earlyArt.delete(index);
      card.disabled=stories.children[i].disabled=false;
      if(effectiveMotion() && !open) card.animate([{opacity:0,scale:.74},{opacity:1,scale:1}],{duration:370});
    } catch {
      card.hidden=stories.children[i].hidden=true;
    }
  }
  if(preview){
    // Preserve full cover detail. Reading and navigation always render the source PDF.
    setTimeout(async()=>{
      if(open)return;
      const exact=document.createElement('canvas');
      try{await draw(0,exact,1100,false);if(!open)copySurface(exact,cover.firstElementChild)}
      catch{}finally{exact.width=exact.height=1}
    },1500);
  }
  if(!open && immersive && !preview) {
    queue=queue.then(async()=>{
      for(const i of [1,2]) if(!open && i<documentPdf.numPages) await renderSheet(i);
    }).catch(error=>{if(error.name!=='RenderingCancelledException') console.error(error);});
  }
}

const root = document.body.style;
for (const key of ['paper','ink','accent','spread']) root.setProperty('--'+key, issue[key]);
root.setProperty('--tilt', issue.tilt+'deg');
get('edition').textContent = 'ISSUE ' + issue.number;
document.title = 'B.O.S.S. CODE — Issue ' + issue.number;
get('number').textContent = issue.number;
get('number').classList.toggle('long',String(issue.number).length>=3);
get('number').classList.toggle('veryLong',String(issue.number).length>=5);
cover.setAttribute('aria-label','Open issue '+issue.number);
let selected = -1;

const stories = get('stories');
const fan = get('fan');
function selectStory(index) {
  if(index>=0 && (!stories.children[index] || stories.children[index].disabled)) return;
  selected = index;
  const headline=get('headline');
  headline.replaceChildren();
  if(index>=0) {
    const item=issue.stories[index];
    const page=document.createElement('span');
    page.textContent='INSIDE   /   '+String(item.page).padStart(2,'0');
    headline.append(page,item.title);
    if(effectiveMotion()) headline.animate([{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],{duration:320});
  }
  stage.classList.toggle('feature',index >= 0);
  for (let i=0; i<stories.children.length; i++) {
    stories.children[i].setAttribute('aria-pressed',String(i===index));
    const card=fan.children[i];
    card.classList.toggle('selected',i===index);
    card.style.setProperty('--rank',(i-index+issue.stories.length)%issue.stories.length);
    card.setAttribute('aria-label',(i===index?'Read ':'Preview ')+issue.stories[i].title);
  }
  get('read').textContent = index < 0 ? 'Read issue　↗' : 'Read '+issue.stories[index].title+'　↗';
}

get('read').onclick = () => enterStory(selected);
function mountFeatures(){
issue.stories.forEach(({title,page},index) => {
  const card = document.createElement('button');
  card.dataset.page = page-1;
  card.style.setProperty('--side',issue.stories[index].side ?? (issue.stories.length===1?0:2*index/(issue.stories.length-1)-1));
  card.classList.toggle('center',Number(card.style.getPropertyValue('--side'))===0);
  card.setAttribute('aria-label','Preview '+title);
  card.append(document.createElement('canvas'));
  card.onclick = () => selected === index ? enterStory(index) : selectStory(index);
  fan.append(card);
  const tab = document.createElement('button');
  const label = document.createElement('span');
  label.textContent = 'P. '+String(page).padStart(2,'0');
  card.disabled=tab.disabled=true;
  tab.append(label,title);
  tab.onclick = () => selectStory(selected===index?-1:index);
  stories.append(tab);
});
selectStory(-1);
}
if(!issue.autoFeatures)mountFeatures();
let origin;
stage.addEventListener('pointerdown',e=>{
  if(!open && e.isPrimary) origin = e.clientX;
});
stage.addEventListener('pointerup',e=>{
  if(open || origin===undefined) return;
  const distance = e.clientX-origin;
  origin = undefined;
  if(Math.abs(distance)<40) return;
  stage.addEventListener('click',e=>e.stopImmediatePropagation(),{capture:true,once:true,signal:AbortSignal.timeout(350)});
  const count = issue.stories.length;
  if (!count) return;
  selectStory(selected<0 ? (distance<0?0:count-1) : (selected+(distance<0?1:-1)+count)%count);
});
stage.onpointercancel=()=>{origin=undefined};

stage.onpointermove=e=>open ? shiftScene(e.clientX,e.clientY) : moveLayers(e.clientX,e.clientY);
stage.onpointerleave=()=>moveLayers(innerWidth/2,innerHeight/2);
window.addEventListener('resize',stopSweep);

// A single touch owns a fold. Vertical scroll and two-finger zoom cancel it.
let touch;
function moveFold(progress) {
  const box = flip.getBoundsRect();
  const spine = box.left + box.pageWidth;
  const bend = Math.sin(Math.PI*progress)*box.height*.13;
  flip.getFlipController().fold({
    x:spine+touch.direction*box.pageWidth*(1-2*progress),
    y:box.top+(touch.bottom ? box.height-2-bend : 2+bend)
  });
}
function finishFold(commit) {
  if (touch?.direction) {
    moveFold(commit ? Math.max(.56,touch.progress) : .03);
    flip.getFlipController().stopMove();
  }
  touch=null;
}
function gesture(event) {
  if (!open || !immersive || !event.composedPath().includes(spreads)) return;
  event.stopImmediatePropagation();
  if(event.type==='touchcancel' || event.touches.length>1 || window.visualViewport?.scale>1.01) {
    finishFold(false);
    return;
  }
  if(event.type==='touchstart') {
    if(flip.getState()!=='read') return;
    const point=event.touches[0];
    touch={x:point.clientX,y:point.clientY,bottom:point.clientY>innerHeight/2};
    return;
  }
  if (!touch) return;
  const point=event.changedTouches[0];
  const dx=point.clientX-touch.x;
  const dy=point.clientY-touch.y;
  const travel=Math.abs(dx);
  if (event.type==='touchmove') {
    if (!touch.direction && Math.abs(dy)>12 && Math.abs(dy)>travel) {
      touch=null;
      return;
    }
    if (!touch.direction && travel>12 && travel>Math.abs(dy)*1.5 && effectiveMotion()) {
      if (get(dx<0?'next':'prev').disabled) return;
      stopSweep();
      touch.direction=dx<0?1:-1;
      moveFold(.02);
    }
    if(touch.direction) {
      if(event.cancelable) event.preventDefault();
      touch.progress=Math.max(.02,Math.min(.95,-dx*touch.direction/flip.getBoundsRect().pageWidth));
      moveFold(touch.progress);
    }
    return;
  }
  if(event.cancelable) event.preventDefault();
  if(touch.direction) {
    finishFold(-dx*touch.direction>35 && travel>Math.abs(dy)*1.2);
    return;
  }
  touch=null;
  if(travel>35 && travel>Math.abs(dy)*1.5) step(dx<0?1:-1);
  else if(Math.hypot(dx,dy)<8) step(point.clientX>innerWidth/2?1:-1);
}


for (const type of ['touchstart','touchmove','touchend','touchcancel']) window.addEventListener(type,gesture,{capture:true,passive:false});
function startReader(){ init().catch(() => {
  get('status').textContent = 'Magazine could not load. Reload to retry.';
});









}
