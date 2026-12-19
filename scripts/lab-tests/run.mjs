/* node scripts/lab-tests/run.mjs [--shots] : inline, isolated, offline Chromium. */
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {join} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import assert from 'node:assert/strict';

let driver;
try {driver=createRequire(import.meta.url)('playwright');}
catch {
  const req=createRequire(join(homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','package.json'));
  driver=req('playwright');
}
const root=fileURLToPath(new URL('../../public/teacher/',import.meta.url));
const css=readFileSync(join(root,'math-lab.css'),'utf8'),js=readFileSync(join(root,'math-lab.js'),'utf8');
const math=readFileSync(join(root,'../math-shared/formulas/authored-math.js'),'utf8');
const studioCSS=readFileSync(join(root,'studio.css'),'utf8');
const mathsCSS=readFileSync(join(root,'../math-shared/formulas/authored-math.css'),'utf8')
  .replace(/,url\(fonts\/[^)]+\) format\("[^"]+"\)/g,'')
  .replace(/url\((fonts\/[\w.-]+\.woff2)\)/g,(_,font)=>'url(data:font/woff2;base64,'+readFileSync(join(root,'../math-shared/formulas/',font)).toString('base64')+')');
const lessonModels=[];
for(const site of ['junior-math','senior-math']){
  const dir=join(root,'../../../',site,'public/teacher/lessons');
  if(!existsSync(dir))continue;
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.json'))){
    const lesson=JSON.parse(readFileSync(join(dir,file),'utf8'));
    for(const slide of lesson.slides) if(slide.interactive)lessonModels.push({id:lesson.id,model:slide.interactive});
  }
}
const temp=mkdtempSync(join(tmpdir(),'lm-lab-')),file=join(temp,'offline.html');
writeFileSync(file,'<!DOCTYPE html><html><meta charset="utf-8"><title>MathLab offline checks</title>'+
  '<style>body{margin:0;display:flex;gap:8px;flex-wrap:wrap}#stage{width:500px;height:410px}#sidebar{width:280px}'+mathsCSS+studioCSS+css+'body #stage{flex:none;margin:0}</style>'+
  '<div id="stage"></div><div id="sidebar"></div><script>'+math+'</script><script>'+js+'</script><script>'+
  'window.setup=(type,lang="zh",opt={})=>{window.teardown?.();window.changes=0;window.reveals=0;window.model=MathLab.create(type,opt);'+
  'const update=()=>{window.teardown?.();window.teardown=MathLab.render(stage,model,{lang,onChange:()=>changes++,onReveal:()=>reveals++})};'+
  'update();MathLab.edit(sidebar,model,{lang,onChange:update})};</script></html>');
const shots=process.argv.includes('--shots');
const output=fileURLToPath(new URL('./shots/',import.meta.url));
if(shots)mkdirSync(output,{recursive:true});
const executablePath=process.env.BROWSER_PATH||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':undefined);
const browser=await driver.chromium.launch({headless:true,executablePath});
const errors=[],net=[];
try {
  const context=await browser.newContext({offline:true,viewport:{width:860,height:790},hasTouch:true});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(r.url().startsWith('http'))net.push(r.url());});
  page.setDefaultTimeout(3500);
  await page.goto(pathToFileURL(file).href);
  const stage=page.locator('#stage'),sidebar=page.locator('#sidebar');
  const set=(type,lang='zh',opt={})=>page.evaluate(([t,l,o])=>window.setup(t,l,o),[type,lang,opt]);
  const shot=async(name,full=false)=>{if(shots)await (full?page:stage).screenshot({path:join(output,name+'.png')});};
  const press=async(name)=>stage.getByRole('button',{name,exact:true}).click();
  const read=()=>stage.innerText();
  const current=()=>page.evaluate(()=>window.model);
  const drag=async (id,x,y)=>{
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const box=await stage.locator('[data-ml-id="'+id+'"]').boundingBox();
    const px=box.x+box.width/2,py=box.y+box.height/2;
    await page.mouse.move(px,py);await page.mouse.down();
    await page.mouse.move(px+x,py+y,{steps:7});await page.mouse.up();
  };
  const types=await page.evaluate(()=>MathLab.types().map(q=>q.type));
  const warnings=[];
  for(const [w,h,lang] of [[500,410,'zh'],[500,410,'bi'],[310,370,'en'],[310,370,'bi']]){
    await page.evaluate(([w,h])=>{stage.style.width=w+'px';stage.style.height=h+'px';},[w,h]);
    for(const type of types){
      await set(type,lang);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const state=await page.evaluate(()=>{
        const board=document.querySelector('.ml-board'),editor=document.querySelector('.ml-config');
        return {dx:board.scrollWidth-board.clientWidth,ex:editor.scrollWidth-editor.clientWidth,dy:board.scrollHeight-board.clientHeight,
          problem:board.querySelector('.ml-warning')?.textContent,paths:board.querySelectorAll('path').length};
      });
      assert.equal((await stage.boundingBox()).width,w);
      if(state.dx>1||state.ex>1||state.dy>1||state.problem)warnings.push({w,h,lang,type,...state});
      if(['graph','linear','roots','trig'].includes(type))assert.equal(state.paths,1,type);
      if(shots&&(w===500&&lang==='zh'||w===310&&lang==='bi'))await shot(type+'-'+lang);
    }
  }
  console.log('Initial layout checks',types.length*4,'exceptions',warnings);
  await page.evaluate(()=>{stage.style.width='500px';stage.style.height='410px';});
  await set('graph','bi');await shot('editor',true);
  const h=stage.getByRole('slider',{name:'h'});
  await h.press('Home');
  for(let i=0;i<16;i++)await h.press('ArrowRight');
  assert.equal((await current()).params[0].value,0);
  assert.equal(await sidebar.getByRole('spinbutton',{name:'數值 · Value'}).inputValue(),'0');
  assert.match(await read(),/Axis of symmetry/);assert.match(await read(),/V \(0, −1\)/);
  await shot('graph-axis');
  await set('graph','en',{rules:[{when:'-1<=h<=1',action:'reveal'}]});
  await h.press('Home');
  for(let i=0;i<15;i++)await h.press('ArrowRight');
  assert.equal(await page.evaluate(()=>reveals),1);
  await sidebar.locator('input[aria-label="f(x) ="]').fill('2x^2+sqrt(4)+cos(pi)-h');
  await sidebar.locator('input[aria-label="f(x) ="]').blur();
  assert.equal((await current()).expr,'2x^2+sqrt(4)+cos(pi)-h');
  assert.equal(await stage.locator('path').count(),1);
  await sidebar.locator('input[aria-label="f(x) ="]').fill('a*cos(x)+b');
  await sidebar.locator('input[aria-label="f(x) ="]').blur();
  await sidebar.getByRole('button',{name:/Create sliders/}).click();
  assert.deepEqual((await current()).params.map(p=>p.name),['h','a','b']);
  const minVal=sidebar.getByRole('spinbutton',{name:'Min'}).last();
  await minVal.fill('-12');await minVal.blur();
  assert.equal((await current()).params.at(-1).min,-12);
  await sidebar.locator('summary').filter({hasText:/^b = 1$/}).locator('..').getByRole('button',{name:'Remove',exact:true}).click();
  assert.deepEqual((await current()).params.map(p=>p.name),['h','a']);
  await set('graph','en',{expr:'x^2 - 2x + 1',params:[],probe:true,x:3});
  assert.match(await read(),/f\(x\) = 4/);await drag('probe',-50,10);
  assert.notEqual((await current()).x,3);
  await set('graph','en',{expr:'-x^2+2^-1',params:[],probe:true,x:3});
  assert.match(await read(),/−8\.5/);
  await set('graph','en',{expr:'(x^2-9)/(x-3)',params:[],probe:true,x:3,marks:[{x:'3',y:'6',open:true,color:2}]});
  assert.match(await read(),/Undefined/);assert.equal(await stage.locator('circle[fill="white"]').count(),1);
  await set('graph','en',{expr:'window.attack=1'});
  assert.match(await read(),/Check expression/);assert.equal(await page.evaluate(()=>window.attack),undefined);
  await set('geometry','bi');await drag('p0',45,27);
  let m=await current();assert.notEqual(m.points[0].x,-3);
  assert.equal(m.points[2].mode,'mid');
  let msg=await read();assert.equal(msg.match(/PA = (\S+)/)[1],msg.match(/PB = (\S+)/)[1]);
  await press('P → M');assert.match(await read(),/Both triangles collapse/);
  await shot('degenerate');
  await stage.locator('[data-ml-id="p3"]').press('ArrowUp');
  assert.doesNotMatch(await read(),/Both triangles/);
  await press('重設點位 · Reset points');
  assert.equal((await current()).points[0].x,-3);
  m=await current();m.points[1].x=-3;
  await set('geometry','en',m);assert.match(await read(),/No unique perpendicular bisector/);
  await set('geometry','en');
  await sidebar.getByRole('button',{name:/Add point/}).click();
  await sidebar.getByRole('combobox',{name:'Constraint'}).last().selectOption('mid');
  assert.equal((await current()).points.at(-1).mode,'mid');
  await sidebar.getByRole('button',{name:/Shape/}).click();assert.equal((await current()).shapes.length,6);
  await set('geometry','en',{points:[{name:'A',mode:'free',x:0,y:0},{name:'B',mode:'free',x:2,y:0},{name:'C',mode:'free',x:1,y:2},{name:'D',mode:'foot',a:'A',b:'B',c:'C'},{name:'E',mode:'reflect',a:'A',b:'B',c:'C'},{name:'F',mode:'intersection',a:'A',b:'B',c:'C',d:'E'},{name:'G',mode:'formula',fx:'Ax + AB',fy:'Ay+1'}],shapes:[{kind:'line',refs:'A B'}],rules:[{when:'Dx=1 && Dy=0 && Ey=-2 && Fx=1 && Fy=0 && Gx=2 && Gy=1',action:'message',en:'ok'}]});
  assert.match(await read(),/ok/);
  await set('number','en');assert.doesNotMatch(await read(),/x ≥ −4/);
  await press('Show solution');await press('Test boundary');
  assert.match(await read(),/x ≥ −4/);assert.match(await read(),/True/);
  await set('number','en',{a:-3,b:0,c:1,op:'<',show:true});
  await press('Test boundary');assert.match(await read(),/False/);
  await set('number','zh',{a:0,b:3,c:2,show:true});assert.match(await read(),/∅/);
  await set('stats','en');assert.match(await read(),/Median 4\.5/);
  await drag('s1',0,-38);assert.notEqual((await current()).data[1],5);
  assert.equal(await sidebar.getByRole('textbox',{name:'Dataset'}).inputValue(),(await current()).data.join(', '));
  await set('probability','en',{p:1});await press('+1000');assert.equal((await current()).hits,1000);
  await set('quiz','en',{prompt:{en:'$x^2$ is nonnegative.'}});assert.equal(await stage.locator('.katex').count(),1);
  await set('quiz','bi');await stage.locator('.ml-choice').nth(1).tap();assert.match(await read(),/Think again/);
  await stage.locator('.ml-choice').first().tap();assert.match(await read(),/Correct/);
  await set('roots','en');await stage.getByRole('slider',{name:'a'}).press('Home');assert.equal((await current()).params[0].value,-3);
  const before=await current();
  await page.evaluate(()=>{const data=JSON.parse(JSON.stringify(model));window.setup(data.type,'bi',data);});
  assert.deepEqual(await current(),before);
  const result=await page.evaluate(data=>{
    document.getElementById('stage').style.cssText='width:625px;height:540px';
    const failed=[],counts={};let tests=0;
    function check(id,lang,model) {
      window.setup(model.type,lang,model);
      const board=document.querySelector('.ml-board');
      const warning=board.querySelector('.ml-warning');
      const reason=warning?.textContent||(
        board.scrollWidth>board.clientWidth+1?'horizontal overflow':
        board.scrollHeight>board.clientHeight+1?'vertical overflow':
        board.querySelector('.ml-quiz')?.scrollHeight>board.querySelector('.ml-quiz')?.clientHeight+1?'choices overflow':
        board.textContent.includes('$')?'math source left visible':null);
      if(reason)failed.push({id,lang,reason});
      tests++;
    }
    for(const {id,model} of data){
      counts[model.type]=(counts[model.type]||0)+1;
      for(const lang of ['zh','en','bi']){
        check(id,lang,model);
        if(model.type==='quiz')model.choices.forEach((_,selected)=>check(id,lang,{...model,selected}));
      }
    }
    return {failed,tests,counts};
  },lessonModels);
  console.log('Lesson interaction models',lessonModels.length,'samples',result.tests,'by template',result.counts,'exceptions',result.failed.length,result.failed.slice(0,8));
  assert.deepEqual(result.failed.slice(0,8),[]);
  console.log('Browser',browser.version(),'Errors',errors,'Network requests',net);
  assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
  assert.deepEqual(warnings,[]);
  console.log('All functional assertions passed.');
}finally{
  await browser.close();
  unlinkSync(file);rmdirSync(temp);
}

