const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const stations=[
 ['8726724','Clearwater Beach',27.9783,-82.8317],['8726809','Honeymoon Island',28.0617,-82.8133],['8727520','Cedar Key',29.135,-83.0317],['8726520','St Petersburg',27.7606,-82.6269],['8726384','Port Manatee',27.6383,-82.5617],['8726607','Old Port Tampa',27.8578,-82.5528],['8723170','Miami Beach',25.7907,-80.1295]
].map(([id,name,lat,lng])=>({id,name,lat,lng,state:'FL',type:id==='8726809'?'S':'R'}));
function makeNode(){return {textContent:'',innerHTML:'',value:'',clientWidth:390,hidden:false,dataset:{},events:{},classList:{toggle(){}},setAttribute(){},querySelector(){return makeNode()},addEventListener(e,f){this.events[e]=f;}};}
async function run(lat,lng,mode){
 const nodes={},storage=new Map(),now=Date.now(),stamp=t=>new Date(t).toISOString().slice(0,16).replace('T',' ');
 const get=id=>nodes[id]??(nodes[id]=makeNode());
 const document={getElementById:get,querySelectorAll:()=>[],addEventListener(){},hidden:false};
 const ctx=vm.createContext({document,URL,URLSearchParams,Date,Intl,AbortController,setTimeout,clearTimeout,setInterval:()=>0,location:{search:'?lat='+lat+'&lng='+lng},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(){},fetch:async url=>{
  let data;const u=new URL(url),p=u.searchParams;
  if(u.pathname.endsWith('stations.json'))data={stations:stations.filter(s=>p.get('type')!=='waterlevels'||s.id!=='8726809')};
  else if(p.get('product')==='water_level')data={data:[{t:stamp(now-(mode==='stale'?100:1)*60000),v:mode==='extreme'?'5':'1.6',q:'p',f:'0,0,0,0'}]};
  else {const period=p.get('interval')==='6'?6:360,start=now-2*86400000;
   data={predictions:Array.from({length:4*1440/period},(_,i)=>({t:stamp(start+i*period*60000),v:'1.0',type:i%2?'L':'H'}))};}
  return {ok:true,json:async()=>data};
 }});ctx.window=ctx;
 scripts.forEach(s=>vm.runInContext(s,ctx));
 await new Promise(r=>setTimeout(r,70));
 return nodes;
}
(async()=>{
 const n=await run(28.0618,-82.8135,'normal');
 console.log('Honeymoon',n.currentMethod.textContent,n.residualNow.textContent,n.estimatedNow.textContent,n.error.textContent);
 assert.match(n.currentMethod.textContent,/Clearwater-linked/);assert.equal(n.residualNow.textContent,'+0.60 ft');assert.equal(n.estimatedNow.textContent,'1.60 ft');assert.match(n.chartWrap.innerHTML,/<svg/);assert.match(n.tideRows.innerHTML,/<tr>/);
 const x=await run(28.0618,-82.8135,'extreme');assert.match(x.currentMethod.textContent,/Large water-level/);assert.equal(x.residualNow.textContent,'No live correction');
 const y=await run(28.0618,-82.8135,'stale');assert.match(y.currentMethod.textContent,/No fresh eligible/);assert.equal(y.residualNow.textContent,'No live correction');
 const m=await run(25.7907,-80.1295,'normal');assert.match(m.currentMethod.textContent,/unvalidated shoreline/);assert.equal(m.residualNow.textContent,'+0.56 ft');
 console.log('PASS actual inline HTML entry scripts: mocked NOAA startup/render, Honeymoon, stale/extreme fallback, Miami V2');
})().catch(e=>{console.error(e);process.exitCode=1});
