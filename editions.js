(()=>{
const api='https://boss-code-magazine-api.dezthareason4ever.workers.dev'
const site='https://bosscodemedia.com'
const library='https://magazine.bosscodemedia.com'
const fallback={issue_number:28,featured:1,cover_url:api+'/magazines/file/28.jpg'}
const legacy={issue_number:26,cover_url:site+'/media/magazine/issue-page-1.webp'}
const editorial={
 28:['House of Spudz','The Boss Bite pulls up to House of Spudz. A few pages over, a question hits close to home. When did you stop making time for your dream?','Why Most Dreams Die Quietly · Guard Your Mind'],
 26:['Cormega','Cormega on The Realness II. Plus, Dez Tha Reason brings us “Exodus” and we meet the artists behind 3 Wise Men.','The Realness II · 3 Wise Men · Exodus']
}
const q=(s,p=document)=>p.querySelector(s)
const text=(e,t)=>{if(e)e.textContent=t}
const waiting=document.createElement('style')
waiting.textContent='.mag-hero,.mag-current,#magazine-library{visibility:hidden}'
document.head.append(waiting)
setTimeout(()=>waiting.remove(),4000)
const data=fetch(api+'/magazines',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>x?.data).catch(()=>null)
const style=document.createElement('style')
style.textContent=`
#editions04{background:#0d0a09;color:#fff9ef;font:16px/1.55 Inter,Arial,sans-serif;--gold:#ffd060}
#editions04 *{box-sizing:border-box}
#editions04 :is(h1,h2,h3,p){margin:0;color:inherit;letter-spacing:normal}
#editions04 a{text-decoration:none;color:inherit}
#editions04 .ed-lead{display:grid;grid-template-columns:1.15fr 1fr;align-items:center;padding:60px max(6%,calc((100% - 1180px)/2));gap:6%;background:radial-gradient(ellipse at 74% 47%,#96361788,transparent 49%),linear-gradient(90deg,#0e0808f9,#150806be),url(https://bosscodemedia.com/media/exhibitions/editorial-still.webp) center/cover;border-bottom:1px solid #774223}
#editions04 .ed-label{font:800 12px/1.5 Inter,Arial,sans-serif;letter-spacing:2px;color:var(--gold);text-transform:uppercase}
#editions04 h1{font:400 clamp(60px,7.4vw,116px)/1.05 Anton,Impact,'Arial Narrow',sans-serif;text-transform:uppercase;letter-spacing:-.025em;margin:22px 0 16px;overflow-wrap:anywhere}
#issue-home #editions04 :is(h1,h2){font-weight:900}#editions04 h1 em{display:block;color:var(--gold);font-style:normal}
#editions04 .ed-lead p{font-size:clamp(16px,1.4vw,20px);max-width:40ch;text-wrap:pretty}
#editions04 .ed-cover{display:block;width:min(95%,384px);margin:auto;transform:perspective(1200px) rotateY(-9deg) rotateZ(2deg);box-shadow:-8px 3px #eee0c7,-10px 4px #701910,0 28px 42px #000b;transition:transform .25s}
#editions04 .ed-cover:hover{transform:none}
#editions04 img{width:100%;display:block;aspect-ratio: .775;object-fit:contain}
#editions04 .ed-links{display:flex;flex-wrap:wrap;gap:20px;align-items:center;margin-top:28px;font:bold 14px Arial;letter-spacing:.4px}
#editions04 .ed-primary{background:linear-gradient(#ffdd83,#ffbd38);padding:17px 23px;border-radius:4px;color:#160f0a}
#editions04 .ed-shelf{max-width:1320px;margin:auto;padding:50px 6%;scroll-margin-top:86px}
#editions04 h2{font:normal clamp(32px,4vw,56px)/1.2 Anton,Impact,sans-serif;margin:7px 0 24px}
#editions04 .ed-origin{max-width:74ch;margin:-6px 0 30px;padding-left:18px;border-left:3px solid #ce3826}
#editions04 .ed-origin p{font-size:clamp(15px,1.4vw,18px);color:#f4e7dd;margin-bottom:10px;line-height:1.55;text-wrap:pretty}
#editions04 .ed-origin strong{color:var(--gold);font-size:15px}
#editions04 .ed-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
#editions04 .ed-card{display:grid;grid-template-columns:35% 1fr;align-items:center;gap:6%;padding:20px;background:linear-gradient(120deg,#301711,#130e0c);border:1px solid #64412b;border-radius:5px}
#editions04 .ed-card:hover{border-color:var(--gold)}
#editions04 .ed-card h3{font:700 clamp(20px,2vw,32px)/1.08 Inter,Arial,sans-serif;margin:9px 0}
#editions04 .ed-card p{color:#dfcfc3;font-size:14px}
#editions04 .ed-card strong{display:block;color:var(--gold);font-size:13px;margin-top:16px}
#editions04 .ed-reader{scroll-margin-top:88px;padding:16px 4%;background:#100e0c}
#editions04 .ed-reader iframe{display:block;width:100%;height:80dvh;border:0}
#editions04 .ed-reader a{display:inline-block;color:var(--gold);padding:12px 0}
@media(max-width:930px){#editions04 .ed-grid{grid-template-columns:1fr}#editions04 .ed-card{grid-template-columns:min(33%,160px) 1fr}}
@media(max-width:700px){#editions04 .ed-lead{grid-template-columns:1fr;gap:28px;padding:32px 6% 42px}#editions04 h1{font-size:clamp(40px,11.5vw,66px);margin:12px 0}#editions04 h1 em{display:inline}#editions04 .ed-label{font-size:10px;letter-spacing:1.3px}#editions04 .ed-links{font-size:12px;gap:15px;margin-top:18px}#editions04 .ed-primary{padding:15px}#editions04 .ed-cover{width:min(76%,294px)}#editions04 .ed-card{padding:12px}#editions04 .ed-card p{font-size:13px}#editions04 .ed-shelf{padding:32px 5%}}
@media(prefers-reduced-motion:reduce){#editions04 .ed-cover{transition:none}}
`
function record(raw){
 const n=Number(raw.issue_number||String(raw.issue_date).match(/\d+/)?.[0])
 if(!Number.isSafeInteger(n)||n<1)return null
 const [title,body,line]=editorial[n]||[raw.title||'Issue '+n,raw.description||'The latest issue of B.O.S.S. CODE Magazine.',raw.description||'B.O.S.S. CODE Magazine']
 return {n,title,body,line,cover:n===26?legacy.cover_url:api+'/magazines/file/'+n+'.jpg',url:library+'/reader.html?issue='+n,featured:Number(raw.featured)===1}
}
function mount(rows){
 const standalone=q('#issue-home'),hero=q('.mag-hero')
 if(!standalone&&!hero)return
 watch.disconnect();waiting.remove()
 const items=[...new Map([...(rows?.length?rows:[fallback]),legacy].filter(r=>r.published!==0&&!Number(r.archived)).map(record).filter(Boolean).map(r=>[r.n,r])).values()].sort((a,b)=>Number(b.featured)-Number(a.featured)||b.n-a.n)
 const current=items[0]
 document.head.append(style)
 const e=document.createElement('div');e.id='editions04'
 e.innerHTML='<section class="ed-lead"><div><div class="ed-label"></div><h1></h1><p></p><div class="ed-links"><a class="ed-primary"></a><a href="#magazine-library">ALL ISSUES ↓</a></div></div><a class="ed-cover"><img alt=""></a></section><section id="magazine-library" class="ed-shelf"><div class="ed-label">THE COVER ARCHIVE</div><h2>A NEW CHAPTER. A DEEPER LEGACY.</h2><div class="ed-origin"><p>B.O.S.S. CODE Magazine began in 2013. When we relaunched, we kept the original issue numbers to honor the artists, entrepreneurs and voices who helped build these pages.</p><p>Only some of our back issues are available here, so you’ll see gaps in the numbering.</p><strong>Greatness Is A Decision.</strong></div><div class="ed-grid"></div></section><section class="ed-reader" id="magazine-reader" hidden></section>'
 const reader=q('.ed-reader',e)
 function open(item){
 reader.hidden=false
 reader.innerHTML='<a target="_blank" rel="noopener">Open in a new tab ↗︎</a><iframe allowfullscreen allow="fullscreen; clipboard-write"></iframe>'
 q('a',reader).href=item.url
 const frame=q('iframe',reader);frame.title=item.title+' · Issue '+item.n;frame.src=item.n===26?item.url:'/magazine-reader/reader.html?'+new URLSearchParams({pdf:'/magazine-reader/issues/current-issue-'+item.n+'.pdf',logo:'/media/magazine-logo.webp'})
 if(document.fullscreenEnabled){const full=document.createElement('button');full.textContent='Full screen';full.style.cssText='margin-left:24px;background:none;color:white;cursor:pointer;border:1px solid #ac8441;padding:8px 12px';full.onclick=()=>frame.requestFullscreen().catch(()=>frame.focus());frame.before(full)}
 frame.focus({preventScroll:true});reader.scrollIntoView({block:'start'})
 }
 function link(el,item){
 el.href=item.url
 if(!standalone&&item.n!==26)el.onclick=ev=>{if(!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey){ev.preventDefault();open(item)}}
 }
 text(q('.ed-label',e),'B.O.S.S. CODE MAGAZINE   /   ISSUE '+current.n)
 const h=q('h1',e)
 if(current.n===28){h.append('House of ');const em=document.createElement('em');em.textContent='Spudz';h.append(em)}else text(h,current.title)
 text(q('p',e),current.body);text(q('.ed-primary',e),'READ ISSUE '+current.n+'  ↗︎')
 link(q('.ed-primary',e),current);link(q('.ed-cover',e),current)
 q('img',e).src=current.cover;q('img',e).alt=current.title+' • Read Issue '+current.n
 for(const item of items){
 const card=document.createElement('a');card.className='ed-card'
 card.innerHTML='<img alt=""><div><span class="ed-label"></span><h3></h3><p></p><strong>READ ISSUE ↗︎</strong></div>'
 q('img',card).src=item.cover;text(q('span',card),'ISSUE '+item.n+(item===current?'  /  CURRENT':''));text(q('h3',card),item.title);text(q('p',card),item.line);link(card,item)
 q('.ed-grid',e).append(card)
 }
 if(standalone)standalone.replaceChildren(e)
 else{
 for(const node of document.querySelectorAll('.mag-hero,#magazine-reader,#magazine-library,.mag-highlights,.mag-history')){node.hidden=true;node.style.setProperty('display','none','important');node.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));node.removeAttribute('id')}
 hero.before(e)
 text(q('.mag-about>p:not(.mag-kicker)'),'We started this magazine because some of the best conversations happen after the first question. Who put you on? What did you have to own? Who are you bringing with you?')
 }
 if(!standalone&&location.hash==='#magazine-reader')open(current)
 if(location.hash==='#magazine-library')q('.ed-shelf',e).scrollIntoView()
}
let loaded=false,rows
function run(){if(loaded)mount(rows)}
const watch=new MutationObserver(run);watch.observe(document.documentElement,{childList:true,subtree:true})
Promise.race([data,new Promise(resolve=>setTimeout(()=>resolve(null),3500))]).then(x=>{rows=Array.isArray(x)?x:null;loaded=true;run()})
})()
