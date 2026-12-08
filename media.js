function cleanRegions(items,n){
 if(!Array.isArray(items)||items.length>300)throw Error('Limit 300 regions')
 function url(s){if(typeof s!=='string'||s.length>1500||!/^https:\/\//i.test(s))throw Error('Use an HTTPS URL')
 let u=new URL(s);if(u.username||u.password||u.port||!u.hostname.includes('.')||u.hostname.endsWith('.')||/\.(?:js|mjs|exe|bat|cmd|html?\.exe|svg|ps1|msi|scr|jar)$/i.test(decodeURIComponent(u.pathname))||/^[\d.]+$|\.(local|internal|localhost)$/.test(u.hostname))throw Error('Use a public HTTPS destination');return u}
 return items.map(({page,x,y,w,h,label,type,src,poster,visible,disabled,inline,style})=>{
 if(!Number.isInteger(page)||page<1||page>n||![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<.005||h<.005||x+w>1.000001||y+h>1.000001||typeof label!=='string'||!label.trim()||label.length>120)throw Error('Check region bounds and accessible label')
 let u=url(src)
 if(type==='youtube'){let id=u.hostname==='youtu.be'?u.pathname.slice(1):/^(www\.|m\.)?youtube\.com$/.test(u.hostname)?u.searchParams.get('v')||u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]:''
 if(!/^[\w-]{11}$/.test(id))throw Error('Enter a YouTube video link');src='https://youtu.be/'+id}
 else if(type!=='link'&&!(type==='mp4'&&/\.mp4$/i.test(u.pathname)))throw Error('Use an MP4 file or YouTube link')
 if(type==="mp4"&&!["bosscodemedia.com","magazine.bosscodemedia.com"].includes(u.hostname))throw Error("Use an approved B.O.S.S. media host");if(poster&&!["bosscodemedia.com","magazine.bosscodemedia.com"].includes(url(poster).hostname))throw Error("Use a B.O.S.S. thumbnail");return {style:["hidden","link","play","thumbnail","highlight"].includes(style)?style:visible===false?"hidden":type==="link"?"link":"play",page,x,y,w,h,label,type,src,poster:poster?url(poster).href:'',visible:visible!==false,disabled:!!disabled,inline:!!inline}
 })}
async function annotations(pdf,page){
 const p=await pdf.getPage(page),v=p.getViewport({scale:1}),out=[]
 for(const a of await p.getAnnotations({intent:'display'})){if(a.subtype!=='Link'||!a.url)continue
 try{let [l,t,r,b]=v.convertToViewportRectangle(a.rect);out.push(...cleanRegions([{page,x:Math.min(l,r)/v.width,y:Math.min(t,b)/v.height,w:Math.abs(r-l)/v.width,h:Math.abs(t-b)/v.height,label:new URL(a.url).hostname,type:'link',src:a.url,visible:false}],pdf.numPages))}catch{}}
 return out}
if(typeof module!=='undefined')module.exports=cleanRegions