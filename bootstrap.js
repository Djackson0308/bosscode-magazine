'use strict';
let issue, issueDocument;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
const query=new URLSearchParams(location.search);
const libraryHost="https://boss-code-magazine-api.dezthareason4ever.workers.dev";
function legacyPath(path){
 const u=new URL(path,location.href);
 if(u.username||u.password||u.origin!==libraryHost||!/^\/magazines\/file\/[1-9]\d*\.pdf$/.test(u.pathname))throw Error('Unrecognized magazine location.');
 return u.href;
}
function configure(number,file,metadata={}){
 const m=metadata||{};
 const color=(x,d)=>/^#[a-f0-9]{6}$/i.test(x)?x:d;
 const stories=(Array.isArray(m.stories)?m.stories:[]).filter(x=>x?.title&&Number.isInteger(x.page)&&x.page>0).slice(0,3);
 return {regions:m.regions||[],autoFeatures:!Array.isArray(m.stories),number:String(number),file,paper:color(m.paper,'#f4efe4'),ink:color(m.ink,'#121212'),accent:color(m.accent,'#ed3527'),spread:34,tilt:-5,depth:1,duration:[420,545,700].includes(m.duration)?m.duration:545,motion:m.motion!==false,stories,sections:Array.isArray(m.sections)?m.sections.filter(s=>Array.isArray(s)&&typeof s[2]==='string'&&color(s[3],null)):[]};
}
async function resolveIssue(){
 if(query.has('preview')&&parent!==window){
  const data=await new Promise(resolve=>{
    const listen=e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.kind!=='publication-preview'||!(e.data.pdf instanceof Blob))return;
     window.removeEventListener('message',listen);resolve(e.data)};
    window.addEventListener('message',listen);
    parent.postMessage('reader-ready',location.origin);
  });
  const url=URL.createObjectURL(data.pdf);window.addEventListener('pagehide',()=>URL.revokeObjectURL(url),{once:true});
  return configure(data.number,url,data.creative);
 }
 const file=query.get('pdf'); const alias=/^\/magazine-reader\/issues\/current-issue-([1-9]\d{0,5})\.pdf$/.exec(file||''); const number=query.get('issue')||alias?.[1];
 const originals=['/magazine-reader/issues/cormega-26-web.pdf','/magazine-reader/issues/cormega-26.pdf',legacyIssue.legacyFile,'issue.pdf','https://magazine.bosscodemedia.com/CORMEGA%2026.pdf','https://bosscodemedia.com/magazine-reader/issues/cormega-26-web.pdf','https://pub-69ad8f1a82a844a8bfaf18afa69ed6fe.r2.dev/magazines/pdfs/1788731583950-CORMEGA-26.pdf','https://pub-69ad8f1a82a844a8bfaf18afa69ed6fe.r2.dev/magazines/pdfs/1788735106579-CORMEGA-26.pdf'];
 if(!number&&(!file||originals.includes(file))||number==='26')return {...legacyIssue,regions:await fetch(libraryHost+'/magazines/interactions/26',{cache:'no-store'}).then(r=>r.json()).then(x=>x.data||[]).catch(()=>[]),file:"https://magazine.bosscodemedia.com/CORMEGA%2026.pdf"};
 if(file&&!number)throw Error('Unrecognized magazine location.');
 if(!/^[1-9]\d{0,5}$/.test(number))throw Error('Invalid issue number.');
 const catalog=async()=>{const r=await fetch(libraryHost+'/magazines',{cache:'no-store',signal:AbortSignal.timeout?.(8500)});if(!r.ok)throw Error('Catalog unavailable');return r;};
 const response=await catalog().catch(()=>catalog());
 const row=(await response.json()).data?.find(x=>String(x.issue_number)===number);
 if(!row?.pdf_file)throw Error('This issue is unavailable.');
 return {quick28:number==="28"&&Number(row.revision)===5,...configure(number,alias&&location.origin==="https://bosscodemedia.com"?file:legacyPath(row.pdf_file),row.creative),loadingCover:libraryHost+"/magazines/file/"+number+".jpg"};
}
// Issue 28 revision 5 has full-page JPEGs with an invisible text layer on
// pages 2 and 3. Verify each range before displaying it. Leave the original
// PDF in charge of text, zoom, other pages and every fallback.
function quickOpening(publication,loadPdf) {
 const ranges = {
  2:[2264861,1085064,'ea81eb1b7b6799449e69f3d33a293a76b7bee4c4b332d1d738519582328ea971'],
  3:[9996237,908263,'1fe8e2dbb26e9fd79a2aabfe76f23dfff195893dccd7707b51f5a8a27efad206']
 };
 let pdf;
 function original(){
  if(!pdf) pdf=loadPdf().catch(e=>{pdf=null;throw e});
  return pdf;
 }
 async function section([start,size,sha]){
  const end=start+size-1;
  const response=await fetch(publication.file,{headers:{Range:'bytes='+start+'-'+end},signal:AbortSignal.timeout?.(10000)});
  if(response.status!==206 || response.headers.get('Content-Range')!=='bytes '+start+'-'+end+'/64399672'){
   await response.body?.cancel();
   return null;
  }
  const data=await response.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
  return hash===sha ? new Blob([data],{type:'image/jpeg'}) : null;
 }
 const opening=new Map();
 const statusNode=document.getElementById('status');
 let pending=0;
 for(const n of [2,3]) opening.set(n,section(ranges[n]).catch(()=>null));
 publication.previewPages={1:publication.loadingCover};
 delete publication.loadingCover;
 return {numPages:48,async getPage(n){
  if(n>3)return (await original()).getPage(n);
  const real=async()=> (await original()).getPage(n);
  return {
   getViewport:({scale})=>({width:612*scale,height:792*scale}),
   async getTextContent(){return (await real()).getTextContent()},
   cleanup(){},
   render(options){
    let cancelled=false,task;
    const report=n!==1 && options.viewport.width>200 && document.body.classList.contains('reading');
    if(report){pending++;statusNode.textContent='Opening pages…'}
    const promise=(async()=>{
     const blob=await opening.get(n);
     if(blob && options.viewport.width<=2550){
      let image;
      try {
       image=await createImageBitmap(blob,{resizeWidth:Math.ceil(options.viewport.width),resizeHeight:Math.ceil(options.viewport.height),resizeQuality:'high'});
       if(!cancelled) options.canvasContext.drawImage(image,0,0,Math.ceil(options.viewport.width),Math.ceil(options.viewport.height));
       return;
      }catch{}finally{image?.close()}
     }
     const page=await real();
     if(cancelled)return;
     task=page.render(options);
     try{await task.promise}finally{page.cleanup()}
    })();
    return {promise:promise.finally(()=>{
     if(report && --pending===0 && statusNode.textContent==='Opening pages…')statusNode.textContent='';
    }).then(()=>{if(cancelled)throw Object.assign(Error('Cancelled'),{name:'RenderingCancelledException'})}),cancel(){cancelled=true;task?.cancel()}};
   }
  };
 }};
}

