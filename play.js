(()=>{
const layer=document.createElement('div');document.body.append(layer)
layer.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:20;overflow:hidden'
let playerPage,playerMode,key='',player,origin,down,drag=false
const css=document.createElement('style');css.textContent='.lm{position:absolute;pointer-events:auto;background:transparent;border:none;padding:0;color:white;cursor:pointer}.lm:focus-visible,.lm:hover{outline:2px solid #ed3527;outline-offset:-2px}.lm span{position:absolute;right:0;bottom:0;border-radius:24px;background:#bb2019;color:white;font: bold 15px Arial;padding:7px 10px}.lm img{width:100%;height:100%;object-fit:cover}.lmPlayer{position:fixed;inset:0;margin:auto;width:min(90vw,1000px);height:min(75vh,56vw);overflow:hidden;background:#101010;border:0;padding:0;z-index:50}.lmPlayer::backdrop{background:#12100ee8}.lmPlayer button{position:absolute;right:0;top:0;background:#ed3527;color:white;padding:7px;z-index:1}.lmPlayer video,.lmPlayer iframe{display:block;width:100%;height:100%;border:none;object-fit:contain}@media(prefers-reduced-motion:no-preference){.lmPlayer{animation:lmIn .18s ease-out}@keyframes lmIn{from{opacity:0;transform:translateY(6px)}}}';document.head.append(css)
function stop(){if(!player)return;player.querySelector('video')?.pause();player.remove();player=null;origin?.focus({preventScroll:true})}
function play(a,b){stop();origin=b;playerPage=current;playerMode=immersive;let d=player=document.createElement('dialog'),r=b.getBoundingClientRect(),small=a.inline&&r.width>=200&&r.height>=145
 d.className='lmPlayer';d.setAttribute('aria-label',a.label);let close=document.createElement('button');close.textContent='Close ×';close.onclick=e=>{e.preventDefault();e.stopPropagation();stop()};d.oncancel=e=>{e.preventDefault();stop()}
 let v=document.createElement(a.type==='mp4'?'video':'iframe');v.title=a.label
 if(a.type==='mp4'){v.controls=v.playsInline=true;v.preload='metadata';v.onerror=()=>{let m=document.createElement('p');m.textContent='Video unavailable. Close to continue reading.';m.style.color='white';v.replaceWith(m)};v.addEventListener('stalled',()=>{if(!v.readyState&&d.isConnected){let msg=document.createElement('small');msg.textContent='Connection stalled. Close and retry when connected.';msg.style.cssText='position:absolute;left:0;top:0;color:white;background:#111';d.append(msg);v.addEventListener('playing',()=>msg.remove(),{once:true})}},{once:true});v.src=a.src}else{v.allowFullscreen=true;v.allow='fullscreen; encrypted-media; picture-in-picture';v.referrerPolicy='strict-origin-when-cross-origin';v.src='https://www.youtube-nocookie.com/embed/'+a.src.split('/').pop()}
 d.append(close,v);if(a.type==='youtube'){let hint=document.createElement('small');hint.textContent='Video unavailable or restricted? Close to return to this page.';hint.style.cssText='color:white;background:#111;position:absolute;left:0;top:0;padding:3px;pointer-events:none';d.append(hint)};document.body.append(d);if(small){Object.assign(d.style,{inset:'auto',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',margin:'0'});d.show()}else d.showModal()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('pagehide',stop);document.addEventListener('keydown',e=>{if(player&&e.key==='Escape'&&!document.fullscreenElement){e.stopImmediatePropagation();e.preventDefault();stop()}},true)
document.addEventListener('pointerdown',e=>{down=e;drag=!e.isPrimary},true);document.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>7)drag=true},true)
let contact
layer.addEventListener('touchstart',e=>{contact=e.touches.length===1?e.touches[0]:null},{passive:true})
layer.addEventListener('touchmove',e=>{if(e.touches.length!==1){contact=null;drag=true;return}if(!contact)return
const t=e.touches[0],dx=contact.clientX-t.clientX,dy=contact.clientY-t.clientY
if(Math.hypot(dx,dy)<7&&!drag)return
drag=true
if(!immersive){focus.scrollBy(dx,dy);contact=t}
if(e.cancelable)e.preventDefault()
},{passive:false})
layer.addEventListener('touchcancel',()=>{contact=null;drag=true})
layer.addEventListener('touchend',e=>{let start=contact;contact=null;if(!start||!drag)return
if(e.cancelable)e.preventDefault()
let dx=start.clientX-e.changedTouches[0].clientX,dy=start.clientY-e.changedTouches[0].clientY
if(immersive&&open&&!turn&&flip?.getState()==='read'&&Math.abs(dx)>35&&Math.abs(dx)>1.5*Math.abs(dy))get(dx>0?'next':'prev').click()
},{passive:false})
layer.addEventListener('wheel',e=>{if(!immersive&&!e.ctrlKey){focus.scrollBy(e.deltaX,e.deltaY);e.preventDefault()}},{passive:false})

function sync(){
 let pages=open&&!turn&&(!immersive||flip?.getState()==='read')?Array.from({length:immersive?lastVisible()-current+1:1},(_,i)=>[current+i+1,(immersive?canvases[current+i]:focusCanvas)?.getBoundingClientRect()]):[]
 if(immersive&&!leaf.hidden&&pages.length){let {w,h,x,y,single}=restLayout(),r=leaf.getBoundingClientRect();for(let pair of pages){let left=!single&&current!==0&&pair[0]===current+1;pair[1]={left:r.left+x-(left?w:0),top:r.top+y,width:w,height:h,side:left?-1:1}}} let clip=(immersive?stage:focus).getBoundingClientRect(),k=JSON.stringify([pages,clip,immersive]);if(k===key)return;if(player&&open&&current===playerPage&&immersive===playerMode&&!turn&&(!immersive||flip?.getState()==='read')){if(player.matches(':modal')||player.querySelector(':fullscreen'))return;let box=pages.find(([n])=>n===Number(origin.dataset.page))?.[1];if(box){let a=JSON.parse(origin.dataset.bounds);Object.assign(player.style,{left:box.left+a.x*box.width+'px',top:box.top+(a.y-(box.side?pageArch(box.side===1?a.x+a.w/2:1-a.x-a.w/2):0))*box.height+'px',width:a.w*box.width+'px',height:a.h*box.height+'px'});return}}key=k;stop();layer.replaceChildren()
 layer.style.clipPath='inset('+[clip.top,innerWidth-clip.right,innerHeight-clip.bottom,clip.left].map(x=>Math.max(0,x)+'px').join(' ')+')'
 for(let [page,r] of pages){if(!r?.width)continue
 for(let a of cleanRegions(issue.regions||[],documentPdf.numPages)){if(a.disabled||a.page!==page)continue
 let b=document.createElement(a.type==='link'?'a':'button');b.className='lm';b.dataset.page=page;b.dataset.bounds=JSON.stringify({x:a.x,y:a.y,w:a.w,h:a.h});b.setAttribute('aria-label',a.label);b.title=a.label
 Object.assign(b.style,{left:r.left+a.x*r.width+'px',top:r.top+(a.y-(r.side?pageArch(r.side===1?a.x+a.w/2:1-a.x-a.w/2):0))*r.height+'px',width:a.w*r.width+'px',height:a.h*r.height+'px'})
 if(a.type==='link'){b.href=a.src;b.target='_blank';b.rel='noopener noreferrer'}
 if(a.poster&&a.style==='thumbnail'){let img=new Image();img.loading='lazy';img.alt='';img.referrerPolicy='no-referrer';img.src=a.poster;b.append(img)}
 if(a.style==='highlight'){b.style.background='#ed352719';b.style.borderBottom='2px solid #ed3527'}else if(a.style!=='hidden'){let s=document.createElement('span');s.textContent=a.style==='link'?'↗':'▶';b.append(s)}
 b.draggable=false;b.onclick=e=>{e.stopPropagation();if(turn||e.detail&&drag||immersive&&flip.getState()!=='read')e.preventDefault();else if(a.type!=='link')play(a,b)};layer.append(b)}
 }}
new MutationObserver(sync).observe(stage,{subtree:true,attributes:true,childList:true,characterData:true})
window.addEventListener('resize',sync);focus.addEventListener('scroll',sync);document.addEventListener('fullscreenchange',sync);setInterval(()=>{if(!document.hidden&&(open||layer.childElementCount))sync()},180)
})()

