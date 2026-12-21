(()=>{
const site='https://bosscodemedia.com',reader='https://magazine.bosscodemedia.com/reader.html?issue=',video='https://www.youtube.com/watch?v='
const trail=(location.pathname==='/the-boss-bite'?'':site)+'/the-boss-bite#house-of-spudz',episode=video+'uLLjlAieS64',one=video+'NukOMiQESl0',two=video+'CZfe1hiIJd4',album='https://cormega.bandcamp.com/album/the-realness-ii'
const more={28:[['Watch the episode',episode],['Food Trail',trail]],26:[['Watch part one',one],['Part two',two],['Listen to the album ↗',album]]}
function links(list,label){
 const nav=document.createElement('nav');nav.className='six-links';nav.setAttribute('aria-label',label)
 for(const [title,url] of list){
 const a=document.createElement('a');a.textContent=title;a.href=url;nav.append(a)
 }
 return nav
}
function story(n){
 const food=n===28,s=document.createElement('article')
 s.className='six-story';s.id=food?'spudz-story':'cormega-story'
 const photo=food?'/media/boss-bite/episode-uLLjlAieS64.webp':'/media/tv/NukOMiQESl0.webp'
 const cover=food?'https://boss-code-magazine-api.dezthareason4ever.workers.dev/magazines/file/28.jpg':'/media/magazine/issue-page-1.webp'
 const title=food?'House of Spudz':'Cormega'
 s.innerHTML=`<div class="six-art"><img alt="" loading="lazy" src="${photo}"></div><div class="six-copy"><a href="${reader+n}"><img alt="Read Issue ${n} featuring ${title}" loading="lazy" src="${cover}"></a><span>${food?'The Boss Bite':'B.O.S.S. Code TV'} &nbsp; / &nbsp; Issue ${n}</span><h2>${title}</h2><p>${food?'We went for a loaded baked potato. How’d we end up at the Canton Pickle Fest? We brought the cameras, so you can see for yourself.':'What does it take to follow up a record people still live by? We sat down with Cormega twice. Put on <i>The Realness II</i> and hear what he meant.'}</p></div>`

 s.lastElementChild.append(links([...more[n],['Read Issue '+n,reader+n]],title))
 return s
}
const q=s=>document.querySelector(s)
function magazine(){
 for(const card of document.querySelectorAll('#editions04 .ed-card, #editions04 .ed-cover')){
  const n=new URL(card.href).searchParams.get('issue')
  if(!more[n]||card.dataset.six)continue
  card.dataset.six='1'
  const extra=links(more[n],'More from Issue '+n)
  if(card.matches('.ed-cover'))card.closest('.ed-lead').querySelector('.ed-links').after(extra)
  else {const group=document.createElement('div');group.className='six-group';card.before(group);group.append(card,extra)}
 }
}
function add(el,list){
 if(!el)return
 for(const [title,url] of list){
  if([...el.querySelectorAll('a')].some(a=>a.getAttribute('href')===url))continue
  const a=document.createElement('a');a.href=url;a.textContent=title;el.append(a)
 }
}
function home(){
 const watch=q('#conversations #watch'),legacy=q('#legacy .copy .links')
 if(watch?.querySelector('a')?.href===one)add(watch,[['Read Issue 26',reader+26],['Listen to the album ↗',album]])
 const first=legacy?.querySelector('a')?.href
 if(first===reader+26)add(legacy,[['Watch part two',two],['Listen to the album ↗',album]])
 if(first===episode)add(legacy,[['Read Issue 28',reader+28],['Food Trail',trail]])
 if(first===reader+28)add(legacy,more[28])
}
let pending=location.hash==='#house-of-spudz'
function food(){
 const rail=q('#bite-episodes'),select=q('#bite-destination-select')
 if(rail&&!q('#spudz-story'))rail.after(story(28))
 if(!select)return
 const opt=[...select.options].find(o=>o.text.trim().toUpperCase()==='HOUSE OF SPUDZ')
 if(pending&&opt){
  pending=false
  select.value=opt.value;select.dispatchEvent(new Event('change',{bubbles:true}))
  requestAnimationFrame(()=>{select.focus({preventScroll:true});select.closest('.bite-destination').scrollIntoView({block:'start',behavior:'instant'})})
 }
 const actions=q('.bite-destination-actions')
 if(actions){
  if(opt&&select.value===opt.value)add(actions,[['Read Issue 28',reader+28]])
  else actions.querySelector('a[href="'+reader+'28"]')?.remove()
 }
}
function update(){
 if(q('#bite-episodes'))food()
 if(q('.tv-episodes')&&!q('#cormega-story'))q('.tv-episodes').after(story(26))
 if(q('#editions04'))magazine()
 if(q('#conversations'))home()
}
function move(){pending=location.hash==='#house-of-spudz';food()}
if(location.pathname==='/the-boss-bite'){
 window.addEventListener('hashchange',move)
 document.addEventListener('click',e=>{if(e.target.closest('a')?.getAttribute('href')===trail&&location.hash==='#house-of-spudz'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)move()})
}
new MutationObserver(update).observe(document.documentElement,{subtree:true,childList:true,characterData:true})
update()
})()
