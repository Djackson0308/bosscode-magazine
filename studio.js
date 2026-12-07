'use strict';
const options = new URLSearchParams(location.search);
var quietScene = false;
var stripObserver, thumbTask, thumbEpoch=0, thumbsBusy=false;
var pendingThumbs=new Set();
var oldSection='';
function initStudio() {
  document.body.dataset.view='c';
  get('quiet').onclick=()=>{
    quietScene=!quietScene;
    get('quiet').setAttribute('aria-pressed',String(quietScene));
    syncReader(); fitBook();
  };
  get('browse').onclick=()=>toggleDrawer(get('drawer').hidden);
  get('enlarge').onclick=()=>{
    get('zoom').value=180;
    get('mode').click();
    get('zoom').focus();
  };
  get('pages').addEventListener('change',()=>toggleDrawer(false));
  stage.addEventListener('pointerleave',()=>shiftScene(innerWidth/2,innerHeight/2));
  if(options.get('read')==='1'){
    const ready=new MutationObserver(()=>{
      if(cover.disabled) return;
      ready.disconnect();
      const page=Number(options.get('page'));
      const index=issue.stories.findIndex(s=>s.page===page);
      if(index>=0) {
        const waitForPage=()=>{
          if(fan.children[index].disabled && !fan.children[index].hidden) return setTimeout(waitForPage,80);
          if(!open) enterStory(fan.children[index].hidden?-1:index);
        };
        waitForPage();
      } else cover.click();
    });
    ready.observe(cover,{attributes:true,attributeFilter:['disabled']});
  }
}
function syncReader(){
  document.body.classList.toggle('focusOnly',!immersive && open);
  document.body.classList.toggle('minimal',quietScene && open);
  if(!open || !immersive) {
    releaseLeaf();
    oldSection='';
  }
  if(!open) toggleDrawer(false);
  if(!open || !immersive || quietScene) stage.style.removeProperty('--drift');
}
function fitBook(){
  if(!open) return;
  if(!immersive) { layoutFocus(); return; }
  if(!flip) return;
  flip.getRender().update();
  positionPaper();
  paintRest();
}
function shiftScene(x,y){
  if(!effectiveMotion() || !open || quietScene || !flip || flip.getState()!=='read') return;
  stage.style.setProperty('--drift',((x/innerWidth-.5)*20).toFixed(1)+'px');
  stage.style.setProperty('--rise',((y/innerHeight-.5)*12).toFixed(1)+'px');
}
function refreshSection(){
  if(!open) return;
  const first=current+1, last=lastVisible()+1;
  const page=selectedPage+1;
  const sections=issue.sections||[];
  const match=sections.find(([start,end])=>start<=page && page<=end) || sections.find(([start])=>start===last);
  const name=match?.[2] || issue.stories.find(x=>x.page===page||x.page===last)?.title || 'B.O.S.S. CODE';
  const range=String(first).padStart(2,'0')+(last!==first?'–'+last:'');
  get('pageLabel').textContent=range;
  get('folio').textContent=String(first).padStart(2,'0');
  get('running').textContent='ISSUE '+issue.number+'   /   '+range;
  get('meter').style.transform='scaleX('+last/documentPdf.numPages+')';
  if(name!==oldSection){
    oldSection=name;
    get('rubric').textContent=name;
    stage.style.setProperty('--headline-cap', Math.min(14,134/name.length)+'cqh');
    get('echo').textContent=name;
    stage.style.setProperty('--tone',match?.[3]||issue.accent);
    if(effectiveMotion()&&!quietScene) {
      get('rubric').animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:370});
      get('echo').animate([{opacity:.02,translate:'-4% 0'},{opacity:1,translate:'0 0'}],{duration:490});
    }
  }
  if(!get('drawer').hidden) markStrip();
}
function markStrip(){
  for(const b of get('strip').children) b.setAttribute('aria-current',String(+b.dataset.index>=current && +b.dataset.index<=lastVisible()));
  const active=get('strip').children[selectedPage];
  if(active) get('strip').scrollLeft=active.offsetLeft-get('strip').clientWidth/2+active.offsetWidth/2;
}
function pickPage(index){
  toggleDrawer(false);
  go(index);
  get('browse').focus({preventScroll:true});
}
function buildStrip(){
  stripObserver=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) {
      const canvas=target.firstElementChild;
      if(isIntersecting) pendingThumbs.add(target);
      else {
        pendingThumbs.delete(target);
        if(thumbTask?.canvas===canvas) thumbTask.task.cancel();
        canvas.width=canvas.height=1;
      }
    }
    drawNextThumb();
  },{root:get('strip'),rootMargin:'0px 90px'});
  for(const item of issue.stories) {
    if(item.page>documentPdf.numPages) continue;
    const b=document.createElement('button');
    b.textContent=item.title+' ↗';
    b.onclick=()=>pickPage(item.page-1);
    get('storyLinks').append(b);
  }
  for(let i=0;i<documentPdf.numPages;i++){
    const b=document.createElement('button');
    b.dataset.index=i;
    b.setAttribute('aria-label','Go to page '+(i+1));
    b.onclick=()=>pickPage(i);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=1;
    b.append(canvas,String(i+1));
    get('strip').append(b);
  }
}
async function drawNextThumb(){
  if(thumbsBusy) return;
  thumbsBusy=true;
  try {
    while(pendingThumbs.size){
      const target=[...pendingThumbs].sort((a,b)=>Math.abs(+a.dataset.index-selectedPage)-Math.abs(+b.dataset.index-selectedPage))[0];
      const index=Number(target.dataset.index);
      const canvas=target.firstElementChild;
      const epoch=thumbEpoch;
      pendingThumbs.delete(target);
      if(rendered.has(index)) {copySurface(canvases[index],canvas,138);continue;}
      const page=await documentPdf.getPage(index+1);
      if(epoch!==thumbEpoch || Math.abs(target.offsetLeft-get('strip').scrollLeft-get('strip').clientWidth/2)>get('strip').clientWidth/2+190) continue;
      const viewport=page.getViewport({scale:138/page.getViewport({scale:1}).width});
      canvas.width=138;canvas.height=Math.ceil(viewport.height);
      const task=page.render({canvasContext:canvas.getContext('2d'),viewport});
      thumbTask={task,canvas};
      try {await task.promise;}
      catch(error){if(error.name!=='RenderingCancelledException') console.warn('Thumbnail unavailable',index+1);}
      finally{thumbTask=null;page.cleanup();}
    }
  } finally {thumbsBusy=false;}
}
function toggleDrawer(show){
  const drawer=get('drawer');
  if(drawer.hidden===!show) return;
  drawer.hidden=!show;
  get('browse').setAttribute('aria-expanded',String(show));
  if(show) {
    if(!stripObserver) buildStrip();
    markStrip();
    for(const b of get('strip').children) stripObserver.observe(b);
  } else {
    thumbEpoch++;
    stripObserver?.disconnect();
    pendingThumbs.clear();
    thumbTask?.task.cancel();
    for(const canvas of get('strip').querySelectorAll('canvas')) canvas.width=canvas.height=1;
  }
  if(open) fitBook();
}


initStudio();
startReader();
