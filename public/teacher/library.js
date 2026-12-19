/* Site-scoped IndexedDB. The offline file is an explicit document, never a
   serialized browser session. No remote calls or source HTML in backups. */
window.LessonLibrary = (() => {
  'use strict';
  const site = document.body.dataset.site, dataNode=document.getElementById('lm-data');
  const offline = !!dataNode;
  const embedded = offline ? JSON.parse(dataNode.textContent) : null;
  const files = ['../math-shared/formulas/authored-math.css', 'studio.css','math-lab.css',
    '../math-shared/formulas/authored-math.js','math-lab.js','library.js','studio.js'];
  let database;
  function open() {
    if(!database) database=new Promise((yes,no)=>{
      const conn=indexedDB.open('learning-maths-'+site+'-teacher',1);
      conn.onupgradeneeded=()=>conn.result.createObjectStore('materials',{keyPath:'id'});
      conn.onerror=()=>no(conn.error);
      conn.onsuccess=()=>yes(conn.result);
    });
    return database;
  }
  async function run(op, value) {
    const db=await open();
    return new Promise((yes,no)=>{
      const transaction=db.transaction('materials',['get','getAll'].includes(op)?'readonly':'readwrite');
      const store=transaction.objectStore('materials');
      const request=op==='getAll'?store.getAll():store[op](value);
      transaction.oncomplete=()=>yes(request.result);
      transaction.onabort=transaction.onerror=()=>no(transaction.error||request.error);
    });
  }
  async function getText(url) {
    const r=await fetch(url);
    if(!r.ok)throw Error(url+' • '+r.status);
    return r.text();
  }
  const clip=s=>String(s||'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').slice(0,90).trim()||'Learning Maths';
  function download(data,name,mime){
    const url=URL.createObjectURL(new Blob([data],{type:mime}));
    const a=document.createElement('a'); a.href=url; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function asData(blob){
    return new Promise((yes,no)=>{
      const file=new FileReader(); file.onload=()=>yes(file.result); file.onerror=()=>no(file.error);
      file.readAsDataURL(blob);
    });
  }
  let packed;
  async function resources(){
    if(offline)return Array.from(document.querySelectorAll('[data-lm-part]'),e=>e.outerHTML).join('\n');
    if(packed)return packed;
    const parts=await Promise.all(files.map(getText));
    const licence=await getText('../math-shared/formulas/LICENSE.txt');
    const fonts=[...new Set(Array.from(parts[0].matchAll(/url\((fonts\/[\w.-]+\.woff2)\)/g),m=>m[1]))];
    await Promise.all(fonts.map(async path=>{
      const res=await fetch('../math-shared/formulas/'+path);
      if(!res.ok)throw Error(path);
      const url=await asData(new Blob([await res.arrayBuffer()],{type:'font/woff2'}));
      parts[0]=parts[0].replaceAll('url('+path+')','url('+url+')');
    }));
    parts[0]='/* '+licence.replaceAll('*/','* /')+' */\n'+parts[0].replace(/,url\(fonts\/[^)]+\) format\("[^"]+"\)/g,'');
    if(/url\(fonts\//.test(parts[0]))throw Error('Incomplete fonts');
    packed=parts.map((s,i)=>i<3?' <style data-lm-part>'+s+'</style>':
      '<script data-lm-part>'+s.replace(/<\/script/gi,'<\\/script')+'</script>').join('\n');
    return packed;
  }
  const encode = x=>JSON.stringify(x).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
  const meta='<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,">';
  async function portable(doc, bank, lang, scope){
    const body=await resources();
    const html='<!doctype html><html><head>'+meta+'<title>Learning Maths</title></head><body data-site="'+site+'">'+
      '<main id="studio"></main><div role="status" id="notice"></div><dialog id="modal"></dialog>'+
      '<script type="application/json" id="lm-data">'+encode({schema:1,site,lang,doc,bank,scope})+'</script>\n'+body+'</body></html>';
    download(html,clip(doc.classroom+' '+(doc.title[lang]||doc.title.zh||doc.title.en))+' — HTML.html','text/html;charset=utf-8');
  }
  async function printFile(content,lang,name){
    const styles=Array.from((await resources()).matchAll(/<style data-lm-part[^>]*>[\s\S]*?<\/style>/g),m=>m[0]).join('\n');
    const html='<!doctype html><html lang="'+(lang==='en'?'en':'zh-Hant')+'"><head>'+meta+
      '<title>Learning Maths</title>'+styles+'</head><body class="handout">'+content+'</body></html>';
    download(html,clip(name)+'.html','text/html;charset=utf-8');
  }
  async function readFile(file){
    // Extract the published JSON envelope without ever creating an HTML document.
    const text=await file.text();
    const match=text.match(/<script type="application\/json" id="lm-data">([\s\S]*?)<\/script>/);
    const payload=JSON.parse(match?match[1]:text,(k,v)=>{
      if(['__proto__','prototype','constructor'].includes(k))throw Error('Invalid key');
      return v;
    });
    if(payload.schema!==1||payload.site!==site)throw Error(site);
    const docs=payload.doc?[payload.doc]:payload.docs;
    if(!Array.isArray(docs)||!docs.length)throw Error('No materials');
    const key=s=>typeof s==='string'&&/^[\w.:_-]+$/.test(s)&&!Object.hasOwn(Object.prototype,s);
    const bad=()=>{throw Error('Invalid lesson format')};
    const checkQ=q=>{if(!q||!key(q.id)||!q.stem||!Array.isArray(q.steps)||!q.answer)bad()};
    if(new Set(docs.map(d=>d.id)).size!==docs.length)bad();
    for(const d of docs){
      if(!key(d.id)||!d.title||typeof d.classroom!=='string'||!Array.isArray(d.slides)||!d.slides.length
        ||!d.questions||!Array.isArray(d.sheets)||!d.sheets.length||d.site!==site)bad();
      for(const [id,q] of Object.entries(d.questions)){checkQ(q);if(q.id!==id)bad()}
      for(const s of d.slides){
        if(!key(s.id)||!Array.isArray(s.blocks)||!s.title||!Array.isArray(s.ink))bad();
        for(const path of s.ink)if(!Array.isArray(path.points)||path.points.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))bad();
        for(const o of s.blocks){
          if(!key(o.id)||!['lab','image','question','text','steps','formula'].includes(o.kind)
            ||![o.x,o.y,o.w,o.h,o.reveal,o.size].every(Number.isFinite))bad();
          if(o.kind==='question'&&!Object.hasOwn(d.questions,o.qid))bad();
          if(o.kind==='steps'&&!Array.isArray(o.steps))bad();
          if(o.kind==='lab'&&(!o.model||typeof o.model!=='object'))bad();
        }
      }
      for(const w of d.sheets){
        if(!key(w.id)||!Array.isArray(w.items)||!w.title)bad();
        for(const item of w.items){checkQ(item.q); if(item.base)checkQ(item.base)}
      }
    }
    return docs;
  }
  return {site,offline,embedded,run,download,asData,portable,printFile,readFile,clip,
    backup: (docs,name)=>download(encode({schema:1,site,docs}),clip(name)+'.json','application/json'),
    json:async path=>JSON.parse(await getText(path))};
})();
