/* Learning Maths • HTML teaching studio. All document changes use stable IDs.
 * Instructor-only information stays outside the presentation and student renderer. */
(() => {
 'use strict';
 const L=LessonLibrary, {site,offline,embedded}=L, junior=site==='junior-math';
 const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
 const app=$('#studio'), dialog=$('#modal'), params=new URLSearchParams(location.search);
 const id=()=>crypto.getRandomValues(new Uint32Array(3)).join('-');
 const cp=o=>structuredClone(o), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,Number(v)||0)), pair=(zh='',en='')=>({zh,en});
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const src=s=>typeof s==='string'&&/^data:image\/(?:png|jpe?g|webp|svg\+xml|gif);base64,[A-Za-z0-9+/=]+$/.test(s)?s:'';
 const color=(v,fallback='#142f3a')=>/^#[0-9a-f]{6}$/i.test(v)?v:fallback;
 let lang=embedded?.lang||params.get('lang')||document.documentElement.lang.slice(0,2);
 if(!['zh','en','bi'].includes(lang))lang='zh';
 const ui=(zh,en)=>lang==='en'?en:zh, tr=(o,l=lang)=>typeof o==='string'?o:String((l==='en'?o?.en:o?.zh)||o?.zh||o?.en||'');
 const words=o=>[o?.zh,o?.en].join(' ').toLowerCase();
 const missing=o=>o&&typeof o==='object'&&!!o.zh!==!!o.en;
 const when=t=>new Date(t).toLocaleString(lang==='en'?'en-GB':'zh-HK',{dateStyle:'medium',timeStyle:'short'});
 const paths={
  play:'M6 4l14 8-14 8z', plus:'M12 5v14M5 12h14', menu:'M4 5h16M4 12h16M4 19h16',folder:'M3 5h7l2 3h9v12H3z',
  close:'M5 5l14 14M19 5L5 19',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',
  back:'M4 12h16M10 6l-6 6 6 6',save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', copy:'M8 8h12v13H8zM15 5V3H3v13h2',
  undo:'M8 4l-5 5 5 5M3 9h11a6 6 0 0 1 0 12H9',redo:'M16 4l5 5-5 5m5-5H10a6 6 0 0 0 0 12h5',
  edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',paper:'M5 3h10l4 4v14H5zM8 10h7M8 14h7M8 18h4',
  image:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h1',lab:'M3 3v18h18M4 16C9 16 8 6 13 6s4 9 8 9',
  text:'M4 8V4h16v4M12 4v16m-4 0h8',bank:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15',
  settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 4v6h4V4zM13 14v6h4v-6z',expand:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6',
  trash:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7',
  board:'M3 4h18v13H3zM12 17v4m-5 0 2-4m8 4-2-4',laser:'M3 12h3m12 0h3M12 3v3m0 12v3M9 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0',
  pen:'M4 20l6-2L21 7l-4-4L6 14zM6 14l4 4',search:'M16 16l5 5M3 10a7 7 0 1 1 14 0 7 7 0 0 1-14 0'
 };
 const icon=k=>k?`<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`:'';
 const btn=(a,label,ic='',cls='',attr='')=>`<button type="button" data-do="${esc(a)}" class="${cls}" title="${esc(label)}" aria-label="${esc(label)}" ${attr}>${icon(ic)}${cls.includes('solo')?'':'<span>'+esc(label)+'</span>'}</button>`;
 const options=(list,value)=>list.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(t)}</option>`).join('');
 const modeSwitch=()=>`<select class="language" data-lang aria-label="Language / 語言">${options([['zh','繁中'],['en','EN'],['bi','中 / EN']],lang)}</select>`;
 const maths=s=>String(s||'').split(/(\$\$[^$]+\$\$|\$[^$\n]+\$|\\\(.*?\\\))/g).map((v,i)=>{
   if(i%2===0)return esc(v);
   const tex=v.replace(/^(?:\${1,2}|\\\()|(?:\${1,2}|\\\))$/g,'');
   try{return MathAuthoredMath.render('\\('+tex+'\\)')}catch{return '<mark class="tex-error">'+esc(v)+'</mark>'}
 }).join('');
 function content(o,l=lang) {
   if(l==='bi'&&o?.zh&&o?.en&&o.zh!==o.en)return maths(o.zh)+'<span class="translation" lang="en">'+maths(o.en)+'</span>';
   return maths(tr(o,l));
 }
 let timer;
 function notify(message){const n=$('#notice');n.textContent=message;n.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>n.classList.remove('visible'),4000)}
 function fail(e){console.error(e);notify(ui('未能完成，原稿已保留。','Could not finish. Original retained. ')+e.message)}
 function modal(title,body,wide=false){
   dialog.className=wide?'wide':'';
   dialog.innerHTML=`<header><h2>${esc(title)}</h2>${btn('close',ui('關閉','Close'),'close','solo')}</header><div class="dialog-body">${body}</div>`;
   if(!dialog.open)dialog.showModal();
 }
 const close=()=>dialog.close();
 const allLessons=new Map();
 let catalog=[], bank=embedded?.bank||[], doc, slideNo=0, selected='', sheetNo=0, view='library', libraryTab='catalog';
 let drawer='', pointer='', inkColor='#b33822', redo=[], undo=[], prevText='', savedTimer, saving=Promise.resolve(true);
 let dirty=false,storageFailed=false,revision=0;
 let pending=[], lastLecture=[], boardScale=1, cleanups=[], filter='', group='', qTarget='', filteredBank=[];
 const slide=()=>doc.slides[slideNo], block=()=>slide()?.blocks.find(o=>o.id===selected), sheet=()=>doc.sheets[sheetNo];
 const language=()=>{document.documentElement.lang=lang==='en'?'en':'zh-Hant';document.title=(doc?tr(doc.title):ui('教師備課室','Teaching studio'))+' · Learning Maths'};
 function status(t){const el=$('#status');if(el)el.textContent=t}
 const savedText=()=>dirty?(offline?ui('離線改稿 · 請另存','Edited · Save a copy'):storageFailed?ui('未儲存 · 請匯出','Not saved · Export'):ui('儲存中…','Saving…')):offline?ui('離線檔','Offline file'):storageFailed?ui('僅匯出檔案','File only'):ui('已存本機','Saved locally');
 function saved(token,external=false){
   if(revision===token){dirty=false;if(!external)storageFailed=false;status(savedText())}
 }
 window.addEventListener('beforeunload',e=>{
   if(dirty){e.preventDefault();e.returnValue=''}
 });
 function save(){
   clearTimeout(savedTimer);
   if(!doc||offline||!dirty)return Promise.resolve(true);
   const copy=cp(doc),token=revision;
   saving=saving.then(()=>L.run('put',copy)).then(()=>{saved(token);return !dirty}).catch(()=>{
     storageFailed=true;status(savedText());notify(ui('未能寫入本機，請另存 HTML 或備份。','Storage unavailable. Export a copy.'));
     return false;
   });
   return saving;
 }
 function touch(){
   dirty=true;revision++;doc.updated=Date.now();
   status(offline?ui('已改稿 · 請另存','Edited · Save a copy'):ui('儲存中…','Saving…'));
   clearTimeout(savedTimer);savedTimer=setTimeout(save,350);
 }
 window.addEventListener('pagehide',()=>{if(doc&&!offline)save()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&doc&&!offline)save()});
 function capture(){return {doc:cp(doc),slideNo,sheetNo,selected}}
 function before(){
   undo.push(capture());if(undo.length>35)undo.shift();
   redo=[];prevText='';
 }
 function historyStep(from,to){
   if(!from.length)return;
   to.push(capture());
   ({doc,slideNo,sheetNo,selected}=from.pop());
   prevText='';touch();paint();
 }
 function change(fn){before();fn();touch();paint()}
 function baseBlock(kind,x=64,y=156,w=1152,h=485){
   return {kind,x,y,w,h,id:id(),size:36,reveal:0,animation:'fade',color:'#142f3a'};
 }
 function newSlide(title=pair(ui('新一頁','New slide'),ui('New slide','New slide'))){
   return {id:id(),title,notes:pair(),blocks:[],ink:[],progress:0};
 }
 function fromSource(s){
   const p=newSlide(s.title);p.notes=s.notes||pair();
   const body=tr(s.body), hasLab=s.interactive, hasQ=s.questionId;
   const width=hasLab?505:1152;
   if(hasQ)p.blocks.push({...baseBlock('question',64,137,width,528),qid:s.questionId});
   else if(body||s.steps?.length)p.blocks.push({...baseBlock('steps',64,137,width,528),value:s.body||pair(),steps:s.steps||[]});
   if(hasLab)p.blocks.push({...baseBlock('lab',body||hasQ?597:64,125,body||hasQ?625:1152,540),model:cp(hasLab)});
   return p;
 }
 const makeRow=(q,link=true)=>({id:id(),q:cp(q),base:link?cp(q):null,lines:4,page:false});
 const newSheet=(title,qs=[])=>({id:id(),title,items:qs.map(q=>makeRow(q)),columns:1,heading:pair(),scale:16});
 function createDoc(data){
   if(data)data=cp(data);
   const title=data?.title||pair('我的課堂','My lesson');
   const qs=data?.questions||[];
   const pages=data?.slides.map(fromSource)||[newSlide(pair('第一頁','First slide'))];
   const used=new Set(pages.flatMap(p=>p.blocks.map(o=>o.qid)));
   const rows=qs.filter(q=>used.has(q.id));
   return {id:id(),site,title:cp(title),classroom:'',source:data?.id||'',updated:Date.now(),
     slides:pages,questions:cp(Object.fromEntries(qs.map(q=>[q.id,q]))),
     sheets:[newSheet(cp(title),rows)]};
 }
 async function start(data,mode='edit'){
   if(doc&&!(await save()))return;
   if(doc&&offline&&dirty&&!confirm(ui('尚有未另存的改動。要放棄改動並開啟匯入檔嗎？','Discard unsaved edits and open the imported material?')))return;
   doc=data;slideNo=0;sheetNo=0;selected='';view=mode;pointer='';drawer='';undo=[];redo=[];lastLecture=[];
   revision++;dirty=!offline||data!==embedded?.doc;storageFailed=false;
   paint();if(!offline)await save();
 }
 async function lesson(entry){
   if(!allLessons.has(entry.id)){
     const p=L.json('lessons/'+encodeURIComponent(entry.id)+'.json');
     allLessons.set(entry.id,p);
     p.catch(()=>allLessons.delete(entry.id));
   }
   return allLessons.get(entry.id);
 }
 const logo=()=>`<span class="brand"><svg viewBox="0 0 40 40" aria-hidden="true"><path fill="currentColor" d="M1 35 19 3v32Zm23 0V13l14 22Z"/><path fill="#db973e" d="M23 3h11v11H23z"/></svg>Learning Maths</span>`;
 const tag=()=>junior?ui('初中數學','Junior Mathematics'):ui('高中數學','Senior Mathematics');
 const kind=k=>({pack:ui('課堂包','Lesson pack'),lesson:ui('主課節','Lesson'),skill:ui('技能小課','Skill')})[k]||k;
 let drafts=[];
 const homeHref=()=>'/'+site+'/'+(lang==='en'?'':'zh/');
 const searchBar=(field,value,hint)=>`<label class="search">${icon('search')}<input type="search" id="${field}" placeholder="${esc(hint)}" aria-label="${esc(hint)}" value="${esc(value)}"></label>`;
 async function library(){
   if(offline)return;
   if(!(await save()))return;
   doc=null;view='library';language();
   try{drafts=(await L.run('getAll')).sort((a,b)=>b.updated-a.updated)}
   catch{drafts=[];notify(ui('本機儲存不可用，請匯出檔案。','Storage unavailable. Export a file to keep your work.'))}
   app.className='library';
   app.innerHTML=`<nav class="mast"><a href="${homeHref()}">${logo()}</a><a href="${homeHref()}">${tag()}</a><div class="space"></div>${modeSwitch()}${btn('import',ui('匯入教材','Import'),'folder')}${btn('backup',ui('備份教材庫','Backup'),'save')}</nav>
   <div class="catalog"><header class="catalog-head"><div><div class="eyebrow">${tag()} &nbsp;/&nbsp; HTML</div><h1>${ui('教師備課室','Teaching studio')}</h1>
   <p>${ui('揀一堂課，改成適合班上學生的簡報和工作紙。','Open a lesson and adapt its slides and worksheets to your class.')}</p></div>
   <div class="actions">${btn('blankSheet',ui('空白工作紙','New worksheet'),'paper')}${btn('blank',ui('新簡報','New slides'),'plus','primary')}</div></header>
   <div class="tabs">${btn('catalog',ui('現成課堂','Lessons')+' · '+catalog.length,'board',libraryTab==='catalog'?'active':'')}${btn('my',ui('本機教材','My materials')+' · '+drafts.length,'folder',libraryTab==='my'?'active':'')}</div>
   <div class="filter">${searchBar('filter',filter,ui('搜尋課題、章節或班別','Search titles, chapters or classes'))}
   <select id="group" aria-label="${ui('分類','Filter')}">${options([['',ui('全部','All')],...(libraryTab==='my'?[...new Set(drafts.map(d=>d.classroom).filter(Boolean))].map(k=>[k,k]):junior?[['g7','初一 · 7'],['g8','初二 · 8']]:[['lesson',kind('lesson')],['skill',kind('skill')]])],group)}</select><span id="resultCount"></span></div>
   <div id="collection"></div></div>`;
   list();
 }
 function list(){
   const mine=libraryTab==='my', source=mine?drafts:catalog;
   const rows=source.filter(d=>(!group||(mine?d.classroom===group:d.kind===group||d.id.startsWith(group)))&&
     [words(d.title),words(d.summary),d.id,d.classroom,d.chapter].join(' ').toLowerCase().includes(filter.trim().toLowerCase()));
   $('#resultCount').textContent=rows.length+' / '+source.length;
   $('#collection').innerHTML=rows.map(d=>{
     const i=source.indexOf(d), label=mine?d.classroom||ui('個人','Private'):kind(d.kind);
     const sec=mine?when(d.updated):tr(d.summary);
     return `<article class="entry"><div class="entry-id">${String(i+1).padStart(2,'0')}</div><div class="entry-name">
     <div class="meta">${esc(label)} &nbsp;·&nbsp; ${mine?d.slides.length+ui(' 幕',' slides'):d.count+ui(' 題',' questions')}</div>
     <h3>${content(d.title)}</h3><p>${maths(sec)}</p></div>
     <div class="actions">${mine?btn('duplicate:'+i,ui('另存副本','Duplicate'),'copy','solo')+btn('remove:'+i,ui('刪除','Delete'),'trash','solo'):`<a class="source" href="${homeHref()+esc(d.path)}">${ui('原課','Source')} ↗</a>`}
     ${btn('open:'+i,ui('編輯','Edit'),'edit')}${btn('teach:'+i,ui('授課','Teach'),'play','soft')}</div></article>`;
   }).join('')||`<div class="empty">${!mine||source.length?ui('找不到相關教材。','No matches.'):ui('開啟課堂後，副本會自動儲存在這個瀏覽器。','Open a lesson to save a copy in this browser.')}</div>`;
 }

 const num=(i)=>String(i+1).padStart(2,'0');
 const typeName=k=>({text:ui('文字','Text'),steps:ui('逐步講解','Steps'),formula:ui('公式','Formula'),question:ui('題目','Question'),lab:ui('數學互動','Maths lab'),image:ui('圖片','Image')})[k];
 const labelPage=i=>ui('第 '+(i+1)+' 幕','Slide '+(i+1));
 const getQ=o=>doc.questions[o.qid];
 const total=(o)=>{
   const q=o.kind==='question'?getQ(o):null;
   return o.reveal+(q?(q.hints?.length||0)+q.steps.length+Number(!!(tr(q.answer)||q.answerImage)):o.steps?.length||0);
 };
 const maximum=p=>Math.max(0,...p.blocks.map(total));
 const validPoints=p=>p.points.map(pt=>pt.map(Number).join(',')).join(' ');
 const img=(s,l=lang)=>src(tr(s,l))?`<img class="figure" alt="${ui('題圖','Diagram')}" src="${src(tr(s,l))}">`:'';
 function lines(o,p){
   const q=o.kind==='question'?getQ(o):null;
   const head=q?q.stem:o.value;
   const steps=q?[...(q.hints||[]).map((v,i)=>[ui('提示 ','Hint ')+(i+1),v,'hint']),...q.steps.map((v,i)=>[String(i+1),v,'step']),
     ...(tr(q.answer)||q.answerImage?[[ui('答','Ans'),q.answer,'answer']]:[])]:(o.steps||[]).map((v,i)=>[String(i+1),v,'step']);
   const diagram=q?img(q.image):'';
   const upto=view==='play'?p.progress-o.reveal:Infinity;
   // Only mount revealed content on the projector. Long solutions keep the latest
   // lines in view, with every earlier step available using the previous-step key.
   const stop=clamp(upto,0,steps.length);
   const first=view==='play'&&q?Math.max(0,stop-4):0;
   const working=steps.slice(first,stop).map(([k,v,cls],i)=>`<div class="part ${cls}"><b>${esc(k)}</b><div>${content(v)}${cls==='answer'?img(q.answerImage):''}</div></div>`).join('');
   return `<div class="lesson-copy ${diagram?'with-img':''}"><div class="prose"><div class="stem">${content(head)}</div>${working}</div>${diagram}</div>`;
 }
 function fit(){
   if(!$('#stage'))return;
   const wrap=$('#stage'), paper=$('#paper');
   boardScale=Math.max(.08,Math.min((wrap.clientWidth-2)/1280,(wrap.clientHeight-2)/720));
   paper.style.transform='translate(-50%,-50%) scale('+boardScale+')';
   for(const f of $$('.fit')){
     const max=clamp(f.dataset.size,15,120);
     const over=()=>f.scrollHeight>f.clientHeight+2||f.scrollWidth>f.clientWidth+3;
     const set=n=>{f.style.fontSize=n+'px'};
     const rows=Array.from(f.querySelectorAll('.part'));
     f.classList.remove('dense');rows.forEach(el=>el.hidden=false);
     if(view==='play'&&f.classList.contains('question')&&rows.length>1){
       set(Math.min(max,25));
       while(rows.length>1&&over())rows.shift().hidden=true;
     }
     set(max);
     if(over()){
       let lo=15,hi=max;
       while(hi-lo>1){const mid=Math.floor((lo+hi)/2);set(mid);if(over())hi=mid;else lo=mid}
       set(lo);
     }
     f.classList.toggle('dense',over());
   }
 }
 const observer=new ResizeObserver(fit);
 document.fonts?.addEventListener('loadingdone',fit);
 function clearStage(){observer.disconnect();for(const off of cleanups.splice(0))if(typeof off==='function')off()}
 function stage(){
   clearStage();
   const page=slide(), play=view==='play';
   const output=$('#stage');if(!output)return;
   const box=o=>{
     const active=!play&&o.id===selected;
     const hidden=play&&o.reveal>page.progress;
     const effect=play&&['fade','rise','zoom'].includes(o.animation)&&prevAnimation===o.reveal?o.animation:'';
     const style=`left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;color:${color(o.color)};${o.background?'background:'+color(o.background,'#ffffff')+';':''}`;
     const value=o.kind==='lab'?'<div class="lab-holder"></div>':o.kind==='image'?img(o.value):
       `<div class="fit ${o.kind}" data-size="${o.size}">${o.kind==='steps'||o.kind==='question'?lines(o,page):o.kind==='formula'?maths('$'+tr(o.value)+'$'):content(o.value)}</div>`;
     return `<div data-obj="${esc(o.id)}" class="block ${active?'chosen':''} ${hidden?'hide':''} ${effect}" style="${style}">${value}
       ${!play?`<button class="grip" title="${ui('拖曳移動','Drag to move')}">${o.reveal?'+'+o.reveal+' ':''}${typeName(o.kind)}</button><span class="corner"></span>`:''}</div>`;
   };
   output.innerHTML=`<section id="paper" style="background:${color(page.background,'#fff')}"><header><div class="folio">${num(slideNo)}</div><div class="fit page-title" data-size="42">${content(page.title)}</div></header>
     ${page.blocks.map(box).join('')}
     <div class="footline"><span>Learning Maths &nbsp; / &nbsp; ${tag()}</span><span>${play&&maximum(page)?page.progress+' / '+maximum(page)+' &nbsp; · &nbsp; ':''}${slideNo+1} / ${doc.slides.length}</span></div>
     <svg id="ink" viewBox="0 0 1280 720" class="${pointer?'drawing':''}">${page.ink.map(p=>`<polyline fill="none" stroke="${color(p.color)}" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" points="${validPoints(p)}"/>`).join('')}</svg>
     <i id="dot"></i></section>`;
   prevAnimation=-1;
   observer.observe(output);fit();
   for(const el of $$('.lab-holder')){
     const b=page.blocks.find(o=>o.id===el.parentNode.dataset.obj);
     try{
       cleanups.push(MathLab.render(el,b.model,{lang,onChange:touch,onReveal:()=>{if(view==='play'&&page.progress<maximum(page))advance(1)}}));
     }catch(e){el.textContent=ui('無法載入此互動。','This activity could not be loaded.');console.error(e)}
   }
   requestAnimationFrame(fit);
 }
 function film(){
   return `<nav id="film" aria-label="${ui('簡報次序','Slides')}"><div class="railtop"><strong>${ui('課堂流程','Sequence')}</strong>${btn('addPage',ui('新增一幕','Add slide'),'plus','solo')}</div>
     <div class="pages">${doc.slides.map((p,i)=>`<button type="button" data-do="jump:${i}" class="page ${slideNo===i?'active':''}" aria-current="${i===slideNo}" draggable="true">
     <span>${num(i)}</span><div>${content(p.title)}</div>${icon(p.blocks.some(b=>b.kind==='lab')?'lab':p.blocks.some(b=>b.kind==='question')?'bank':'board')}</button>`).join('')}</div>
     <div class="railbottom">${btn('pageUp',ui('向上移','Move up'),'up','solo')+btn('pageDown',ui('向下移','Move down'),'down','solo')+btn('copyPage',ui('複製一幕','Duplicate slide'),'copy','solo')+btn('delPage',ui('刪除一幕','Remove slide'),'trash','solo')}</div></nav>`;
 }
 function top(){
   return `<nav class="top">${btn(offline?'manage':'home',offline?ui('教材檔案','Document'):ui('返回教材庫','Library'),offline?'folder':'back','solo')}
     <button class="docName" data-do="rename"><strong>${esc(tr(doc.title))}</strong><small>${esc(doc.classroom)} <span id="status">${savedText()}</span></small></button>
     <span class="space"></span>${btn('undo',ui('復原','Undo'),'undo','solo secondary')+btn('redo',ui('重做','Redo'),'redo','solo secondary')}
     ${modeSwitch()}${btn(view==='sheet'?'edit':'sheet',view==='sheet'?ui('簡報','Slides'):ui('工作紙','Sheets'),view==='sheet'?'board':'paper','shrink')}
     ${btn('manage',ui('儲存及匯出','Save & export'),'save','shrink')}${btn('play',ui('授課','Present'),'play','primary shrink')}</nav>`;
 }
 function tools(){
   return `<div class="toolbar">${btn('pages',ui('頁面','Slides'),'menu','solo narrow')}
     ${btn('addText',ui('文字','Text'),'text')+btn('addFormula',ui('公式','Formula'))+btn('addSteps',ui('步驟','Steps'),'plus')+
       btn('addImage',ui('圖片','Image'),'image')+btn('lab',ui('互動','Lab'),'lab')+btn('bank',ui('題庫','Bank'),'bank')+btn('newQ',ui('自編題','Write'),'edit')}
      ${btn('props',ui('設定','Edit'),'settings','solo narrow')}</div>`;
 }
 let prevAnimation=-1;
 function editor(){
   app.innerHTML=top()+`<div class="workspace ${drawer}">${film()}<section class="work">${tools()}<div id="stage"></div>
   <div class="transport">${btn('prev',ui('上頁','Previous'),'left','solo')}<strong>${slideNo+1} / ${doc.slides.length}</strong>${btn('next',ui('下頁','Next'),'right','solo')}
    <span class="space"></span>${btn('addPage',ui('新增一幕','New slide'),'plus')+btn('preview',ui('預覽','Preview'),'play','soft')}</div></section><aside id="props"></aside></div>`;
   stage();props();$('.pages .active')?.scrollIntoView({block:'nearest'});
 }
 function reviewLinks(){
   const q=slide().blocks.find(b=>b.kind==='question');
   if(!q)return '';
   const current=getQ(q);
   const links=doc.slides.flatMap((p,i)=>p.blocks.filter(o=>o.kind==='question').map(o=>({q:getQ(o),s:p,i})))
     .filter(r=>r.i!==slideNo&&r.q.lessonId===current.lessonId);
   const make=r=>btn('jump:'+r.i,num(r.i)+' · '+tr(r.s.title),'right','row');
   if(current.id==='g7-linear-inequalities:exit:short-negative'&&
      /leq\s*4/.test(current.stem.zh||current.stem.en)){
     const prompt=(zh,en,arr)=>`<section><h3>${ui(zh,en)}</h3>${arr.map(n=>links.filter(r=>r.q.number===n).map(make).join('')).join('')}</section>`;
     return prompt('寫成 x ≤ −4？試代入 0，比較原式和答案。','Got x ≤ −4? Test 0 in both the original and proposed solution.',[4,13])+
       prompt('寫成 x > −4？試代入 −4，端點應該保留嗎？','Got x > −4? Test −4. Should the endpoint stay?',[10,14]);
   }
   return levels().map(([level,label])=>{
     const group=links.filter(r=>r.q.level===level);
     return group.length?`<section><h3>${esc(label)}</h3>${group.map(make).join('')}</section>`:'';
   }).join('');
 }
 function playUI(){
   const p=slide(),max=maximum(p);
   const options=reviewLinks();
   app.innerHTML=`<div id="stage"></div><nav class="playbar">${btn('edit',ui('退出授課','Exit'),'back','solo')}
     ${btn('list',ui('跳至另一幕','Go to slide'),'menu','solo')}
     ${options?btn('support',ui('追問與補練','Follow up'),'bank','solo'):''}
     ${lastLecture.length?btn('return',ui('回原題','Return'),'back','soft'):''}
     ${btn('prev',ui('上頁','Previous slide'),'left','solo')}<strong>${slideNo+1} / ${doc.slides.length}</strong>
     ${btn('rewind',ui('收起一步','Hide one step'),'undo','solo')}${btn('advance',p.progress<max?ui('揭示下一步','Reveal'):slideNo+1===doc.slides.length?ui('結束授課','Finish'):ui('下一幕','Next'),'right','primary')}
     ${btn('next',ui('下頁','Next slide'),'right','solo')}<i></i>
     ${btn('pen',ui('畫筆','Pen'),'pen','solo '+(pointer==='pen'?'on':''))}<input type="color" id="inkColor" value="${inkColor}" aria-label="${ui('筆色','Ink')}">
     ${btn('laser',ui('雷射筆','Pointer'),'laser','solo '+(pointer==='laser'?'on':''))+btn('erase',ui('復原一筆','Undo stroke'),'undo','solo')+btn('clear',ui('清除板書','Clear board'),'trash','solo')}
     ${modeSwitch()}${btn('full',ui('全螢幕','Fullscreen'),'expand','solo')}</nav>`;
   stage();
 }
 function paint(){
   language();clearStage();prevText='';
   if(view==='library'){library().catch(fail);return}
   app.className=view; if(view==='edit')editor();else if(view==='play')playUI();else sheets();
 }
 function go(i){
   slideNo=clamp(i,0,doc.slides.length-1);selected='';drawer='';pointer='';paint();
 }
 function advance(n){
   if(view!=='play')return go(slideNo+n);
   const p=slide(), v=p.progress+n;
   if(v>=0&&v<=maximum(p)){
     p.progress=v;prevAnimation=v;playUI();
   }else if(n>0&&slideNo+1===doc.slides.length)leavePlay();else go(slideNo+n);
 }
 function leavePlay(){
   if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
   view='edit';pointer='';lastLecture=[];paint();
 }
 function project(full=true,reset=false){
   if(reset)for(const s of doc.slides)s.progress=0;
   view='play';drawer='';pointer='';selected='';lastLecture=[];paint();
   if(full&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});
 }

 const field=(label,key,v,rows=2)=>`<label class="field">${esc(label)}<textarea rows="${rows}" data-field="${key}">${esc(v)}</textarea></label>`;
 const both=(label,key,v,n)=>`<div class="twins">${field(label+' · 繁中',key+'.zh',v?.zh,n)}${field(label+' · EN',key+'.en',v?.en,n)}${missing(v)?`<small class="warning">${ui('缺譯時保留原文','Missing translation • original retained')}</small>`:''}</div>`;
 const numeric=(label,k,v,min,max)=>`<label class="field">${esc(label)}<input type="number" data-field="${k}" min="${min}" max="${max}" value="${Math.round(v)}"></label>`;
 function props(){
   const o=block(), p=slide();
   const actions=o?btn('clone',ui('複製','Duplicate'),'copy','solo')+btn('delObj',ui('移除','Remove'),'trash','solo'):'';
   let h=`<div class="railtop">${o?btn('deselect',ui('頁面設定','Slide settings'),'back','solo'):''}<strong>${o?typeName(o.kind):ui('本幕設定','Slide settings')}</strong>${actions}${btn('fold',ui('收起','Close'),'close','solo narrow')}</div>`;
   if(!o){
     h+=both(ui('標題','Title'),'page.title',p.title)+both(ui('教師備註','Teacher notes'),'page.notes',p.notes,4)+
     `<label class="field">${ui('背景色','Background')}<input data-field="page.background" type="color" value="${color(p.background,'#ffffff')}"></label>
     <p class="muted">${ui('按一下物件調整內容或大小。文字可用 $x^2$ 格式插入公式。','Select an object to edit or resize it. Use $x^2$ for maths inside text.')}</p>`+
     p.blocks.map((b,i)=>btn('select:'+i,(i+1)+' · '+typeName(b.kind),'settings','row')).join('');
   }else{
     if(o.kind==='lab')h+='<div id="labconfig"></div>';
     if(o.kind==='question')h+=`<p>${content(getQ(o).stem)}</p>${btn('editQuestion',ui('編輯題目與答案','Edit problem & solution'),'edit','soft')}${btn('variantQ',ui('另編變式','Make a variant'),'copy')}${btn('swap',ui('更換題目','Replace question'),'bank')}${btn('toSheet',ui('加入工作紙','Send to sheet'),'paper')}`;
     if(o.kind==='formula')h+=field('LaTeX','object.value',o.value);
     if(['text','steps'].includes(o.kind))h+=both(ui('文字','Text'),'object.value',o.value,3);
     if(o.kind==='steps'){
       h+=o.steps.map((s,i)=>`<div class="step-edit">${both(ui('步驟 ','Step ')+(i+1),'object.steps.'+i,s)}<div class="actions">${btn('stepUp:'+i,ui('上移','Move up'),'up','solo')+btn('stepDown:'+i,ui('下移','Move down'),'down','solo')+btn('stepDel:'+i,ui('移除','Remove'),'trash','solo')}</div></div>`).join('')+btn('stepNew',ui('新增一步','New step'),'plus');
     }
     h+=`<h4>${ui('出現次序','Reveal order')}</h4><div class="fields">${numeric(ui('0 為開場','0 at start'),'object.reveal',o.reveal,0,99)}
       <label class="field">${ui('動畫','Animation')}<select data-field="object.animation">${options([['none',ui('無','None')],['fade',ui('淡入','Fade')],['rise',ui('上移','Rise')],['zoom',ui('放大','Zoom')]],o.animation)}</select></label></div>
       <h4>${ui('位置與樣式','Layout & style')}</h4><div class="fields">${numeric('X','object.x',o.x,0,1280-o.w)+numeric('Y','object.y',o.y,0,720-o.h)+numeric(ui('寬','Width'),'object.w',o.w,80,1280-o.x)+numeric(ui('高','Height'),'object.h',o.h,40,720-o.y)}
       ${!['lab','image'].includes(o.kind)?numeric(ui('字級上限','Max size'),'object.size',o.size,16,120)+`<label class="field">${ui('文字顏色','Text colour')}<input type="color" data-field="object.color" value="${color(o.color)}"></label>`:''}</div>
       <div class="actions">${btn('front',ui('最前','Front'),'up')+btn('rear',ui('最後','Back'),'down')+btn('halfL',ui('左半','Left'),'left')+btn('halfR',ui('右半','Right'),'right')}</div>`;
   }
   $('#props').innerHTML=h;
   if(o?.kind==='lab')MathLab.edit($('#labconfig'),o.model,{lang,onChange:()=>{stage();touch()}});
 }
 function setField(el){
   const key=el.dataset.field, path=key.split('.');
   if(prevText!==key){before();prevText=key}
   const root={page:slide(),object:block(),sheet:sheet()};
   const last=path.pop(), target=path.reduce((r,k)=>r[k],root);
   target[last]=el.type==='number'?clamp(el.value,el.min,el.max):el.value;
   if(view==='edit'){
     stage();
     if(key.startsWith('page.title'))$('.page.active div').innerHTML=content(slide().title);
   }else if(view==='sheet')refreshSheet();
   touch();
 }
 function add(o){
   change(()=>{
     if(slide().blocks.length&&o.kind!=='question'){
       const j=slide().blocks.length%6;
       const first=slide().blocks[0];
       if(slide().blocks.length===1&&first.x+first.w>600&&first.x<600){
         Object.assign(first,{x:60,w:545});Object.assign(o,{x:637,y:140,w:588,h:510});
       }else {
         const slots=[[637,140,588,510],[56,140,545,510],[56,418,545,230],[637,418,588,230],[56,140,545,230],[637,140,588,230]];
         const slot=slots.find(([x,y,w,h])=>slide().blocks.every(b=>b.x+b.w<=x||b.x>=x+w||b.y+b.h<=y||b.y>=y+h));
         if(slot){const [x,y,w,h]=slot;Object.assign(o,{x,y,w,h})}
         else{o.w=Math.min(695,o.w);o.h=Math.min(370,o.h);o.x=180+j*44;o.y=145+j*24;notify(ui('可拖曳新物件或用左右對齊排版。','Drag to position or align left and right.'))}
       }
     }
     slide().blocks.push(o);selected=o.id;drawer='props-open';
   });
 }
 function newPage(p=newSlide(pair('新一頁','New slide'))){
   change(()=>{doc.slides.splice(++slideNo,0,p);selected='';drawer=''});
 }
 function reorder(ar,i,j){if(j>=0&&j<ar.length&&i!==j)ar.splice(j,0,ar.splice(i,1)[0])}
 function movePage(i,j){if(j>=0&&j<doc.slides.length)change(()=>{reorder(doc.slides,i,j);slideNo=j;selected=''})}
 const levels=()=>[['foundation',ui('基礎','Foundation')],['standard',ui('標準','Standard')],['extension',ui('進階','Extension')]];
 const levelName=k=>levels().find(l=>l[0]===k)?.[1]||k;
 const area=(name,value,rows=2)=>`<textarea rows="${rows}" name="${name}">${esc(value)}</textarea>`;
 const pairInput=(k,v,label,n)=>`<fieldset><legend>${esc(label)}</legend><div class="pair"><label>繁中${area(k+'zh',v?.zh,n)}</label><label>EN${area(k+'en',v?.en,n)}</label></div></fieldset>`;
 const gather=(k)=>pair(...['zh','en'].map(l=>dialog.querySelector('[name="'+k+l+'"]').value.trim()));
 const joinSteps=v=>pair(...['zh','en'].map(l=>v?.map(o=>o[l]||'').join('\n---\n')||''));
 function splitSteps(v){
   const list=[v.zh,v.en].map(s=>s.split(/^\s*---\s*$/m).map(t=>t.trim()));
   return Array.from({length:Math.max(...list.map(a=>a.length))},(_,i)=>pair(list[0][i],list[1][i])).filter(o=>tr(o));
 }
 let qEdit;
 function writeQuestion(q=null,target='page',row=-1){
   qEdit={target,row,orig:q};
   const v=q||{stem:pair(),answer:pair(),level:'standard',steps:[],hints:[]};
   modal(q?ui('編輯題目','Edit question'):ui('自編題目','New question'),
    `<p class="muted">${ui('用 $x^2$ 插入公式。以獨立一行 --- 分隔各步。改動題意後請核對答案、提示和譯文。','Use $x^2$ for maths and a line with --- to separate steps. Check the answer, hints and translation after edits.')}</p>
    <select id="qLevel">${options(levels(),v.level)}</select>
    ${pairInput('stem',v.stem,ui('題幹','Question'),3)}
    ${img(v.image)}<div class="actions">${btn('qImage',ui('加入或替換題圖','Attach diagram'),'image')}${btn('qClear',ui('移除題圖','Remove diagram'))}<span id="qImageState"></span></div>
    ${pairInput('answer',v.answer,ui('答案','Answer'))}${pairInput('steps',joinSteps(v.steps),ui('逐步解答','Solution steps'),4)}${pairInput('hints',joinSteps(v.hints),ui('提示','Hints'))}
    ${img(v.answerImage)}<div class="actions">${btn('answerImage',ui('加入或替換解答圖','Attach solution diagram'),'image')}${btn('answerClear',ui('移除解答圖','Remove solution diagram'))}<span id="answerImageState"></span></div>
    ${pairInput('rubric',joinSteps(v.rubric),ui('評分參考','Marking notes'))}
    <div id="qWarning" class="warning" role="status"></div><footer>${btn('qPreview',ui('檢視','Check'))}${btn('qDone',ui('儲存題目','Save question'),'save','primary')}</footer>`,true);
 }
 function readQ(){
   const {orig,image,answerImage}=qEdit;
   const q={...(orig||{id:id(),role:'custom',lessonId:doc.source}),stem:gather('stem'),answer:gather('answer'),
      level:$('#qLevel').value,steps:splitSteps(gather('steps')),hints:splitSteps(gather('hints'))};
   if(image!==undefined){if(image)q.image=image;else delete q.image}
   if(answerImage!==undefined){if(answerImage)q.answerImage=answerImage;else delete q.answerImage}
   if(orig?.rubric||tr(gather('rubric')))q.rubric=splitSteps(gather('rubric'));
   return q;
 }
 function sendQuestion(q,target){
   if(target==='sheet'){
     if(!doc.questions[q.id])doc.questions[q.id]=cp(q);
     sheet().items.push(makeRow(doc.questions[q.id]));return;
   }
   doc.questions[q.id]=cp(q);
   if(target==='swap'){block().qid=q.id;slide().progress=0;return}
   if(slide().blocks.length){
     doc.slides.splice(++slideNo,0,newSlide(pair('課堂練習','Class practice')));
   }
   const o={...baseBlock('question',64,137,1152,528),qid:q.id};
   slide().blocks.push(o);selected=o.id;drawer='';
 }
 function commitQ(check){
   const q=readQ(),{orig,target,row}=qEdit;
   const warning=$('#qWarning');
   if(!tr(q.stem)){warning.textContent=ui('請填寫題目。','Enter a question.');return}
   const changed=orig&&!same(orig.stem,q.stem);
   const review=changed||!!(orig?.answerImage&&!same(orig.answer,q.answer))||[q.stem,q.answer,...q.steps,...q.hints,...(q.rubric||[])].some(missing)||!tr(q.answer);
   if(check||review&&qEdit.reviewed!==JSON.stringify({...q,id:''})){
     warning.innerHTML=(review?ui('請確認兩種語言、題圖、解答圖、提示、答案及評分參考一致。缺譯會顯示原文。確認後再按儲存。','Check both languages, question and answer diagrams, hints, answers and marking notes. Missing translations retain the original. Save again to confirm.'):'')+questionPreview(q,true);
     qEdit.reviewed=JSON.stringify({...q,id:''});warning.scrollIntoView({block:'nearest'});return;
   }
   close();change(()=>{
     if(row>=0)sheet().items[row].q=q;
     else if(target==='variant')sendQuestion(q,'page');
     else if(orig){doc.questions[q.id]=q;syncAll()}
     else sendQuestion(q,target);
   });
 }

 function linkedQs(){
   const set=new Set(doc.slides.flatMap(s=>s.blocks.map(b=>b.qid).filter(Boolean)));
   return Array.from(set,k=>doc.questions[k]);
 }
 function conflict(r){return r.base&&doc.questions[r.q.id]&&!same(r.base,doc.questions[r.q.id])&&!same(r.q,doc.questions[r.q.id])&&!same(r.q,r.base)}
 function syncAll(){
   for(const w of doc.sheets)for(const r of w.items){
     const updated=doc.questions[r.q.id];
     if(!r.base||!updated||conflict(r))continue;
     if(same(r.q,r.base)||same(r.q,updated)){r.q=cp(updated);r.base=cp(updated)}
   }
 }
 let keyMode=false;
 function questionPreview(q,key,l=lang){
   const arr=items=>items?.length?'<ol>'+items.map(s=>'<li>'+content(s,l)+'</li>').join('')+'</ol>':'';
   return `<div class="qview"><div class="qstem">${content(q.stem,l)}</div>${img(q.image,l)}
   ${key?`<div class="solutions">${arr(q.steps)}<strong>${content(q.answer,l)}</strong>${img(q.answerImage,l)}
   ${q.hints?.length?`<small>${ui('提示','Hints')}</small>${arr(q.hints)}`:''}
   ${q.rubric?.length?`<small>${ui('評分參考','Marking notes')}</small>${arr(q.rubric)}`:''}</div>`:''}</div>`;
 }
 const sheetNames=()=>doc.sheets.map((w,i)=>[i,tr(w.title)+' ('+w.items.length+')']);
 function refreshSheet(){
   const w=sheet(), target=$('#preview');
   if(!target)return;
   target.innerHTML=`<section class="printed" style="font-size:${clamp(w.scale,12,24)}px">
     <header><div class="sheet-kicker">Learning Maths &nbsp;/&nbsp; ${keyMode?ui('教師參考','Teacher key'):ui('學生工作紙','Worksheet')}</div>
     <h1>${content(w.title)}</h1><div class="lines">${lang==='bi'?'姓名 Name __________________  班別 Class __________  日期 Date __________':ui('姓名 __________________  班別 __________  日期 __________','Name __________________  Class __________  Date __________')}</div>
     <p>${content(w.heading)}</p></header>
     <div class="questions cols${w.columns===2?2:1}">${w.items.map((r,i)=>`<section class="sheet-item ${r.page?'break':''}">
       <b>${i+1}.</b><div>${questionPreview(r.q,keyMode)}${keyMode?'':`<div class="write" style="height:${clamp(r.lines,0,24)*8}mm"></div>`}</div></section>`).join('')}</div></section>`;
 }
 function sheets(){
   syncAll();const w=sheet(), count=w.items.filter(conflict).length;
   app.innerHTML=top()+`<div class="worksheet"><aside class="sheet-settings">
     <div class="actions"><select id="worksheet" aria-label="${ui('工作紙','Worksheet')}">${options(sheetNames(),sheetNo)}</select>${btn('newSheet',ui('新增空白工作紙','Blank sheet'),'plus','solo')+btn('copySheet',ui('複製工作紙','Duplicate'),'copy','solo')+btn('delSheet',ui('刪除工作紙','Delete'),'trash','solo')}</div>
     <div class="actions">${btn('syncSheet',ui('從簡報選題','From slides'),'board','soft')+btn('newQ',ui('自編題','Write'),'edit')+btn('bank',ui('題庫','Bank'),'bank')}</div>
     <details><summary>${ui('標題、欄數及字級','Title, columns & size')}</summary>${both(ui('標題','Title'),'sheet.title',w.title)+both(ui('說明','Instructions'),'sheet.heading',w.heading)}
     <div class="fields">${numeric(ui('欄數','Columns'),'sheet.columns',w.columns,1,2)+numeric(ui('字級','Size'),'sheet.scale',w.scale,12,24)}</div></details>
     ${count?`<p class="warning">${count} ${ui('題兩邊都曾修改，匯出前請比較。','conflicts. Compare before export.')}</p>`:''}
     <ol class="sheet-list">${w.items.map((r,i)=>`<li class="${conflict(r)?'issue':''}">
     <div class="item-label"><b>${i+1}.</b> <div>${content(r.q.stem)}</div></div>
     <div class="actions">${btn('rowEdit:'+i,ui('編輯','Edit'),'edit','solo')+btn('rowUp:'+i,ui('上移','Up'),'up','solo')+btn('rowDown:'+i,ui('下移','Down'),'down','solo')+btn('drop:'+i,ui('移除','Remove'),'trash','solo')}
       <label>${ui('行','Lines')} <input type="number" min="0" max="24" data-field="sheet.items.${i}.lines" value="${clamp(r.lines,0,24)}"></label>
       <label><input type="checkbox" data-break="${i}" ${r.page?'checked':''}>${ui('分頁','Break')}</label></div>
       ${r.base&&!same(r.q,doc.questions[r.q.id])?btn('compare:'+i,conflict(r)?ui('比較改動','Compare changes'):ui('對照原題','Compare'),'copy',conflict(r)?'danger':''):''}
     </li>`).join('')}</ol></aside><div class="review"><div class="sheetbar">
       ${btn('student',ui('學生版','Student'),'','tab '+(!keyMode?'active':''))+btn('answer',ui('教師版','Key'),'','tab '+(keyMode?'active':''))}
       <span class="space"></span>${btn('handout',ui('匯出 HTML','HTML'),'save')+btn('print',ui('列印 / PDF','Print / PDF'),'paper','primary')}</div>
       <div class="preview-scroll"><div id="preview"></div></div></div></div>`;
   refreshSheet();
 }
 function compare(i){
   const r=sheet().items[i], q=doc.questions[r.q.id];
   const body=(label,o,choice)=>`<section><h3>${label}</h3>${questionPreview(o,true,'bi')}${btn(choice+':'+i,ui('保留此版','Use this version'),'','soft')}</section>`;
   const diff=[['stem',ui('題幹','Question')],['answer',ui('答案','Answer')],['steps',ui('解法','Steps')],['hints',ui('提示','Hints')],['image',ui('題圖','Diagram')],['answerImage',ui('解答圖','Answer diagram')],['rubric',ui('評分參考','Marking notes')],['level',ui('難度','Level')]].filter(([k])=>!same(r.q[k],q[k]));
   modal(ui('比較第 '+(i+1)+' 題','Compare question '+(i+1)),`<p class="warning">${diff.map(v=>v[1]).join(' · ')} &nbsp; ${ui('請核對答案、步驟、提示和兩種語言。','Check answers, working, hints and translations.')}</p>
   <div class="pair">${body(ui('工作紙','Sheet'),r.q,'keep')+body(ui('簡報','Slides'),q,'follow')}</div>
   <details><summary>${ui('上次同步版本','Last synced version')}</summary>${questionPreview(r.base,true,'bi')}</details>`,true);
 }
 function fromSlides(){
   const qs=linkedQs();
   modal(ui('從簡報選題','Select from slides'),
     `<div class="actions">${[['all',ui('全部','All')],...levels(),['none',ui('清空選擇','None')]].map(([k,t])=>btn('level:'+k,t)).join('')}</div>
      ${qs.map((q,i)=>`<label class="pick"><input type="checkbox" name="paperQ" value="${i}" checked><small>${esc(levelName(q.level))}</small><span>${content(q.stem)}</span></label>`).join('')||ui('在簡報加入題目，或直接從題庫選題。','Add a problem to the slides or choose from the bank.')}
      <footer>${btn('append',ui('加入本張','Append'))+btn('variant',ui('建立新工作紙','Create sheet'),'plus','primary')}</footer>`);
 }
 function selectedRows(fresh){
   const qs=linkedQs(), chosen=$$('input[name=paperQ]:checked').map(e=>qs[e.value]);
   if(!chosen.length)return;
   close();change(()=>{
     if(fresh){
       const n=doc.sheets.length+1, k=chosen.every(q=>q.level===chosen[0].level)?chosen[0].level:'';
       const level={foundation:pair('基礎','Foundation'),standard:pair('標準','Standard'),extension:pair('進階','Extension')}[k];
       doc.sheets.push(newSheet(level||pair('工作紙 '+n,'Worksheet '+n),chosen));sheetNo=doc.sheets.length-1;
     }else{
       const existing=new Set(sheet().items.map(r=>r.q.id));
       sheet().items.push(...chosen.filter(q=>!existing.has(q.id)).map(q=>makeRow(q)));
     }
   });
 }
 async function outputSheet(file){
   if(!sheet().items.length)return notify(ui('請先加入題目。','Add a question first.'));
   const i=sheet().items.findIndex(conflict);if(i>=0)return compare(i);
   if(file)await L.printFile($('#preview').innerHTML,lang,tr(sheet().title)+' - '+(keyMode?ui('教師','Key'):ui('學生','Student')));
   else {await document.fonts.ready;window.print()}
 }
 const scopes=()=>[['lesson',ui('本課','This lesson')],['chapter',ui('同章','This chapter')],['all',ui('整個學段','Whole stage')]];
 function inScope(mode){
   const d=catalog.find(c=>c.id===doc.source);
   return catalog.filter(c=>mode==='all'||(d&&(mode==='chapter'?c.chapter===d.chapter:c.id===d.id)));
 }
 const scopeOptions=()=>options(scopes().map(([k,t])=>[k,t+' · '+inScope(k).reduce((a,c)=>a+c.count,0)]),doc.source?'chapter':'all');
 async function scopeData(mode){
   if(offline)return bank;
   const queue=inScope(mode), output=new Map();
   await Promise.all(Array.from({length:Math.min(6,queue.length)},async()=>{
     while(queue.length){const entry=queue.shift(), data=await lesson(entry);output.set(entry.id,data.questions)}
   }));
   return inScope(mode).flatMap(c=>output.get(c.id));
 }
 let queryVersion=0;
 async function bankModal(target){
   qTarget=target;
   modal(ui('挑選題目','Question bank'),`<div class="filter">${searchBar('qFilter','',ui('搜尋題目或編號','Question or ID'))}
   ${offline?'':`<select id="qScope" aria-label="Scope">${scopeOptions()}</select>`}<select id="qLevel" aria-label="Level">${options([['',ui('全部程度','All levels')],...levels()],'')}</select></div>
   <div id="bankList"></div>`,true);
   await browseBank();
 }
 async function browseBank(){
   const v=++queryVersion;
   $('#bankList').textContent=ui('載入中…','Loading…');
   const qs=await scopeData($('#qScope')?.value);
   if(v!==queryVersion||!$('#bankList'))return;
   filteredBank=Array.from(new Map([...qs,...Object.values(doc.questions)].map(q=>[q.id,q])).values());showBank();
 }
 let shown=[];
 function showBank(limit=25){
   const term=$('#qFilter').value.toLowerCase().trim(),level=$('#qLevel').value;
   shown=filteredBank.filter(q=>(!level||q.level===level)&&[q.id,words(q.stem),q.lessonId,q.chapter].join(' ').toLowerCase().includes(term));
   $('#bankList').innerHTML=`<small>${shown.length} ${ui('題','questions')}</small>`+shown.slice(0,limit).map((q,i)=>`<article class="bank-item"><div><small>${esc(q.lessonId)} · ${esc(levelName(q.level))} ${q.number?' · '+esc(q.number):''}</small>
     ${questionPreview(q,false)}</div>${btn('pick:'+i,ui('選用','Use'),'plus','soft')}</article>`).join('')+
     (limit<shown.length?btn('more:'+(limit+25),ui('更多','More'),'down'):'');
 }

 function manage(){
   modal(ui('儲存及匯出','Save & export'),`<h3>${ui('可編輯 HTML · 教師用','Editable HTML · Teacher copy')}</h3>
    <p>${ui('包含編輯器、互動、工作紙及未揭示的答案。給學生的版本請在「工作紙」另行匯出。','Contains the editor, activities, worksheets and hidden answers. Use Sheets for the student copy.')}</p>
    ${offline?`<p>${ui('本檔可用題庫','Included questions')} · ${bank.length}</p>`:`<label class="field">${ui('額外帶走的題庫','Include question bank')}<select id="scope">${scopeOptions()}</select></label>`}
    <p class="muted">${ui('已選跨章題和自編題一併保存。改稿後另存新檔，原檔保持不變。','All chosen questions stay with your lesson. Save a new file to keep the original intact.')}</p>
    ${btn('html',ui('另存單一 HTML','Save standalone HTML'),'save','primary')}
    <hr><h3>${ui('個人教材','Personal materials')}</h3><div class="actions">
    ${btn('rename',ui('名稱與班別','Name & class'),'edit')+btn('json',ui('匯出教材 JSON','Export JSON'),'save')+btn('import',ui('匯入','Import'),'folder')}
    ${offline?'':btn('duplicateActive',ui('另存副本','Duplicate'),'copy')}</div>`);
 }
 function rename(){
   modal(ui('名稱與班別','Name & class'),pairInput('name',doc.title,ui('課堂名稱','Title'))+
     `<label class="field">${ui('班別或標籤','Class or tag')}<input id="classroom" value="${esc(doc.classroom)}"></label><footer>${btn('nameDone',ui('儲存','Save'),'save','primary')}</footer>`);
 }
 async function exportHtml(){
   const b=$('[data-do=html]'), scope=offline?embedded.scope:$('#scope').value;
   b.disabled=true;b.textContent=ui('準備檔案中…','Packaging…');
   try{
     await save();const qs=await scopeData(scope);const token=revision;await L.portable(doc,qs,lang,scope);
     saved(token,true);close();notify(ui('已匯出 HTML，請保留下載檔。','HTML exported. Keep the downloaded file.'));
   }catch(e){b.disabled=false;b.textContent=ui('再試','Try again');throw e}
 }
 function chooseFile(accept,fn){
   const input=document.createElement('input');input.type='file';input.accept=accept;
   input.onchange=()=>{if(input.files.length)Promise.resolve(fn(input.files[0])).catch(fail)};
   input.click();
 }
 function picture(toQuestion){
   chooseFile('image/jpeg,image/png,image/webp,image/gif',async file=>{
     const value=await L.asData(file);
     if(!src(value))throw Error(ui('請選擇 PNG、JPEG、WebP 或 GIF。','Use PNG, JPEG, WebP or GIF.'));
     if(toQuestion){qEdit[toQuestion]=value;$(toQuestion==='image'?'#qImageState':'#answerImageState').textContent=file.name}
     else add({...baseBlock('image',88,155,680,480),value});
   });
 }
 async function importPreview(file){
   const docs=await L.readFile(file);
   if(!(await save()))return;
   const stored=offline?[doc]:await L.run('getAll');
   pending=docs.map(d=>({incoming:d,old:stored.find(x=>x.id===d.id)}));
   if(offline&&pending.length!==1)throw Error(ui('完整備份請在網站的教材庫匯入。','Use the online library for a full backup.'));
   modal(ui('預覽匯入內容','Preview import'),`<p>${ui('只讀取教材資料，不執行檔案內的程式。選擇合併時沿用匯入的簡報與本機工作紙，再比較同題差異。','Only lesson data is read. Merge uses the incoming presentation and local sheets, then compares shared problems.')}</p>`+
     pending.map(({incoming:d,old},i)=>{
       const opts=old?[['copy',ui('另存副本','Keep both')],['merge',ui('匯入簡報＋本機工作紙','Incoming slides + local sheets')],['replace',ui('取代本機版本','Replace local')]]:[['add',ui('新增','Add')]];
       const diff=old?d.slides.filter(s=>!same(s,old.slides.find(x=>x.id===s.id))):[];
       const questions=old?Object.values(d.questions).filter(q=>!same(q,old.questions[q.id])):[];
       return `<article class="import-row"><strong>${esc(tr(d.title))} · ${esc(d.classroom)}</strong><p>${when(d.updated)} · ${d.slides.length} ${ui('幕','slides')} · ${d.sheets.length} ${ui('份工作紙','sheets')}</p>
        ${old?`<details><summary>${ui('本機','Local')} ${when(old.updated)} · ${diff.length} ${ui('幕改動','changed slides')} · ${questions.length} ${ui('題改動','changed questions')}</summary>
          ${diff.map(s=>esc(tr(s.title))).join(' · ')}${questions.map(q=>`<div class="pair"><section>${old.questions[q.id]?questionPreview(old.questions[q.id],true):'—'}</section><section>${questionPreview(q,true)}</section></div>`).join('')}</details>`:''}
        <select aria-label="${esc(tr(d.title))}" id="decision${i}">${options([...opts,['skip',ui('略過','Skip')]],opts[0][0])}</select></article>`;
     }).join('')+`<footer>${btn('importDone',ui('確認匯入','Confirm import'),'save','primary')}</footer>`,true);
 }
 async function importDone(){
   const incoming=[];
   for(const [i,item] of pending.entries()){
     const choice=$('#decision'+i).value;
     if(choice==='skip')continue;
     const d=cp(item.incoming);
     if(choice==='copy'){d.id=id();d.classroom+=' · '+ui('副本','Copy')}
     if(choice==='merge'){
       d.sheets=cp(item.old.sheets);
       for(const [k,q] of Object.entries(item.old.questions))if(!d.questions[k])d.questions[k]=cp(q);
     }
     d.updated=Date.now();incoming.push(d);
   }
   if(!offline)for(const d of incoming)await L.run('put',d);
   close();pending=[];
   if(incoming.length===1){await start(incoming[0]);syncAll();touch();if(doc.sheets.some(w=>w.items.some(conflict))){
     view='sheet';sheetNo=doc.sheets.findIndex(w=>w.items.some(conflict));paint();
   }}
   else if(!offline){libraryTab='my';filter=group='';await library()}
 }
 function libraryCopy(d){
   const copy=cp(d);copy.id=id();copy.classroom+=' · '+ui('副本','Copy');return start(copy);
 }
 function removeAsk(title,action){
   modal(title,`<footer>${btn('close',ui('取消','Cancel'))+btn(action,ui('確定移除','Remove'),'trash','danger')}</footer>`);
 }
 function setPointer(mode){
   pointer=pointer===mode?'':mode;
   $('#ink').classList.toggle('drawing',!!pointer);$('#dot').style.display='none';
   for(const name of ['pen','laser'])$('[data-do='+name+']').classList.toggle('on',pointer===name);
 }
 let dragging=null,dragIndex=-1;
 const point=e=>{const rect=$('#paper').getBoundingClientRect();return [clamp(Math.round((e.clientX-rect.x)/boardScale),0,1280),clamp(Math.round((e.clientY-rect.y)/boardScale),0,720)]};
 document.addEventListener('pointerdown',e=>{
   if(dialog.open||!e.target.closest('#paper'))return;
   if(view==='play'&&pointer){
     if(pointer==='pen'){
       const p=point(e);slide().ink.push({color:inkColor,points:[p,[p[0]+.1,p[1]]]});
       $('#ink').insertAdjacentHTML('beforeend',`<polyline fill="none" stroke="${inkColor}" stroke-linejoin="round" stroke-linecap="round" stroke-width="4"/>`);
       $('#ink').setPointerCapture(e.pointerId);dragging={pen:true};
     }
     return;
   }
   if(view!=='edit'||e.target.closest('.lab-holder'))return;
   const el=e.target.closest('[data-obj]');
   if(!el){selected='';drawer='';paint();return}
   e.preventDefault();
   selected=el.dataset.obj;const o=block();
   $$('.chosen').forEach(b=>b.classList.remove('chosen'));el.classList.add('chosen');
   dragging={el,start:point(e),orig:cp(o),sizing:!!e.target.closest('.corner'),moved:false};
   el.setPointerCapture(e.pointerId);props();
 });
 document.addEventListener('pointermove',e=>{
   if(!$('#paper'))return;
   if(view==='play'&&pointer==='laser'){
     const dot=$('#dot'),[x,y]=point(e);Object.assign(dot.style,{left:x+'px',top:y+'px',display:e.target.closest('#ink')?'block':'none'});
   }
   if(!dragging)return;
   const [x,y]=point(e);
   if(dragging.pen){
     const line=slide().ink.at(-1);line.points.push([x,y]);
     $('#ink').lastElementChild.setAttribute('points',validPoints(line));return;
   }
   const {start,orig,el,sizing}=dragging,dx=x-start[0],dy=y-start[1],o=block();
   if(!dragging.moved){
     if(Math.abs(dx)+Math.abs(dy)<4)return;
     before();dragging.moved=true;
   }
   if(sizing){o.w=clamp(orig.w+dx,80,1280-o.x);o.h=clamp(orig.h+dy,40,720-o.y)}
   else {o.x=clamp(orig.x+dx,0,1280-o.w);o.y=clamp(orig.y+dy,0,720-o.h)}
   Object.assign(el.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px'});fit();
 });
 function endPointer(){
   const d=dragging;dragging=null;
   if(d?.moved||d?.pen)touch();
   if(d?.moved)props();
 }
 document.addEventListener('pointerup',endPointer);
 document.addEventListener('pointercancel',endPointer);
 document.addEventListener('dragstart',e=>{if(e.target.closest('.page')){dragIndex=Number(e.target.closest('.page').dataset.do.split(':')[1]);e.dataTransfer.setData('text/plain',String(dragIndex))}});
 document.addEventListener('dragover',e=>{if(dragIndex>=0&&e.target.closest('.page'))e.preventDefault()});
 document.addEventListener('drop',e=>{if(dragIndex>=0&&e.target.closest('.page')){e.preventDefault();movePage(dragIndex,Number(e.target.closest('.page').dataset.do.split(':')[1]));dragIndex=-1}});
 document.addEventListener('dragend',()=>{dragIndex=-1});

 async function act(code){
   const [a,arg]=code.split(':'),i=Number(arg),o=doc?block():null,p=doc?slide():null,w=doc?sheet():null;
   switch(a){
     case 'close':close();break;
     case 'home':if(!(await save()))return;clearStage();libraryTab='my';filter=group='';return library();
     case 'catalog':case 'my':libraryTab=a;filter=group='';return library();
     case 'open':case 'teach':{
       const d=libraryTab==='my'?drafts[i]:createDoc(await lesson(catalog[i]));
       if(a==='teach')for(const s of d.slides)s.progress=0;
       return start(d,a==='teach'?'play':'edit');
     }
     case 'blank':case 'blankSheet':return start(createDoc(),a==='blankSheet'?'sheet':'edit');
     case 'duplicate':return libraryCopy(drafts[i]);
     case 'duplicateActive':close();return libraryCopy(doc);
     case 'remove':return removeAsk(ui('移除這份本機教材？','Remove this material?')+' '+tr(drafts[i].title),'removeDone:'+i);
     case 'removeDone':await L.run('delete',drafts[i].id);close();return library();
     case 'backup':if(!drafts.length)return notify(ui('暫時沒有個人教材。','No saved work yet.'));return L.backup(drafts,site+'-library');
     case 'import':return chooseFile('.html,.json',importPreview);
     case 'importDone':return importDone();
     case 'manage':return manage();
     case 'rename':return rename();
     case 'nameDone':{const t=gather('name');if(!tr(t))return;const tag=$('#classroom').value;close();return change(()=>{doc.title=t;doc.classroom=tag})}
     case 'html':return exportHtml();
     case 'json':L.backup([doc],tr(doc.title));saved(revision,true);return close();
     case 'undo':return historyStep(undo,redo);
     case 'redo':return historyStep(redo,undo);
     case 'edit':return leavePlay();
     case 'play':return project(true,true);
     case 'preview':return project(false,true);
     case 'full':return document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
     case 'prev':return go(slideNo-1);
     case 'next':return go(slideNo+1);
     case 'advance':return advance(1);
     case 'rewind':p.progress=Math.max(0,p.progress-1);return playUI();
     case 'support':return modal(ui('追問與補練','Follow up'),reviewLinks());
     case 'list':return modal(ui('臨時補講','Jump to a slide'),doc.slides.map((s,j)=>btn('jump:'+j,num(j)+'   '+tr(s.title),'','row '+(slideNo===j?'soft':''))).join(''));
     case 'jump':if(dialog.open)close();if(view==='play'&&i!==slideNo)lastLecture.push(slideNo);return go(i);
     case 'return':return go(lastLecture.pop());
     case 'pen':case 'laser':return setPointer(a);
     case 'erase':p.ink.pop();$('#ink').lastElementChild?.remove();touch();break;
     case 'clear':p.ink=[];$('#ink').replaceChildren();touch();break;
     case 'pages':case 'props':case 'fold':drawer=a==='fold'||drawer===a+'-open'?'':a+'-open';$('.workspace').className='workspace '+drawer;break;
     case 'addPage':return newPage();
     case 'copyPage':{const page=cp(p);page.id=id();page.blocks.forEach(b=>b.id=id());return newPage(page)}
     case 'delPage':return removeAsk(ui('移除這一幕？','Remove this slide?'),'delPageDone');
     case 'delPageDone':close();return change(()=>{doc.slides.splice(slideNo,1);if(!doc.slides.length)doc.slides.push(newSlide(pair('新一頁','New slide')));slideNo=Math.min(slideNo,doc.slides.length-1);selected=''});
     case 'pageUp':case 'pageDown':return movePage(slideNo,slideNo+(a==='pageUp'?-1:1));
     case 'addText':return add({...baseBlock('text',72,152,810,190),value:pair('輸入文字','Your text')});
     case 'addFormula':return add({...baseBlock('formula',72,158,680,195),size:60,value:'y = (x-h)^2-1'});
     case 'addSteps':return add({...baseBlock('steps'),value:pair('一起思考','Think together'),steps:[pair('第一步','First step')]});
     case 'addImage':return picture(false);
     case 'lab':return modal(ui('數學互動','Maths lab'),`<div class="pair">${MathLab.types().map((m,j)=>btn('build:'+j,tr(m),'lab','row')).join('')}</div>`);
     case 'build':close();return add({...baseBlock('lab',60,128,1160,535),model:MathLab.create(MathLab.types()[i].type)});
     case 'select':selected=p.blocks[i].id;stage();return props();
     case 'deselect':selected='';stage();return props();
     case 'delObj':return change(()=>{p.blocks=p.blocks.filter(b=>b!==o);selected=''});
     case 'clone':return add({...cp(o),id:id()});
     case 'front':case 'rear':return change(()=>reorder(p.blocks,p.blocks.indexOf(o),a==='front'?p.blocks.length-1:0));
     case 'halfL':case 'halfR':return change(()=>Object.assign(o,{x:a==='halfL'?56:652,y:140,w:570,h:510}));
     case 'stepUp':case 'stepDown':return change(()=>reorder(o.steps,i,i+(a==='stepUp'?-1:1)));
     case 'stepDel':return change(()=>o.steps.splice(i,1));
     case 'stepNew':return change(()=>o.steps.push(pair()));
     case 'newQ':return writeQuestion(null,view==='sheet'?'sheet':'page');
     case 'qImage':return picture('image');
     case 'answerImage':return picture('answerImage');
     case 'answerClear':qEdit.answerImage='';$('#answerImageState').textContent=ui('將移除解答圖','Solution diagram will be removed');break;
     case 'qClear':qEdit.image='';$('#qImageState').textContent=ui('將移除題圖','Diagram will be removed');break;
     case 'qDone':case 'qPreview':return commitQ(a==='qPreview');
     case 'editQuestion':return writeQuestion(getQ(o));
     case 'variantQ':{const v=cp(getQ(o));v.from=v.id;v.id=id();v.role='custom';delete v.number;return writeQuestion(v,'variant')}
     case 'bank':return bankModal(view==='sheet'?'sheet':'page');
     case 'swap':return bankModal('swap');
     case 'more':return showBank(i);
     case 'pick':close();return change(()=>sendQuestion(shown[i],qTarget));
     case 'sheet':view='sheet';keyMode=false;paint();break;
     case 'toSheet':return change(()=>{if(!w.items.some(r=>r.q.id===o.qid))w.items.push(makeRow(getQ(o)));view='sheet';keyMode=false});
     case 'newSheet':case 'copySheet':return change(()=>{
       const n=doc.sheets.length+1,title=pair('工作紙 '+n,'Worksheet '+n);
       doc.sheets.push(a==='newSheet'?newSheet(title):{...cp(w),title,id:id()});sheetNo=n-1;
     });
     case 'delSheet':return removeAsk(ui('移除這張工作紙？','Remove this worksheet?'),'delSheetDone');
     case 'delSheetDone':close();return change(()=>{doc.sheets.splice(sheetNo,1);sheetNo=0;if(!doc.sheets.length)doc.sheets.push(newSheet(cp(doc.title)))});
     case 'syncSheet':return fromSlides();
     case 'level':{const qs=linkedQs();for(const el of $$('input[name=paperQ]'))el.checked=arg==='all'||qs[el.value].level===arg;break}
     case 'append':case 'variant':return selectedRows(a==='variant');
     case 'rowUp':case 'rowDown':return change(()=>reorder(w.items,i,i+(a==='rowUp'?-1:1)));
     case 'drop':return change(()=>w.items.splice(i,1));
     case 'rowEdit':return writeQuestion(w.items[i].q,'sheet',i);
     case 'compare':return compare(i);
     case 'keep':case 'follow':close();return change(()=>{const r=w.items[i];r.base=cp(doc.questions[r.q.id]);if(a==='follow')r.q=cp(r.base)});
     case 'answer':case 'student':keyMode=a==='answer';sheets();break;
     case 'handout':case 'print':return outputSheet(a==='handout');
   }
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('button[data-do]');if(b)act(b.dataset.do).catch(fail);
 });
 document.addEventListener('input',e=>{
   const el=e.target;
   if(el.dataset.field){if(el.type!=='number'||el.value)setField(el);return}
   switch(el.id){
     case 'filter':filter=el.value;list();break;
     case 'qFilter':showBank();break;
     case 'inkColor':inkColor=color(el.value);if(pointer!=='pen')setPointer('pen');break;
   }
 });
 document.addEventListener('change',e=>{
   const el=e.target;
   if(el.matches('[data-lang]')){lang=el.value;paint();return}
   if(el.matches('[data-break]'))return change(()=>{sheet().items[Number(el.dataset.break)].page=el.checked});
   if(el.dataset.field&&el.type==='number'){el.value=clamp(el.value,el.min,el.max);setField(el)}
   if(el.id==='group'){group=el.value;list()}
   if(el.id==='qScope')browseBank().catch(fail);
   if(el.id==='qLevel'&&$('#bankList'))showBank();
   if(el.id==='worksheet'){sheetNo=Number(el.value);sheets()}
 });
 document.addEventListener('keydown',e=>{
   if(dialog.open||e.target.closest('input,textarea,select,.lab-holder,#labconfig,[contenteditable]'))return;
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&doc){e.preventDefault();manage();return}
   if(view==='play'){
     if(e.key==='Escape')return leavePlay();
     if(e.key===' '&&e.target.closest('button'))return;
     if(['ArrowRight','PageDown',' ','ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();return advance(['ArrowLeft','PageUp'].includes(e.key)?-1:1)}
     if(e.key.toLowerCase()==='b'&&lastLecture.length)go(lastLecture.pop());
   }else if(doc){
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();act(e.shiftKey?'redo':'undo').catch(fail)}
     if(view==='edit'&&block()){
       if(e.key==='Delete')act('delObj').catch(fail);
       if(e.key.startsWith('Arrow')){
         e.preventDefault();const o=block(),d=e.shiftKey?10:1;
         change(()=>{o.x=clamp(o.x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),0,1280-o.w);o.y=clamp(o.y+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0),0,720-o.h)});
       }
     }
   }
 });
 async function boot(){
   if(offline)return start(embedded.doc);
   catalog=await L.json('catalog.json');
   const entry=catalog.find(c=>c.id===params.get('lesson'));
   if(entry)return start(createDoc(await lesson(entry)),params.has('play')?'play':'edit');
   return library();
 }
 boot().catch(e=>{fail(e);app.textContent=ui('教材未能載入，請重新開啟。','Could not load this lesson. Please retry.')});
})();
