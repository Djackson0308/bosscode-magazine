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
 const response=await fetch(libraryHost+'/magazines',{cache:'no-store'});
 const row=(await response.json()).data?.find(x=>String(x.issue_number)===number);
 if(!row?.pdf_file)throw Error('This issue is unavailable.');
 return {...configure(number,alias&&location.origin==="https://bosscodemedia.com"?file:legacyPath(row.pdf_file),row.creative),loadingCover:libraryHost+"/magazines/file/"+number+".jpg"};
}
(async () => {
 const worker = new pdfjsLib.PDFWorker();
 worker.promise.catch(() => {});
 try {
  issue = await resolveIssue();
  // Load the PDF while the remaining reader scripts initialize.
  issueDocument = pdfjsLib.getDocument({
   url: issue.file,
   worker,
   isEvalSupported: false,
   disableAutoFetch: true,
   disableStream: true,
   rangeChunkSize: 524288,
  }).promise;
  // The reader displays load failures once its UI is initialized.
  issueDocument.catch(() => {});
  document.body.classList.toggle('still', issue.motion === false);
  for (const file of ['motion.js', 'leaf.js', 'reader.js?v=2', 'studio.js', 'play.js?v=2']) {
   await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.onload = resolve;
    script.onerror = reject;
    script.src = file;
    document.body.append(script);
   });
  }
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