(async () => {
 const worker = new pdfjsLib.PDFWorker();
 worker.promise.catch(() => {});
 try {
  issue = await resolveIssue();
  // Load the PDF while the remaining reader scripts initialize.
  const loadPdf = () => pdfjsLib.getDocument({
   url: issue.file,
   worker,
   isEvalSupported: false,
   disableAutoFetch: true,
   disableStream: true,
   rangeChunkSize: 524288,
  }).promise;
  issueDocument = issue.quick28 ? Promise.resolve(quickOpening(issue,loadPdf)) : loadPdf();
  // The reader displays load failures once its UI is initialized.
  issueDocument.catch(() => {});
  document.body.classList.toggle('still', issue.motion === false);
  await Promise.all(['motion.js','leaf.js','reader.js?v=2','studio.js','play.js?v=2'].map(file=>
   new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = false;
    script.onload = resolve;
    script.onerror = reject;
    script.src = file;
    document.body.append(script);
   })));
 } catch (error) {
  worker.destroy();
  throw error;
 }
})().catch(() => {
 document.querySelector('#status').textContent = 'This issue could not open. Return to the library or retry.';
});

if(parent!==window&&!query.has('preview')){
 const status=document.getElementById('status');
 const observer=new MutationObserver(()=>{
  const result=document.querySelector('#cover:enabled')?'ready':/could not|unavailable/i.test(status.textContent)?'error':null;
  if(result){observer.disconnect();parent.postMessage({channel:'boss-code-magazine-reader',status:result},location.origin)}
 });
 observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['disabled'],childList:true,characterData:true});
}
