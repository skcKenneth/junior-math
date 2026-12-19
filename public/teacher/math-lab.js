/* Learning Maths • interactive diagrams. Single file for offline lesson exports.
   Models are ordinary JSON. Expressions use the small interpreter below; a model
   cannot supply JavaScript, HTML, URLs, styles or event handlers. */
(() => {
  'use strict';
  const palette = ['#096955','#245cb1','#a75208','#945887','#142f3a','#a63940'];
  const [teal, blue, gold, violet, ink, red] = palette;
  const col = n => palette[Number.isInteger(n) && n >= 0 && n < palette.length ? n : 0];
  const {abs, min, max, round, floor, ceil, hypot, sqrt, sin, cos, PI} = Math;
  const finite = Number.isFinite;
  const clamp = (x,lo,hi) => min(hi,max(lo,x));
  const num = (x,alt=0,lo=-1e6,hi=1e6) => finite(+x) ? clamp(+x,lo,hi) : alt;
  const clean = x => +x.toPrecision(12);
  const fmt = x => finite(x) ? (abs(x) < 1e-10 ? '0' : String(+x.toPrecision(5))).replace('-','−') : '—';
  const eq = (x,y=0) => abs(x-y) < 1e-9;
  const copy = a => JSON.parse(JSON.stringify(a));
  const text = (s,n=250) => typeof s === 'string' ? s.slice(0,n) : '';
  const tr = lang => (zh,en) => (lang==='en' ? en||zh : lang==='bi' && en && zh && en!==zh ? zh+' · '+en : zh||en) || '';
  const $ = (tag,cl='',s) => {
    const a = document.createElement(tag);
    if (cl) a.className = 'ml-'+cl;
    if (s!==undefined) a.textContent=s;
    return a;
  };
  function mathText(el) {
    // The site's bundled maths renderer escapes text and disables trusted TeX.
    // Outside the studio, the source remains readable.
    if(typeof MathAuthoredMath==='undefined'||!/\$[^$]+\$/.test(el.textContent))return el;
    const source=el.textContent.replace(/\$([^$\n]+)\$/g,(_,s)=>'\\('+s+'\\)');
    try {el.innerHTML=MathAuthoredMath.render(source);} catch { /* Keep original text. */ }
    return el;
  }
  function button(s,fn,cl='button'){
    const b=$('button',cl,s);
    b.type='button';b.addEventListener('click',fn);return b;
  }
  const obj = x => !!x && typeof x==='object' && !Array.isArray(x);
  const arr = (a,limit=48) => !Array.isArray(a)?[]:
    a.length<=limit&&a.every(obj)?a:a.slice(0,limit).filter(obj);
  // Keep the active inspector in step with a draggable or animated model.
  // A WeakMap keeps DOM references out of serialized lesson files.
  const inspectors=new WeakMap();
  const types = [
    ['graph','二次函數','Parabola'],['linear','直線','Linear graph'],
    ['roots','根與符號','Roots and signs'],['trig','三角函數','Trigonometry'],
    ['number','不等式數軸','Inequality'],['geometry','垂直平分線','Perpendicular bisector'],
    ['triangle','三角形','Triangle'],['circle','圓','Circle'],
    ['quiz','選擇與回饋','Concept check'],['stats','統計圖','Statistics'],['probability','概率實驗','Probability']
  ];
  const kind = t => ['geometry','triangle','circle'].includes(t)?'geometry':
    ['number','stats','probability','quiz'].includes(t)?t:'graph';
  const param = (name,value,min=-4,max=4,step=.25)=>({name,value,min,max,step});
  const pt = (name,x,y)=>({name,mode:'free',x,y});
  const edge = (kind,refs,color=0,dashed=false)=>({kind,refs,color,dashed});
  function defaults(type) {
    const base={type,rules:[]};
    const graph={...base,xmin:-6,xmax:6,ymin:-3,ymax:7,x:0,probe:true,extra:[],marks:[]};
    const geo={...base,xmin:-6,xmax:6,ymin:-4,ymax:4,grid:false,measures:true};
    switch(type) {
      case 'linear': return {...graph,ymin:-5,ymax:5,expr:'m*x+b',params:[param('m',1),param('b',1)]};
      case 'roots': return {...graph,ymin:-5,ymax:5,expr:'a*(x-p)*(x-q)',params:[param('a',1,-3,3,.5),param('p',-2),param('q',1)]};
      case 'trig': return {...graph,xmin:-7,xmax:7,ymin:-3,ymax:3,expr:'a*sin(b*x+c)',params:[param('a',2,-3,3),param('b',1,.25,3),param('c',0,-6,6)]};
      case 'geometry':return {...geo,
        points:[pt('A',-3,-1),pt('B',3,-1),{name:'M',mode:'mid',a:'A',b:'B'},{name:'P',mode:'bisect',a:'A',b:'B',t:3.5}],
        shapes:[edge('polygon','A B P'),edge('segment','A B',4),edge('perp','A B',2,true),edge('segment','A P',0),edge('segment','B P',1)]};
      case 'triangle':return {...geo,points:[pt('A',-3.5,-2.2),pt('B',3,-2.2),pt('C',1,2.4)],shapes:[edge('polygon','A B C'),edge('segment','A B',4),edge('segment','A C'),edge('segment','B C',1)]};
      case 'circle':return {...geo,points:[pt('O',0,0),pt('A',2.8,0),{name:'B',mode:'circle',a:'O',b:'A',t:120}],shapes:[edge('circle','O A'),edge('segment','O A',1),edge('segment','O B',1),edge('segment','A B',2)]};
      case 'number':return {...base,a:-1,b:0,c:4,op:'<=',x:-2,show:false,xmin:-8,xmax:8};
      case 'quiz':return {...base,selected:-1,correct:0,prompt:{zh:'選出正確答案',en:'Select the correct answer'},choices:[{zh:'正確',en:'True'},{zh:'錯誤',en:'False'}],feedback:[{zh:'正確',en:'Correct'},{zh:'再想一想',en:'Think again'}]};
      case 'stats':return {...base,data:[2,5,7,3,4,9],show:true};
      case 'probability':return {...base,p:.6,n:0,hits:0};
      default:return {...graph,type:'graph',expr:'(x-h)^2-1',probe:false,x:2,params:[param('h',2)],marks:[{x:'h',y:'f(h)',label:'V',color:1}],rules:[{when:'h=0',action:'axis',x:'h',zh:'對稱軸',en:'Axis of symmetry'}]};
    }
  }
  function hydrate(m) {
    if(!obj(m)) throw new TypeError('MathLab expects a model object');
    if(!types.some(([t])=>t===m.type))m.type='graph';
    const def=defaults(m.type);
    // An entirely custom expression must not silently inherit vertex-specific markers.
    if (m.expr!=null && m.expr!==def.expr && m.type==='graph') {def.rules=[];def.marks=[];}
    for (const [k,v] of Object.entries(def)) if(!Object.hasOwn(m,k))m[k]=v;
    m.rules=arr(m.rules,16);
    if ('params' in def) {
      m.params=arr(m.params,10);m.extra=arr(m.extra,5);m.marks=arr(m.marks,16);
      for (const p of m.params) {
        p.min=num(p.min,-5);p.max=num(p.max,5);
        if(p.max<=p.min)p.max=p.min+1;
        p.step=num(p.step,.1,.0001,p.max-p.min);
        p.value=num(p.value,0,p.min,p.max);
      }
    }
    if ('points' in def) {m.points=arr(m.points,32);m.shapes=arr(m.shapes,48);}
    if(m.type==='number')m.op=normalizeOp(m.op);
    if (m.type==='quiz'){
      if(!obj(m.prompt))m.prompt=def.prompt;
      m.choices=arr(m.choices,8);m.feedback=arr(m.feedback,8);
      if(m.choices.length<2)m.choices=def.choices;
      while(m.feedback.length<m.choices.length)m.feedback.push({zh:'',en:''});
      m.correct=floor(num(m.correct,0,0,m.choices.length-1));
      m.selected=floor(num(m.selected,-1,-1,m.choices.length-1));
    }
    if ('data' in def) {m.data=Array.isArray(m.data)?m.data.slice(0,40).map(v=>num(v)):def.data;if(!m.data.length)m.data=[0];}
    for(const k of ['x','xmin','xmax','ymin','ymax','a','b','c']) if(k in def)m[k]=num(m[k],def[k]);
    for(const axis of ['x','y']) if(axis+'min' in def && m[axis+'max']-m[axis+'min']<.01) {
      m[axis+'min']=def[axis+'min'];m[axis+'max']=def[axis+'max'];
    }
    if('x' in def)m.x=clamp(m.x,m.xmin,m.xmax);
    if(m.type==='probability'){m.p=num(m.p,.5,0,1);m.n=floor(num(m.n,0,0,1e9));m.hits=floor(num(m.hits,0,0,m.n));}
    return m;
  }
  // A bounded expression grammar, with radians, implicit multiplication, powers,
  // short-circuit logic and chained comparisons. Only numeric names in the
  // supplied environment and the fixed function list below can be read.
  const functions=Object.freeze({
    abs,sqrt,sin,cos,tan:x=>abs(cos(x))<1e-14?NaN:Math.tan(x),asin:Math.asin,acos:Math.acos,atan:Math.atan,
    round,ceil,floor,sign:Math.sign,exp:Math.exp,ln:Math.log,log:Math.log10,
    min,max,pi:null,pow:Math.pow,hypot,mod:(x,y)=>x%y
  });
  const nameRE=/^[A-Za-z][A-Za-z0-9_]{0,15}$/;
  const validName=s=>typeof s==='string'&&nameRE.test(s)&&!Object.hasOwn(functions,s)&&!['e','pi','f','x','y','constructor','prototype'].includes(s);
  const binary={
    '+':(a,b)=>a+b,'-':(a,b)=>a-b,'*':(a,b)=>a*b,'/':(a,b)=>a/b,'%':(a,b)=>a%b,'^':(a,b)=>a**b
  };
  const compare={'=':eq,'==':eq,'!=':(a,b)=>!eq(a,b),'>':(a,b)=>a>b,'>=':(a,b)=>a>=b,'<':(a,b)=>a<b,'<=':(a,b)=>a<=b};
  const opDisplay={'<':'<','<=':'≤','>':'>','>=':'≥'};
  const normalizeOp=o=>o==='≤'?'<=':o==='≥'?'>=':Object.hasOwn(opDisplay,o)?o:'<=';
  const invalid = () => {throw Error('Invalid expression');};
  function parse(source) {
    if(typeof source!=='string'||!source||source.length>240)invalid();
    const s=source.replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/π/g,' pi ').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/≠/g,'!=');
    const pattern=/\s+|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|[a-zA-Z][a-zA-Z_0-9]*|==|!=|<=|>=|&&|\|\||[+\-*/%^(),<>=!]/gy;
    const tokens=[];
    for(let pos=0;pos<s.length;){
      const token=pattern.exec(s);
      if (!token || tokens.length>120)invalid();
      if(token[0].trim())tokens.push(token[0]);pos=pattern.lastIndex;
    }
    let i=0;
    const take=tok=>tokens[i]===tok&&(i++,true);
    const need=tok=>take(tok)||invalid();
    const join=(a,b,op)=>env=>op(a(env),b(env));
    function atom(){
      if(take('(')){const expr=or();need(')');return expr;}
      const tok=tokens[i++];
      if(!tok)invalid();
      if(finite(+tok))return ()=>+tok;
      if(!nameRE.test(tok))invalid();
      if(tok==='pi')return ()=>PI;
      if(tok==='e')return ()=>Math.E;
      if((tok==='f'||Object.hasOwn(functions,tok))&&take('(')){
        const args=[or()];while(take(','))args.push(or());need(')');
        if(['min','max','hypot'].includes(tok)?args.length>12:args.length!==(['mod','pow'].includes(tok)?2:1))invalid();
        return env=>{
          const fn = tok==='f'?env.f:functions[tok];
          if(typeof fn!=='function')invalid();
          return fn(...args.map(a=>a(env)));
        };
      }
      return env=>{if(!Object.hasOwn(env,tok)||typeof env[tok]!=='number')invalid();return env[tok];};
    }
    function unary(){
      if(take('+'))return unary();
      if(take('-')){const a=unary();return env=>-a(env);}
      if(take('!')){const a=unary();return env=>+!a(env);}
      const a=atom();return take('^')?join(a,unary(),binary['^']):a;
    }
    function times(){
      let a=unary();
      while(i<tokens.length){
        if(['*','/','%'].includes(tokens[i])){const op=tokens[i++];a=join(a,unary(),binary[op]);}
        else if(/^[a-zA-Z(]/.test(tokens[i]))a=join(a,unary(),binary['*']);
        else break;
      }
      return a;
    }
    function sum(){
      let a=times();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++];a=join(a,times(),binary[op]);}return a;
    }
    function comparisons(){
      const first=sum(),rest=[];
      while(Object.hasOwn(compare,tokens[i]))rest.push([compare[tokens[i++]],sum()]);
      if(!rest.length)return first;
      return env=>{
        let prev=first(env);
        for(const [op,expr] of rest){const next=expr(env);if(!finite(prev)||!finite(next)||!op(prev,next))return 0;prev=next;}
        return 1;
      };
    }
    function and(){let a=comparisons();while(take('&&'))a=join(a,comparisons(),(x,y)=>+(!!x&&!!y));return a;}
    function or(){let a=and();while(take('||'))a=join(a,and(),(x,y)=>+(!!x||!!y));return a;}
    const result=or();if(i!==tokens.length)invalid();
    return result;
  }
  function evaluate(source,env,alt=NaN){
    try {const v=parse(String(source))(env);return finite(v)?v:alt;} catch{return alt;}
  }
  function ruleValue(r,env) {
    const v=evaluate(r.when,env);
    return finite(v)?!!v:null;
  }

  // The SVG is regenerated from the model. Its root retains pointer capture
  // during a drag, so a linked point can move off its initial hit target.
  const svgNS='http://www.w3.org/2000/svg';
  function svg(host,tag,attrs,s) {
    const el=document.createElementNS(svgNS,tag);
    for(const [key,v] of Object.entries(attrs)){
      if(typeof v==='number'&&!finite(v))return null;
      if(v!==undefined&&v!==null)el.setAttribute(key,String(v));
    }
    if(s!=null)el.textContent=String(s);
    host.append(el);return el;
  }
  const line=(g,x1,y1,x2,y2,stroke=ink,width=2,dashed=false)=>svg(g,'line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-dasharray':dashed?'6 5':null,'stroke-linecap':'round'});
  const dot=(g,cx,cy,r,fill,stroke='white',w=2)=>svg(g,'circle',{cx,cy,r,fill,stroke,'stroke-width':w});
  const label=(g,x,y,s,fill=ink,size=15,anchor='middle')=>svg(g,'text',{x,y,fill,'font-size':size,'text-anchor':anchor,'dominant-baseline':'middle',class:'ml-text'},s);
  function handle(g,x,y,id,title,color,visible=true) {
    if(visible){dot(g,x,y,13,color+'18','none');dot(g,x,y,6.5,color);}
    return svg(g,'circle',{cx:x,cy:y,r:16,fill:'transparent',class:'ml-handle','data-ml-id':id,tabindex:0,role:'button','aria-label':title});
  }
  function arrow(g,x,y,dir,color=ink) {
    const d=dir==='left'?'-8,0 4,-6 4,6':dir==='up'?'0,-8 -6,4 6,4':'8,0 -4,-6 -4,6';
    svg(g,'polygon',{points:d,transform:'translate('+x+' '+y+')',fill:color});
  }
  function scale(minV,maxV,count=8) {
    const ideal=(maxV-minV)/count,base=10**floor(Math.log10(ideal));
    return ([1,2,5,10].find(x=>x>=ideal/base)||10)*base;
  }
  function ticks(lo,hi,count=8){
    const d=scale(lo,hi,count),out=[];
    for(let i=ceil(lo/d);i<=floor(hi/d)&&out.length<40;i++)out.push(clean(i*d));
    return out;
  }
  function viewport(m,w,h,equal=false) {
    const {xmin:l,xmax:r,ymin:b,ymax:t}=m;
    let dx=(w-46)/(r-l),dy=(h-44)/(t-b);
    if(equal)dx=dy=min(dx,dy);
    const cx=(r+l)/2,cy=(b+t)/2;
    return {w,h,dx,dy,l,r,b,t,X:x=>w/2+(x-cx)*dx,Y:y=>h/2-(y-cy)*dy,
      toX:x=>cx+(x-w/2)/dx,toY:y=>cy-(y-h/2)/dy};
  }
  function axes(g,v) {
    const {X,Y,w,h,l,r,b,t}=v;
    const zx=clamp(X(0),X(l),X(r)),zy=clamp(Y(0),Y(t),Y(b));
    const tx=ticks(l,r,max(3,w/52)),ty=ticks(b,t,max(3,h/37));
    for(const x of tx)line(g,X(x),Y(t),X(x),Y(b),'#d5e3e1',1);
    for(const y of ty)line(g,X(l),Y(y),X(r),Y(y),'#d5e3e1',1);
    line(g,X(l)-3,zy,X(r)+7,zy,ink,1.4);arrow(g,X(r)+7,zy,'right');
    line(g,zx,Y(b)+3,zx,Y(t)-7,ink,1.4);arrow(g,zx,Y(t)-7,'up');
    for(const x of tx)if(abs(X(x)-zx)>13)label(g,X(x),zy+(zy>h-25?-14:15),fmt(x),ink,13);
    for(const y of ty)if(abs(Y(y)-zy)>12)label(g,zx+(zx<36?9:-9),Y(y),fmt(y),ink,13,zx<36?'start':'end');
    if(l<=0&&r>=0&&b<=0&&t>=0)label(g,zx-10,zy+14,'0',ink,12);
    label(g,X(r)+15,zy-15,'x',ink,15);label(g,zx+(zx>w-34?-16:15),Y(t)-11,'y',ink,15);
  }
  function pointLabel(g,v,x,y,s,fill=ink,dx=11,dy=-15) {
    const width=min(v.w-12,Math.max(12,String(s).length*8.1));
    const lx=clamp(x+dx+(dx<0?-width:0),8,v.w-width-6);
    label(g,lx,clamp(y+dy,13,v.h-11),s,fill,15,'start');
  }
  function graphPath(g,v,fn,color) {
    const {l,r,X,Y,t,b,w}=v,N=ceil(w*1.65),stride=(r-l)/N;
    let last=null,d='',restart=true;
    // Do not join the finite branches of an asymptote.
    for(let i=0;i<=N;i++){
      const x=l+i*stride,y=fn(x);
      const prev=last;last=finite(y)?y:null;
      if(prev===null||last===null||max(y,prev)<b||min(y,prev)>t){restart=true;continue;}
      if(abs(y-prev)>.6*(t-b)){
        const mid=fn(x-stride/2);
        if(!finite(mid)||abs(mid-(y+prev)/2)>.08*abs(y-prev)){restart=true;continue;}
      }
      let x0=x-stride,x1=x,y0=prev,y1=y;
      if(y< b|| y>t){y1=clamp(y,b,t);x1=x0+stride*(y1-prev)/(y-prev);}
      if(prev<b||prev>t){y0=clamp(prev,b,t);x0+=stride*(y0-prev)/(y-prev);}
      if(restart||prev<b||prev>t)d+='M'+X(x0).toFixed(2)+' '+Y(y0).toFixed(2);
      d+='L'+X(x1).toFixed(2)+' '+Y(y1).toFixed(2);
      restart=y!==y1;
    }
    if(d)svg(g,'path',{d,fill:'none',stroke:color,'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'});
    return !!d;
  }
  function pretty(expr) {
    return text(expr).replaceAll('^2','²').replaceAll('^3','³').replaceAll('*','·').replaceAll('-','−').replace(/\bpi\b/g,'π');
  }
  function drawGraph(c) {
    const {m,g,v,T,info,say,warn}=c;
    axes(g,v);
    const vars=Object.create(null);
    for(const p of m.params){
      if(!validName(p.name)||Object.hasOwn(vars,p.name)){
        warn(T('參數名稱重複或無效','Check parameter names'));continue;
      }
      vars[p.name]=num(p.value);
    }
    let main=()=>NaN;
    [m,...m.extra].forEach((q,i)=>{
      const expr=text(q.expr).replace(/^\s*(?:y|f\(\s*x\s*\))\s*=/,'');
      const color=i?col(q.color??i):teal;
      info((i?'y':'f(x)')+' = '+pretty(expr),color);
      try{
        const ex=parse(expr),local={...vars};
        const fn=x=>{local.x=x;return ex(local);};
        fn(0);
        if(!i)main=fn;
        if(!graphPath(g,v,fn,color))say(T('視窗內沒有可見曲線','No curve in view'));
      }catch{warn(T('檢查算式或參數','Check expression or parameters')+' '+expr);}
    });
    const x=m.x,y=main(x);
    const env={...vars,x,y,f:main};
    if(m.type==='roots'&&m.expr==='a*(x-p)*(x-q)'&&finite(vars.p)&&finite(vars.q)){
      const {a,p,q}=vars,l=min(p,q),r=max(p,q);
      if(!a)warn(T('a = 0 時為零函數','a = 0 gives the zero function'));
      else {
        for(const root of l===r?[l]:[l,r]){
          if(root>=v.l&&root<=v.r&&v.b<=0&&v.t>=0)dot(g,v.X(root),v.Y(0),5,blue);
        }
        const s=a>0?'+':'−',o=a>0?'−':'+';
        say(T('由左至右','Signs')+'   '+s+'   | '+fmt(l)+' |   '+(l===r?'':o+'   | '+fmt(r)+' |   ')+s);
      }
    }
    if(m.type==='trig')say(T('弧度','Radians'));
    if(m.probe){
      const px=v.X(x),py=v.Y(clamp(y,v.b,v.t));
      line(g,px,v.Y(v.b),px,v.Y(v.t),gold,1.6,true);
      const visible=finite(y)&&y>=v.b&&y<=v.t;
      handle(g,px,finite(py)?py:v.h/2,'probe','x = '+fmt(x),gold,visible);
      say('x = '+fmt(x)+'     f(x) = '+(finite(y)?fmt(y):T('未定義','Undefined')));
    }
    for(const mark of m.marks){
      const x=evaluate(mark.x,env),y=evaluate(mark.y,env);
      if(!finite(x)||!finite(y)) {warn(T('檢查標記坐標','Check marked coordinates'));continue;}
      if(x>=v.l&&x<=v.r&&y>=v.b&&y<=v.t){
        const px=v.X(x),py=v.Y(y),color=col(mark.color);
        if(mark.open)dot(g,px,py,6.25,'white',color,2.7);else dot(g,px,py,5.8,color);
        pointLabel(g,v,px,py,text(mark.label,12)+' ('+fmt(x)+', '+fmt(y)+')',color,10,py>v.h/2?20:-20);
      }
    }
    // Keep scale labels legible where a steep curve crosses the y-axis.
    for(const label of g.querySelectorAll('.ml-text'))g.append(label);
    return env;
  }
  function drawNumber(c){
    const {m,g,v,T,info,say}=c,{a,b,c:rhs,x,xmin:l,xmax:r}=m;
    const op=normalizeOp(m.op),opR=a<0?({'<':'>','<=':'>=','>':'<','>=':'<='})[op]:op;
    const test=y=>compare[op](clean(a*y+b),rhs);
    const left=(a===0?'':a===1?'x':a===-1?'−x':fmt(a)+'x')+(a===0?fmt(b):!b?'':(b>0?' + ':' − ')+fmt(abs(b)));
    info(left+' '+opDisplay[op]+' '+fmt(rhs),ink);
    const {X,w,h}=v,axis=h*.55,lo=X(l),hi=X(r),testX=X(x);
    const bound=a?(rhs-b)/a:NaN,dir=opR[0]==='>'?1:-1,closed=opR.includes('=');
    const solution=a?'x '+opDisplay[opR]+' '+fmt(bound):test(0)?'ℝ':'∅';
    line(g,lo-10,axis,hi+9,axis,ink,2);arrow(g,hi+10,axis,'right');
    for(const tick of ticks(l,r,w/38)){
      const x0=X(tick);line(g,x0,axis-6,x0,axis+6,ink,1.4);label(g,x0,axis+23,fmt(tick),ink,14);
    }
    const y=axis-16;
    if(m.show) {
      const start=a?clamp(X(bound),lo,hi):lo,end=a&&dir<0?lo:hi;
      if(a?(dir<0?bound>l:bound<r):test(0)) {
        line(g,start,y,end,y,teal,5);arrow(g,end,y,dir>0?'right':'left',teal);
        if(!a)arrow(g,lo,y,'left',teal);
      }
      if(a&&bound>=l&&bound<=r){
        dot(g,X(bound),y,7,closed?teal:'white',teal,3);
        line(g,X(bound),axis,X(bound),y+8,teal,1.8,true);
      }
      label(g,w/2,max(15,axis-61),solution,teal,22);
    }
    const value=clean(a*x+b),ok=a&&x===bound?closed:test(x);
    line(g,testX,axis+4,testX,axis+42,gold,1.6,true);
    handle(g,testX,min(h-15,axis+52),'probe','x = '+fmt(x),gold);
    say('x = '+fmt(x)+'    '+fmt(value)+' '+opDisplay[op]+' '+fmt(rhs)+'   '+(ok?T('✓ 成立','✓ True'):T('✗ 不成立','✗ False')),ok?teal:red);
    return {x,a,b,c:rhs,bound,ok:+ok};
  }

  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
  const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  const interpolate=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const projection=(a,b,p)=>((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/dist(a,b)**2;
  function constrain(p,P,env){
    const a=P[p.a],b=P[p.b],c=P[p.c],d=P[p.d],t=num(p.t);
    if(p.mode==='free')return {x:num(p.x),y:num(p.y)};
    if(p.mode==='formula')return {x:evaluate(p.fx,env),y:evaluate(p.fy,env)};
    if(!a||!b)return;
    const len=dist(a,b);
    if(p.mode==='mid')return midpoint(a,b);
    if(eq(len))return;
    if(p.mode==='line')return interpolate(a,b,t);
    if(p.mode==='segment')return interpolate(a,b,clamp(t,0,1));
    if(p.mode==='bisect') {
      const m=midpoint(a,b);return {x:m.x-(b.y-a.y)*t/len,y:m.y+(b.x-a.x)*t/len};
    }
    if(p.mode==='circle')return {x:a.x+cos(t*PI/180)*len,y:a.y+sin(t*PI/180)*len};
    if(!c)return;
    if(p.mode==='foot')return interpolate(a,b,projection(a,b,c));
    if(p.mode==='reflect')return interpolate(c,interpolate(a,b,projection(a,b,c)),2);
    if(p.mode==='intersection'&&d) {
      const denominator=(b.x-a.x)*(d.y-c.y)-(b.y-a.y)*(d.x-c.x);
      if(!eq(denominator))return interpolate(a,b,cross(c,d,a)/denominator);
    }
  }
  function geometry(m) {
    const P=Object.create(null),env=Object.create(null),missing=[];
    const used=new Set(),pending=[];
    for(const p of m.points){
      if(!validName(p.name)||used.has(p.name))missing.push(text(p.name)||'?');
      else {used.add(p.name);pending.push(p);}
    }
    // Recompute dependencies in passes. A cycle remains visibly unresolved.
    for(let round=0;pending.length&&round<m.points.length;round++){
      for(let i=pending.length-1;i>=0;i--){
        const point=pending[i],name=point.name,v=constrain(point,P,env);
        if(!v||!finite(v.x)||!finite(v.y)||abs(v.x)>1e7||abs(v.y)>1e7)continue;
        env[name+'x']=v.x;env[name+'y']=v.y;
        for(const [other,q] of Object.entries(P)){
          env[name+other]=env[other+name]=dist(q,v);
        }
        P[name]=v;pending.splice(i,1);
      }
    }
    missing.push(...pending.map(p=>p.name));
    return {P,env,missing};
  }
  function lineThrough(g,v,a,b,color,dashed,kind='line'){
    const dx=b.x-a.x,dy=b.y-a.y;
    let lo=kind==='ray'?0:-Infinity,hi=Infinity;
    if(eq(dx)&&eq(dy))return;
    for(const [diff,start,end,base] of [[dx,v.l,v.r,a.x],[dy,v.b,v.t,a.y]]){
      if(eq(diff)){if(base<start||base>end)return;continue;}
      const t1=(start-base)/diff,t2=(end-base)/diff;
      lo=max(lo,min(t1,t2));hi=min(hi,max(t1,t2));
    }
    if(hi<lo)return;
    line(g,v.X(a.x+lo*dx),v.Y(a.y+lo*dy),v.X(a.x+hi*dx),v.Y(a.y+hi*dy),color,2,dashed);
  }
  function drawGeometry(c) {
    const {m,g,v,T,info,say,warn}=c;
    const {X,Y}=v;
    const {P,env,missing}=geometry(m);c.P=P;
    const {A,B,C,P:p,M,O}=P;
    if(m.grid)axes(g,v);
    if(m.type==='geometry'&&A&&B&&eq(dist(A,B)))warn(T('A、B 重合，垂直平分線不唯一','A and B coincide. No unique perpendicular bisector.'));
    else if(missing.length)warn(T('檢查相依關係或退化情況','Check dependencies or degeneracies')+' · '+missing.join(', '));
    if(!m.points.length)info(T('在設定加入點','Add points in settings'),ink);
    for(const sh of m.shapes){
      const vertices=text(sh.refs).trim().split(/[\s,，]+/).map(k=>P[k]);
      if(vertices.length<2||vertices.some(q=>!q)){
        if(!missing.length)warn(T('檢查圖形的點名','Check point names')+' · '+text(sh.refs,32));
        continue;
      }
      const [a,b]=vertices,color=col(sh.color);
      if(sh.kind==='polygon'){
        svg(g,'polygon',{points:vertices.map(q=>X(q.x)+','+Y(q.y)).join(' '),fill:color,'fill-opacity':.09,stroke:color,'stroke-width':2,'stroke-dasharray':sh.dashed?'6 4':null});
      }else if(sh.kind==='circle') {
        const ring=dot(g,X(a.x),Y(a.y),dist(a,b)*v.dx,color+'0d',color,2.5);
        if(ring&&sh.dashed)ring.setAttribute('stroke-dasharray','6 5');
      }else if(sh.kind==='perp'){
        const mid=midpoint(a,b);
        lineThrough(g,v,mid,{x:mid.x-(b.y-a.y),y:mid.y+b.x-a.x},color,sh.dashed);
      }else if(['line','ray'].includes(sh.kind))lineThrough(g,v,a,b,color,sh.dashed,sh.kind);
      else {
        line(g,X(a.x),Y(a.y),X(b.x),Y(b.y),color,2.8,sh.dashed);
        if(sh.kind==='vector'){
          const alpha=Math.atan2(a.y-b.y,b.x-a.x);
          for (const sign of [-1,1])line(g,X(b.x),Y(b.y),X(b.x)-13*cos(alpha+sign*.45),Y(b.y)-13*sin(alpha+sign*.45),color,2.8);
        }
      }
      if(sh.measure){
        const mid=midpoint(a,b);
        label(g,X(mid.x),Y(mid.y)-12,fmt(dist(a,b)),color,14);
      }
    }
    if(m.type==='geometry'&&A&&B&&p&&M&&env.AB>1e-9&&m.points.find(t=>t.name==='P')?.mode==='bisect'){
      if(eq(dist(p,M)))warn(T('P 與 M 重合，兩個三角形退化，不能用全等證明。','P = M. Both triangles collapse. Congruence cannot be used.'));
      else if(m.measures&&eq(dist(M,midpoint(A,B)))&&eq(env.PA,env.PB)) {
        const u=(X(B.x)-X(M.x))/env.MB,t=(Y(B.y)-Y(M.y))/env.MB;
        const dx=(X(p.x)-X(M.x))/env.MP,dy=(Y(p.y)-Y(M.y))/env.MP,k=min(13/v.dx,min(env.MP,env.MB)*.65);
        const x=X(M.x),y=Y(M.y);
        svg(g,'polyline',{points:[[x+k*u,y+k*t],[x+k*(u+dx),y+k*(t+dy)],[x+k*dx,y+k*dy]].map(z=>z.join(',')).join(' '),stroke:ink,'stroke-width':1.5,fill:'none'});
        for(const a of [A,B]){
          const m=midpoint(a,M),s=5/v.dx;
          line(g,X(m.x)-dx*s,Y(m.y)-dy*s,X(m.x)+dx*s,Y(m.y)+dy*s,ink,2);
        }
      }
      if(m.measures) {
        info('PA = '+fmt(env.PA),teal);info('PB = '+fmt(env.PB),blue);
        say('AM = '+fmt(env.AM)+'     MB = '+fmt(env.MB));
      }
    }else if(m.type==='triangle'&&A&&B&&C){
      env.area=abs(cross(A,B,C))/2;
      if(eq(env.area))warn(T('三點共線或重合，三角形退化。','Collinear or coincident vertices give a degenerate triangle.'));
      else {
        const names=['A','B','C'];
        for(let i=0;i<3;i++){
          const a=P[names[i]],b=P[names[(i+1)%3]],c=P[names[(i+2)%3]];
          const angle=Math.atan2(abs(cross(a,b,c)),(b.x-a.x)*(c.x-a.x)+(b.y-a.y)*(c.y-a.y))*180/PI;
          env['angle'+names[i]]=angle;
          if(m.measures)info('∠'+names[i]+' = '+fmt(round(angle*10)/10)+'°',col(i));
        }
        if(m.measures)say('AB = '+fmt(env.AB)+'   BC = '+fmt(env.BC)+'   CA = '+fmt(env.CA));
        if(m.measures)say(T('面積','Area')+' = '+fmt(env.area)+'   ·   '+T('內角和','Angle sum')+' = 180°');
      }
    }else if(m.type==='circle'&&O&&A){
      env.r=dist(O,A);env.area=PI*env.r**2;
      if(eq(env.r))warn(T('半徑為零，圓退化成一點。','Zero radius gives a single point.'));
      if(m.measures){
        info('r = '+fmt(env.r),teal);info('πr² ≈ '+fmt(env.area),blue);
        if(B&&eq(env.OB,env.r))say('AB = '+fmt(env.AB)+'      2r = '+fmt(2*env.r));
      }
    }
    const groups=[];
    for (const [i,q] of m.points.entries()) {
      const pos=P[q.name];if(!pos||q.hidden)continue;
      const x=X(pos.x),y=Y(pos.y);
      if(x<0||x>v.w||y<0||y>v.h){warn(T('點超出畫面','Outside the plot')+' '+text(q.name,16));continue;}
      const group=groups.find(e=>hypot(e.x-x,e.y-y)<7);
      if(group){group.names.push(q.name);if(q.mode==='bisect')group.item=[q,i];}
      else groups.push({x,y,names:[q.name],item:[q,i]});
    }
    for(const {x,y,names,item:[q,i]} of groups){
      const active=['free','line','segment','circle','bisect'].includes(q.mode);
      const color=q.mode==='free'?blue:active?gold:ink;
      const labelName=names.join(' = '),p=P[q.name];
      if(active)handle(g,x,y,'p'+i,labelName+' ('+fmt(p.x)+', '+fmt(p.y)+')',color);
      else dot(g,x,y,5,color);
      pointLabel(g,v,x,y,labelName,color,x<v.w*.48?-12:10,y<v.h*.5?-17:18);
    }
    return env;
  }
  function drawStats(c){
    const {m,g,v:{w,h},info,T,say}=c,d=m.data,ordered=[...d].sort((a,b)=>a-b);
    const n=d.length,mean=d.reduce((a,b)=>a+b,0)/n;
    const median=(ordered[floor((n-1)/2)]+ordered[floor(n/2)])/2;
    const lo=min(0,...d),hi=max(1,...d),range=ordered[n-1]-ordered[0];
    const Y=q=>h-25-(q-lo)/(hi-lo)*(h-57),dx=(w-54)/n;
    c.statY=y=>lo+(h-25-y)/(h-57)*(hi-lo);
    for(const u of ticks(lo,hi,h/46)){
      line(g,38,Y(u),w-10,Y(u),'#d5e3e1',1);label(g,30,Y(u),fmt(u),ink,12,'end');
    }
    line(g,37,Y(0),w-10,Y(0),ink,1.4);
    d.forEach((q,i)=>{
      const x=38+(i+.5)*dx,bw=dx*.66;
      svg(g,'rect',{x:x-bw/2,y:min(Y(0),Y(q)),width:bw,height:max(2,abs(Y(0)-Y(q))),fill:teal,'fill-opacity':.76,rx:min(4,bw*.1)});
      if(dx>23)label(g,x,Y(q)+(q>=0?-13:12),fmt(q),ink,14);
      if(dx>20)label(g,x,h-9,i+1,ink,11);
      handle(g,x,Y(q),'s'+i,(i+1)+' = '+fmt(q),teal,false);
    });
    const variance=d.reduce((s,x)=>s+(x-mean)**2,0)/n;
    if(m.show){
      line(g,37,Y(mean),w-10,Y(mean),gold,2.6,true);
      info(T('平均數','Mean')+' '+fmt(mean),gold);info(T('中位數','Median')+' '+fmt(median),blue);
      say('n = '+n+'    '+T('全距','Range')+' = '+fmt(range)+'    σ² = '+fmt(variance));
    }
    return {mean,median,n,range,variance};
  }
  function drawProbability(c){
    const {m,g,v:{w,h},info,T,say}=c,observed=m.n?m.hits/m.n:NaN;
    const X=t=>22+t*(w-44);
    const bar=(y,value,name,color)=>{
      label(g,X(0),y-21,name,ink,15,'start');
      label(g,X(1),y-21,finite(value)?fmt(value*100)+'%':'—',color,17,'end');
      svg(g,'rect',{x:X(0),y,width:w-44,height:17,rx:5,fill:'#e4eeeb'});
      if(value>0)svg(g,'rect',{x:X(0),y,width:(w-44)*value,height:17,rx:5,fill:color});
    };
    bar(h*.3,m.p,T('理論概率','Probability'),teal);
    bar(h*.73,observed,T('相對頻率','Observed'),blue);
    line(g,X(m.p),h*.3-3,X(m.p),h*.73+21,gold,2,true);
    info(T('成功次數','Successes')+'   '+m.hits+' / '+m.n,ink);
    if(m.n)say(T('絕對差','Absolute difference')+' = '+fmt(abs(observed-m.p)));
    return {p:m.p,n:m.n,hits:m.hits,observed};
  }

  function animateRule(el,from,to) {
    if(el?.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      el.animate([from,to],{duration:420,easing:'ease-out'});
  }
  function applyRules(c,env,last){
    const {g,v,m,T,say,warn}=c;
    let reveal=false;
    for(const [i,r] of m.rules.entries()){
      const active=ruleValue(r,env),start=active&&!last[i];
      if(active===null)warn(T('檢查條件','Check condition')+' '+(i+1));
      last[i]=active;
      if(!active)continue;
      const color=col(r.color??2),x=evaluate(r.x,env),y=evaluate(r.y,env);
      let mark;
      if(r.action==='axis'&&finite(x)&&v.X){
        mark=line(g,v.X(x),10,v.X(x),v.h-12,color,3.5,true);
      } else if(r.action==='horizontal'&&finite(y)&&v.Y){
        mark=line(g,12,v.Y(y),v.w-12,v.Y(y),color,3.5,true);
      } else if(r.action==='point'&&finite(x)&&finite(y)&&v.Y){
        mark=dot(g,v.X(x),v.Y(y),12,color+'23',color,3);
      } else if(r.action==='reveal')reveal ||= start;
      else if(r.action!=='message')warn(T('檢查動作的坐標','Check action coordinates')+' '+(i+1));
      if(mark){
        mark.setAttribute('pointer-events','none');
        if(start)animateRule(mark,{opacity:.15,strokeDashoffset:42},{opacity:1,strokeDashoffset:0});
      }
      const msg=T(text(r.zh),text(r.en));
      if(msg){const tag=say(msg,color);if(start)animateRule(tag,{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'});}
    }
    return reveal;
  }
  function adjustPoint(q,x,y,P){
    if(q.mode==='free'){q.x=clean(x);q.y=clean(y);return;}
    const a=P[q.a],b=P[q.b];if(!a||!b||eq(dist(a,b)))return;
    const p={x,y};
    if(q.mode==='bisect')q.t=clean(cross(a,b,p)/dist(a,b));
    if(q.mode==='circle')q.t=clean(Math.atan2(y-a.y,x-a.x)*180/PI);
    if(q.mode==='line')q.t=clean(projection(a,b,p));
    if(q.mode==='segment')q.t=clean(clamp(projection(a,b,p),0,1));
  }
  function render(host,m,opts={}){
    hydrate(m);
    const T=tr(opts.lang),type=kind(m.type),root=$('div','board'),top=$('div','summary'),middle=$('div','plot');
    const bottom=$('div','readouts'),controls=$('div','controls'),hidden=$('span','sr');
    bottom.setAttribute('aria-live','polite');
    root.lang=opts.lang==='en'?'en':'zh-Hant';root.dataset.mlType=m.type;
    const title=types.find(t=>t[0]===m.type);
    const g=svg(middle,'svg',{class:'ml-svg',role:'group','aria-label':T(title[1],title[2])});
    const live=[],last=[];
    let quizAnswers=[];
    if(type==='quiz'){
      middle.classList.add('ml-quiz');
      quizAnswers=m.choices.map((choice,i)=>{
        const b=button('',()=>{m.selected=i;draw(true);},'choice');
        b.append($('b','letter',String.fromCharCode(65+i)),mathText($('span','option',T(text(choice.zh),text(choice.en)))));
        return b;
      });
      middle.replaceChildren(...quizAnswers);
    }
    function drawQuiz({m,T,info,say}){
      info(T(text(m.prompt.zh),text(m.prompt.en)),ink);
      const selected=m.selected,ok=selected===m.correct;
      for(const [i,b] of quizAnswers.entries()){
        b.setAttribute('aria-pressed',String(i===selected));
        b.classList.toggle('ml-selected',i===selected);
        b.classList.toggle('ml-miss',i===selected&&!ok);
      }
      if(selected>=0){
        const feedback=m.feedback[selected];
        say((ok?'✓ ':'↻ ')+(T(text(feedback.zh),text(feedback.en))||(ok?T('正確','Correct'):T('再試一次','Try again'))),ok?teal:red);
      }
      return {choice:selected+1,ok:+ok};
    }
    let c,drag=null,player=null;
    function tag(host,value,color,cl='tag'){
      const a=$('span',cl,value);if(type==='quiz')mathText(a);a.style.color=color||ink;host.append(a);return a;
    }
    function draw(changed=false) {
      if(player&&!root.isConnected){stop();return;}
      const focusId=g.contains(document.activeElement)?document.activeElement.getAttribute('data-ml-id'):null;
      const w=max(300,min(660,middle.clientWidth||500)),h=clamp((middle.clientHeight||247)*w/(middle.clientWidth||500),150,415);
      top.replaceChildren();bottom.replaceChildren();g.replaceChildren();
      g.setAttribute('viewBox','0 0 '+w+' '+h);
      const v=type==='number'?{w,h,X:x=>23+(x-m.xmin)/(m.xmax-m.xmin)*(w-46),toX:x=>m.xmin+(x-23)/(w-46)*(m.xmax-m.xmin)}
        :['graph','geometry'].includes(type)?viewport(m,w,h,type==='geometry'):{w,h};
      const reported=new Set();
      c={g,m,T,v,
        info:(s,color)=>tag(top,s,color),
        say:(s,color)=>tag(bottom,s,color),
        warn:s=>{if(!reported.has(s)){tag(bottom,s,red,'warning');reported.add(s);}}
      };
      const env=({graph:drawGraph,geometry:drawGeometry,number:drawNumber,stats:drawStats,probability:drawProbability,quiz:drawQuiz})[type](c);
      const advance=applyRules(c,env,last);
      if(focusId)g.querySelector('[data-ml-id="'+focusId+'"]')?.focus({preventScroll:true});
      live.forEach(update=>update());
      if(changed){
        inspectors.get(m)?.();opts.onChange?.();
        if(advance)opts.onReveal?.();
      }
    }
    function stop(){
      if(player){
        cancelAnimationFrame(player.frame);player.b.textContent='▶';player.b.setAttribute('aria-pressed','false');player=null;
      }
    }
    function slider(name,object,key,low,high,step,play=false,proc=()=>{}){
      const row=$('div','slider'),range=$('input','range'),s=$('span','var',name),n=$('output','value');
      range.type='range';range.min=low;range.max=high;range.step=step;
      range.setAttribute('aria-label',name);
      const change=()=>{object[key]=+range.value;proc();draw(true);};
      range.addEventListener('input',()=>{stop();change();});
      live.push(()=>{range.value=object[key];n.textContent=fmt(object[key]);});
      row.append(s,range,n);
      if(play){
        const b=button('▶',()=>{
          const cancel=player?.b===b;stop();if(cancel)return;
          b.textContent='Ⅱ';b.setAttribute('aria-pressed','true');
          const from=object[key]>=high?low:object[key],start=performance.now();
          player={b};
          const tick=now=>{
            if(player?.b!==b||!root.isConnected){stop();return;}
            const progress=clamp((now-start)/5500,0,1);
            range.value=from+(high-from)*progress;
            if(+range.value!==object[key])change();
            if(progress<1&&player?.b===b)player.frame=requestAnimationFrame(tick);
            else stop();
          };
          player.frame=requestAnimationFrame(tick);
        },'play');
        b.setAttribute('aria-label',T('播放或暫停','Play or pause')+' '+name);b.setAttribute('aria-pressed','false');row.append(b);
      }
      controls.append(row);
    }
    function action(s,fn){
      const b=button(s,()=>{stop();fn();draw(true);});controls.append(b);return b;
    }
    if(type==='quiz')action(T('重新作答','Clear answer'),()=>m.selected=-1);
    if(type==='graph')for(const p of m.params)slider(text(p.name,16),p,'value',p.min,p.max,p.step,true);
    if(type==='graph'&&m.probe)slider('x',m,'x',m.xmin,m.xmax,.1,true);
    if(type==='number'){
      slider('x',m,'x',m.xmin,m.xmax,.25,true);
      const b=action('',()=>m.show=!m.show);
      live.push(()=>{b.textContent=m.show?T('收起解集','Hide solution'):T('顯示解集','Show solution');b.setAttribute('aria-pressed',String(!!m.show));});
      action('x = 0',()=>m.x=clamp(0,m.xmin,m.xmax));
      if(m.a&&((m.c-m.b)/m.a)>=m.xmin&&((m.c-m.b)/m.a)<=m.xmax)action(T('代入端點','Test boundary'),()=>m.x=(m.c-m.b)/m.a);
    }
    if(type==='geometry'){
      const b=action('',()=>m.measures=!m.measures);
      live.push(()=>{b.textContent=m.measures?T('隱藏量度','Hide measures'):T('顯示量度','Show measures');});
      const p=m.points.find(q=>q.name==='P'&&q.mode==='bisect');
      if(p)action('P → M',()=>p.t=0);
      action(T('重設點位','Reset points'),()=>{
        for(const p of m.points){
          const q=(m.initial||[]).find?.(v=>v.name===p.name&&v.mode===p.mode);
          if(q)for(const k of ['x','y','t'])if(finite(q[k]))p[k]=q[k];
        }
      });
      if(!Array.isArray(m.initial))m.initial=copy(m.points);else m.initial=arr(m.initial,32);
      hidden.textContent=T('拖動圓點，或聚焦後使用方向鍵。','Drag a handle or focus it and use arrow keys.');
    }
    if(type==='stats'){
      const b=action('',()=>m.show=!m.show);
      live.push(()=>b.textContent=m.show?T('收起統計值','Hide statistics'):T('顯示統計值','Show statistics'));
      action(T('由小至大','Sort'),()=>m.data.sort((a,b)=>a-b));
      hidden.textContent=T('拖動柱頂或使用方向鍵調整數據。','Drag a bar top or use the arrow keys.');
    }
    if(type==='probability'){
      slider('p',m,'p',0,1,.01,false,()=>m.n=m.hits=0);
      for(const k of [1,10,100,1000])action('+'+k,()=>{
        for(let j=0;j<k;j++)if(Math.random()<m.p)m.hits++;
        m.n+=k;
      });
      action(T('重設','Reset'),()=>m.n=m.hits=0);
    }
    function xy(event) {
      const mat=g.getScreenCTM();if(!mat)return null;
      return new DOMPoint(event.clientX,event.clientY).matrixTransform(mat.inverse());
    }
    function dragTo(ev){
      if(!drag||drag.pointerId!==ev.pointerId)return;
      const u=xy(ev);if(!u)return;
      const {v,P}=c,{key}=drag;
      const snap=(x,d=.05)=>ev.shiftKey?clean(x):clean(round(x/d)*d);
      if(key==='probe')m.x=clamp(snap(v.toX(u.x),type==='number'?.25:.1),m.xmin,m.xmax);
      if(/^p\d+$/.test(key)){
        const q=m.points[+key.slice(1)];
        let x=clamp(snap(v.toX(u.x)),m.xmin,m.xmax),y=clamp(snap(v.toY(u.y)),m.ymin,m.ymax);
        for(const [name,pos] of Object.entries(P)){
          if(name!==q.name&&hypot(v.X(pos.x)-u.x,v.Y(pos.y)-u.y)<7&&!ev.shiftKey){
            x=pos.x;y=pos.y;break;
          }
        }
        adjustPoint(q,x,y,P);
      }
      if(key[0]==='s')m.data[+key.slice(1)]=clamp(round(drag.statY(u.y)),-1e6,1e6);
      draw(true);
    }
    g.addEventListener('pointerdown',ev=>{
      const key=ev.target.getAttribute('data-ml-id');
      if(ev.button!==0||drag)return;
      if(!key&&type!=='number'&&!(type==='graph'&&m.probe))return;
      ev.preventDefault();ev.stopPropagation();stop();
      g.setPointerCapture(ev.pointerId);drag={pointerId:ev.pointerId,key:key||'probe',statY:c.statY};
      if(!key)dragTo(ev);
    });
    g.addEventListener('pointermove',dragTo);
    for(const evt of ['pointerup','pointercancel','lostpointercapture'])g.addEventListener(evt,e=>{if(drag?.pointerId===e.pointerId)drag=null;});
    g.addEventListener('keydown',ev=>{
      const key=ev.target.getAttribute('data-ml-id');
      if(!key||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.key))return;
      ev.preventDefault();ev.stopPropagation();stop();
      const dx=(ev.key==='ArrowRight')-(ev.key==='ArrowLeft'),dy=(ev.key==='ArrowUp')-(ev.key==='ArrowDown');
      const d=ev.shiftKey?1:.25;
      if(key==='probe')m.x=clamp(clean(m.x+d*(dx+dy)),m.xmin,m.xmax);
      if(key[0]==='s'){const i=+key.slice(1);m.data[i]=clamp(m.data[i]+dx+dy,-1e6,1e6);}
      if(/^p\d+$/.test(key)){
        const q=m.points[+key.slice(1)],p=c.P[q.name];
        if(q.mode==='free')adjustPoint(q,clamp(p.x+d*dx,m.xmin,m.xmax),clamp(p.y+d*dy,m.ymin,m.ymax),c.P);
        else {
          const step=q.mode==='circle'?15:q.mode==='bisect'?d:d/5;
          q.t=clean(num(q.t)+step*(dx+dy));if(q.mode==='segment')q.t=clamp(q.t,0,1);
        }
      }
      draw(true);
    });
    root.append(top,middle,bottom,controls,hidden);host.replaceChildren(root);
    draw();
    // Measure again after wrapping captions or a detached slide becomes visible.
    let observer;
    if(typeof ResizeObserver!=='undefined'){
      let lastW=0,lastH=0;
      observer=new ResizeObserver(([entry])=>{
        if(!root.isConnected)return;
        const {width,height}=entry.contentRect;
        if(abs(lastW-width)<2&&abs(lastH-height)<2)return;
        lastW=width;lastH=height;draw();
      });
      observer.observe(middle);
    }
    return ()=>{observer?.disconnect();stop();};
  }

  function edit(host,m,opts={}){
    hydrate(m);
    const T=tr(opts.lang),type=kind(m.type),root=$('div','config');
    const open=new Set(),linked=[];
    const syncFields=()=>{if(root.isConnected)linked.forEach(sync=>sync());else inspectors.delete(m);};
    inspectors.set(m,syncFields);
    let serial=0;
    function commit(structure=false){
      if(type==='quiz')m.selected=-1;
      if(type==='geometry')m.initial=copy(m.points);
      hydrate(m);
      if(structure)build();else syncFields();
      opts.onChange?.();
    }
    function group(parent,title,expanded=false,id=''){
      const d=$('details','section'),key=id||'s'+serial++;
      const header=$('summary','section-title',title);
      const box=$('div','fields');
      d.append(header,box);d.open=open.has(key)||expanded&&!open.has('!'+key);
      d.addEventListener('toggle',()=>{
        if(!d.isConnected)return;
        open.delete(d.open?'!'+key:key);open.add(d.open?key:'!'+key);
      });
      parent.append(d);return box;
    }
    const hint=(host,s)=>host.append($('p','hint',s));
    const row=h=>{const r=$('div','row');h.append(r);return r;};
    function field(parent,name,o,k,config={}){
      const {number,choices,check,after,rebuild,limit}=config;
      const a=$('label',check?'check':'field'),el=$(choices?'select':'input','field-input');
      if(choices){
        for(const [val,caption] of choices){
          const option=$('option','',caption);option.value=val;el.append(option);
        }
        el.value=o[k]??choices[0][0];
      }else if(check){el.type='checkbox';el.checked=!!o[k];}
      else{
        el.type=number?'number':'text';if(number)el.step='any';else el.maxLength=limit||240;
        el.value=o[k]??'';
      }
      el.setAttribute('aria-label',name);
      linked.push(()=>{
        if(document.activeElement===el)return;
        if(check)el.checked=!!o[k];
        else if(el.value!==String(o[k]??''))el.value=o[k]??'';
      });
      el.addEventListener('change',()=>{
        const old=o[k];
        if(number&&!finite(el.valueAsNumber)){el.value=old??0;return;}
        o[k]=check?el.checked:number?num(el.valueAsNumber):el.value.trim();
        if(after)after(old);
        commit(rebuild);
        if(!check&&el.isConnected)el.value=o[k]??'';
      });
      a.append($('span','field-title',name),el);parent.append(a);return el;
    }
    const number=(h,label,o,k)=>field(h,label,o,k,{number:true});
    const check=(h,label,o,k)=>field(h,label,o,k,{check:true});
    const select=(h,label,o,k,choices,after,rebuild=true)=>field(h,label,o,k,{choices,after,rebuild});
    const insert=(h,label,fn)=>h.append(button('＋ '+label,()=>{fn();commit(true);},'add'));
    const remove=(h,a,i)=>h.append(button(T('移除','Remove'),()=>{a.splice(i,1);commit(true);},'remove'));
    function swatch(h,o){
      const cl=$('div','colors');
      for(const [i,color] of palette.entries()){
        const b=button('',()=>{o.color=i;commit(true);},'swatch');
        b.style.background=color;b.setAttribute('aria-pressed',String(i===(o.color??0)));
        b.setAttribute('aria-label',T('色彩','Colour')+' '+(i+1));cl.append(b);
      }
      h.append(cl);
    }
    function discoverParameters(){
      const missing=[];
      for(const item of [m,...m.extra]){
        const raw=text(item.expr);
        try{parse(raw.replace(/^\s*(?:y|f\(\s*x\s*\))\s*=/,''));}catch{continue;}
        for(const name of raw.match(/[a-zA-Z][a-zA-Z_0-9]*/g)||[]){
          if(validName(name)&&!m.params.some(p=>p.name===name)&&!missing.includes(name))missing.push(name);
        }
      }
      return missing.slice(0,10-m.params.length);
    }
    function graphConfig(){
      const fn=group(root,T('函數圖像','Functions'),true);
      field(fn,'f(x) =',m,'expr',{after:old=>{
        if(old==='(x-h)^2-1'&&m.expr!==old){
          const base=defaults('graph');
          for(const k of ['marks','rules'])if(JSON.stringify(m[k])===JSON.stringify(base[k]))m[k]=[];
        }
      },rebuild:true});
      hint(fn,T('例：a*sin(x)+b。角度用弧度。','Try a*sin(x)+b. Angles in radians.')+'  ^  sqrt  abs  pi  e  ln  log₁₀ → log');
      check(fn,T('追蹤 x 值','Trace x'),m,'probe');
      m.extra.forEach((e,i)=>{
        const h=group(fn,T('比較曲線','Compare')+' '+(i+1),true);
        field(h,'y =',e,'expr',{rebuild:true});swatch(h,e);remove(h,m.extra,i);
      });
      if(m.extra.length<5)insert(fn,T('比較曲線','Compare graph'),()=>m.extra.push({expr:'x',color:(m.extra.length+1)%6}));
      const params=group(root,T('參數滑桿','Sliders'),true);
      const missing=discoverParameters();
      if(missing.length)insert(params,T('建立滑桿','Create sliders')+' · '+missing.join(', '),()=>{
        for(const name of missing){open.add('param'+m.params.length);m.params.push(param(name,1));}
      });
      m.params.forEach((p,i)=>{
        const h=group(params,text(p.name,16)+' = '+fmt(p.value),m.params.length===1,'param'+i);
        linked.push(()=>h.previousElementSibling.textContent=text(p.name,16)+' = '+fmt(p.value));
        const r=row(h);field(r,T('名稱','Name'),p,'name',{limit:16});number(r,T('數值','Value'),p,'value');
        const limits=row(h);number(limits,T('最小','Min'),p,'min');number(limits,T('最大','Max'),p,'max');number(limits,T('步長','Step'),p,'step');
        remove(h,m.params,i);
      });
      if(m.params.length<10)insert(params,T('參數','Parameter'),()=>{
        const name=[...'abcdhkmnpqrst'].find(k=>!m.params.some(p=>p.name===k));
        open.add('param'+m.params.length);
        m.params.push(param(name,1));
      });
      const marks=group(root,T('動態標記','Linked points'));
      hint(marks,T('以參數計算坐標，例如','Use expressions such as')+' (h, f(h))');
      m.marks.forEach((q,i)=>{
        const r=row(marks);field(r,T('點名','Point'),q,'label',{limit:12});field(r,'x',q,'x');field(r,'y',q,'y');check(marks,T('空心點','Open point'),q,'open');swatch(marks,q);remove(marks,m.marks,i);
      });
      if(m.marks.length<16)insert(marks,T('標記','Marker'),()=>m.marks.push({label:'P',x:'0',y:'f(0)',color:1}));
    }
    function geoConfig(){
      const pts=group(root,T('點與約束','Points & constraints'),true);
      check(pts,T('坐標網格','Coordinate grid'),m,'grid');
      check(pts,T('顯示量度','Measurements'),m,'measures');
      hint(pts,T('在圖中拖動實心圓點，或選取後按方向鍵。','Drag the handles or focus one and press the arrow keys.'));
      const modes=[['free',T('自由點','Free point')],['mid',T('中點','Midpoint')],['bisect',T('在垂直平分線上','On bisector')],['segment',T('在線段上','On segment')],['line',T('在直線上','On line')],['circle',T('在圓上','On circle')],['foot',T('垂足','Perpendicular foot')],['reflect',T('鏡射','Reflection')],['intersection',T('兩直線交點','Line intersection')],['formula',T('坐標公式','Coordinate formula')]];
      const all=m.points.map(p=>p.name);
      m.points.forEach((p,i)=>{
        const k=p.mode,others=all.filter(n=>n!==p.name);
        const h=group(pts,text(p.name,16)+' · '+(modes.find(e=>e[0]===k)?.[1]||'?'),false,'point'+i);
        field(h,T('點名','Name'),p,'name',{limit:16,rebuild:true,after:old=>{
          if(!validName(p.name)||others.includes(p.name)){p.name=old;return;}
          for(const o of m.points)for(const ref of ['a','b','c','d'])if(o[ref]===old)o[ref]=p.name;
          for(const sh of m.shapes)sh.refs=text(sh.refs).split(/[\s,，]+/).map(k=>k===old?p.name:k).join(' ');
        }});
        select(h,T('約束','Constraint'),p,'mode',modes,()=>{
          for(const [j,ref] of ['a','b','c','d'].entries())if(!others.includes(p[ref]))p[ref]=others[j]||'';
          p.t=p.mode==='circle'?90:p.mode==='bisect'?2:.5;p.fx??='0';p.fy??='0';
          p.x??=0;p.y??=0;
        });
        if(k==='free'){const r=row(h);number(r,'x',p,'x');number(r,'y',p,'y');}
        else if(k==='formula'){
          field(h,'x =',p,'fx');field(h,'y =',p,'fy');
          hint(h,T('以點名加坐標或兩點距離作運算。','Use point coordinates or distances.')+' (Ax+Bx)/2, AB');
        }else {
          const r=row(h),names=others.map(n=>[n,n]);
          if(!names.length)hint(h,T('先加入其他點','Add more points first'));
          select(r,k==='circle'?T('圓心','Centre'):'1',p,'a',names);
          select(r,k==='circle'?T('圓周點','Rim'):'2',p,'b',names);
          if(['foot','reflect','intersection'].includes(k))select(r,'3',p,'c',names);
          if(k==='intersection')select(r,'4',p,'d',names);
          if(['foot','reflect'].includes(k))hint(h,T('以 1、2 定義直線，從 3 作圖。','Use line 1–2 and point 3.'));
          if(['line','segment','circle','bisect'].includes(k))number(h,k==='circle'?T('角度 °','Angle °'):k==='bisect'?T('與中點的有向距離','Signed offset'):T('比例 t','Fraction t'),p,'t');
        }
        check(h,T('隱藏點','Hide point'),p,'hidden');remove(h,m.points,i);
      });
      if(m.points.length<32)insert(pts,T('加入點','Add point'),()=>{
        const name=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',...Array.from({length:32},(_,i)=>'P'+(i+1))].find(n=>!all.includes(n));
        const taken=Object.values(geometry(m).P);
        let x,y;
        for(let i=0;i<36;i++){
          x=clean(m.xmin+(m.xmax-m.xmin)*((i*5+3)%6+1)/7);
          y=clean(m.ymin+(m.ymax-m.ymin)*((floor(i/6)+3)%6+1)/7);
          if(taken.every(p=>hypot((p.x-x)/(m.xmax-m.xmin),(p.y-y)/(m.ymax-m.ymin))>.08))break;
        }
        open.add('point'+m.points.length);m.points.push(pt(name,round(x*100)/100,round(y*100)/100));
      });
      const shapes=group(root,T('作圖','Constructions'),true);
      const forms=[['segment',T('線段','Segment')],['line',T('直線','Line')],['ray',T('射線','Ray')],['vector',T('向量','Vector')],['perp',T('垂直平分線','Perp. bisector')],['polygon',T('多邊形','Polygon')],['circle',T('圓','Circle')]];
      m.shapes.forEach((s,i)=>{
        const h=group(shapes,(forms.find(o=>o[0]===s.kind)?.[1]||'?')+' · '+text(s.refs,48),false,'shape'+i);
        select(h,T('圖形','Shape'),s,'kind',forms);
        field(h,T('點名，以空格分隔','Space-separated points'),s,'refs');
        if(s.kind==='circle')hint(h,T('先圓心，後圓周點。','Centre first, then a point on the circle.'));
        check(h,T('虛線','Dashed'),s,'dashed');check(h,T('顯示首兩點距離','Show first distance'),s,'measure');
        swatch(h,s);remove(h,m.shapes,i);
      });
      if(m.shapes.length<48)insert(shapes,T('圖形','Shape'),()=>{
        open.add('shape'+m.shapes.length);m.shapes.push(edge('segment',all.slice(0,2).join(' '),0));
      });
      const reset=button(T('從空白圖板開始','Blank geometry board'),()=>{
        if(window.confirm(T('移除這幅圖的所有點及圖形？','Remove all points and shapes in this diagram?'))){
          m.points=[];m.shapes=[];m.grid=true;m.rules=[];commit(true);
        }
      },'remove');root.append(reset);
    }
    function ruleConfig(){
      const rules=group(root,T('條件與動畫','Triggers & animation'),!!m.rules.length,'rule-main');
      const vars=type==='quiz'?'choice, ok':type==='geometry'?'Ax, Ay, AB, PA':type==='number'?'x, a, b, c, bound, ok':type==='stats'?'n, mean, median, range, variance':type==='probability'?'p, n, hits, observed':'x, y, f(x), '+m.params.map(p=>text(p.name,16)).join(', ');
      hint(rules,T('可用變量','Variables')+' · '+vars+'.  <  <=  =  >=  >  &&  ||');
      const actions=[['message',T('顯示文字','Show message')],['reveal',T('揭示下一步','Reveal next step')]];
      if(['geometry','graph','number'].includes(type))actions.push(['axis',T('突出垂直線','Highlight x')]);
      if(['geometry','graph'].includes(type))actions.push(['horizontal',T('突出水平線','Highlight y')],['point',T('標示點','Highlight point')]);
      m.rules.forEach((r,i)=>{
        const h=group(rules,(i+1)+' · '+text(r.when,32),true,'rule'+i);
        field(h,T('條件成立時','When true'),r,'when');
        select(h,T('動作','Action'),r,'action',actions);
        if(['axis','point'].includes(r.action))field(h,'x =',r,'x');
        if(['horizontal','point'].includes(r.action))field(h,'y =',r,'y');
        field(h,'繁中',r,'zh');field(h,'English',r,'en');swatch(h,r);remove(h,m.rules,i);
      });
      if(m.rules.length<16)insert(rules,T('新增條件','Add condition'),()=>{
        const when=type==='quiz'?'ok=1':type==='geometry'?'AB>2':type==='number'?'x=bound':type==='stats'?'mean>median':type==='probability'?'n>=100':m.params.length?text(m.params[0].name)+'=0':'x=0';
        m.rules.push({when,action:'message',x:'0',y:'0',zh:'條件成立',en:'Condition met',color:2});
      });
    }
    function build(){
      serial=0;linked.length=0;root.replaceChildren();
      if(type==='quiz'){
        const h=group(root,T('選擇與回饋','Concept check'),true);
        field(h,T('問題','Prompt')+' · 繁中',m.prompt,'zh');field(h,T('問題','Prompt')+' · EN',m.prompt,'en');
        select(h,T('正確答案','Correct answer'),m,'correct',m.choices.map((_,i)=>[i,String.fromCharCode(65+i)]));
        m.choices.forEach((choice,i)=>{
          const d=group(h,String.fromCharCode(65+i)+' · '+T(text(choice.zh,24),text(choice.en,24)),false,'choice'+i);
          field(d,'繁中',choice,'zh');field(d,'English',choice,'en');
          field(d,'回饋',m.feedback[i],'zh');field(d,'Feedback',m.feedback[i],'en');
          if(m.choices.length>2)d.append(button(T('移除','Remove'),()=>{
            m.choices.splice(i,1);m.feedback.splice(i,1);if(m.correct>i)m.correct--;commit(true);
          },'remove'));
        });
        if(m.choices.length<8)insert(h,T('新增選項','Add option'),()=>{open.add('choice'+m.choices.length);m.choices.push({zh:'',en:''});});
      }
      if(type==='graph')graphConfig();
      if(type==='geometry')geoConfig();
      if(type==='number'){
        const h=group(root,T('不等式','Inequality')+'  ax+b ▢ c',true);
        const r=row(h);number(r,'a',m,'a');number(r,'b',m,'b');number(r,'c',m,'c');
        select(h,T('符號','Operator'),m,'op',Object.entries(opDisplay));
        check(h,T('顯示解集','Show solution'),m,'show');
      }
      if(type==='stats'){
        const h=group(root,T('數據','Dataset'),true),input=$('textarea','field-input');
        input.value=m.data.join(', ');input.rows=3;input.setAttribute('aria-label',T('數據','Dataset'));
        linked.push(()=>{if(document.activeElement!==input)input.value=m.data.join(', ');});
        input.addEventListener('change',()=>{
          const values=input.value.trim().split(/[\s,，、]+/).map(Number);
          if(!input.value.trim()||values.length>40||values.some(v=>!finite(v))){input.value=m.data.join(', ');return;}
          m.data=values;commit();
        });
        h.append(input);hint(h,T('最多 40 個數值，用逗號分隔。','Up to 40 comma-separated values.'));
        check(h,T('顯示統計值','Show statistics'),m,'show');
      }
      if(type==='probability'){
        const h=group(root,T('獨立重複試驗','Independent trials'),true);
        field(h,T('成功概率','Success probability'),m,'p',{number:true,after:()=>{m.n=m.hits=0;}});
        hint(h,T('改變概率會清除先前結果。','Changing p clears the previous trials.'));
      }
      if(['graph','geometry','number'].includes(type)){
        const h=group(root,T('坐標範圍','Plot range'));
        for(const axis of type==='number'?['x']:['x','y']){
          const r=row(h);number(r,axis+' min',m,axis+'min');number(r,axis+' max',m,axis+'max');
        }
      }
      ruleConfig();
    }
    host.replaceChildren(root);build();
  }
  window.MathLab=Object.freeze({
    create:(type,options={})=>hydrate({...copy(options),type}),
    types:()=>types.map(([type,zh,en])=>({type,zh,en})),
    render,edit
  });
})();

