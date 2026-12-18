const { chromium } = require('playwright-core');
const fs=require('fs'),path=require('path');const NM=path.join(__dirname,'node_modules');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:1440,height:860}});const errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 for(const [pat,f] of [['**/three.min.js','/three/build/three.min.js'],['**/OrbitControls.js','/three/examples/js/controls/OrbitControls.js'],['**/RoomEnvironment.js','/three/examples/js/environments/RoomEnvironment.js']])
  await p.route(pat,r=>r.fulfill({body:fs.readFileSync(NM+f),contentType:'application/javascript'}));
 await p.goto('file:///home/claude/bto_planner/index.html');await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{
  const P=window.planner,out={};
  // starter items overlapping any wall rect?
  function ov(it){const t=it.rot*Math.PI/180,c=Math.cos(t),s=Math.sin(t),hw=it.w/2-5,hd=it.d/2-5;const cs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>[it.x+q[0]*hw*c+q[1]*hd*s,it.y-q[0]*hw*s+q[1]*hd*c]);
   const xs=cs.map(a=>a[0]),ys=cs.map(a=>a[1]);let n=0;P.COLS.forEach(r=>{ if(Math.min(...xs)<r[2]&&Math.max(...xs)>r[0]&&Math.min(...ys)<r[3]&&Math.max(...ys)>r[1])n++;});return n;}
  out.starterBad=P.items.filter(i=>ov(i)>0).map(i=>i.cat+'@'+Math.round(i.x)+','+Math.round(i.y));
  // push a bed through the north wall
  const it=P.addItem('beds',4350,850,90);P.moveItem(it,4350,-1500);out.north=[it.x,it.y];
  const it2=P.addItem('coffee',10300,2300,0);P.moveItem(it2,15000,2300);out.east=[it2.x,it2.y];
  const it3=P.addItem('sofa3',6700,800,0);P.moveItem(it3,6700,5000);out.through=[it3.x,it3.y];
  P.items.forEach(i=>{});out.count=P.items.length;
  return out;});
 console.log(JSON.stringify(r),errs);await b.close();})();
