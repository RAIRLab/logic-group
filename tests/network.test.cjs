const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sizeFor, coauthorEdges, affiliationEdges, combinedEdges,paperWeight,createSimulation,stepSimulation,resizeSimulation}=require('../assets/network.js');
const {speakerWeight,weightedSpeakerOrder}=require('../assets/portraits.js');
const roster=require('../_data/speakers.json'),talks=require('../_data/talks.json'),papers=require('../_data/coauthor_papers.json'),history=require('../_data/affiliation_history.json'),connections=require('../_data/speaker_connections.json');
const speakers=roster.map(s=>({...s,count:talks.filter(t=>t.speakers.includes(s.id)).length})),ids=new Set(speakers.map(s=>s.id)),edges=combinedEdges(papers,speakers,history,connections);
function check(sim){
  assert.equal(sim.points.length,roster.length);
  assert.equal(sim.nodes.size,roster.length);
  assert.equal(Math.max(...sim.points.map(n=>n.r)),1.5*Math.min(...sim.points.map(n=>n.r)));
  for(const n of sim.points){
    assert(Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.vx)&&Number.isFinite(n.vy));
    assert(n.x-n.r>=0&&n.x+n.r<=sim.width&&n.y-n.r>=0&&n.y+n.r<=sim.height);
    assert(!('c' in n),'no affiliation cluster anchor');
  }
  for(let i=0;i<sim.points.length;i++)for(let j=i+1;j<sim.points.length;j++){const a=sim.points[i],b=sim.points[j];assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1);}
}
test('ungrouped live graph stays bounded, moves and avoids overlaps at desktop and mobile sizes',()=>{
  for(const a of [.5,1.5,2.3]){
    const sim=createSimulation(speakers,edges,a);
    for(let i=0;i<180;i++)stepSimulation(sim,{ambient:false});check(sim);
    const pos=sim.points.map(n=>[n.x,n.y]);
    for(let i=0;i<600;i++)stepSimulation(sim,{affiliations:i>300,ambient:true});
    check(sim);assert(sim.points.some((n,i)=>Math.hypot(n.x-pos[i][0],n.y-pos[i][1])>.1));
  }
});
test('node drag pins the node and release resumes physics; resize fits all portraits',()=>{
  const sim=createSimulation(speakers,edges,1.5);const n=sim.points[0];n.pinned=true;const [px,py]=[n.x,n.y];
  for(let i=0;i<30;i++)stepSimulation(sim);
  assert.equal(n.x,px);assert.equal(n.y,py);n.pinned=false;n.vx=5;stepSimulation(sim);assert.notEqual(n.x,px);
  resizeSimulation(sim,.55);for(let i=0;i<200;i++)stepSimulation(sim);check(sim);
});
test('diameters are linear and max exactly 1.5 times min',()=>{assert.equal(sizeFor(1,1,21),29);assert.equal(sizeFor(11,1,21),36.25);assert.equal(sizeFor(21,1,21),43.5);});
test('verified paper edges remain weighted by number of distinct papers',()=>{
  const es=coauthorEdges(papers,ids);assert.equal(es.length,40);
  assert.equal(new Set(es.flatMap(e=>[e.a,e.b])).size,20);
  assert.deepEqual(coauthorEdges([...papers,...papers],ids),es);
  assert(es.every(e=>e.papers.every(p=>p.speakers.includes(e.a)&&p.speakers.includes(e.b))));
  const strongest=es.sort((a,b)=>b.papers.length-a.papers.length)[0];assert(paperWeight(strongest)>paperWeight(es.at(-1)));
});
test('shared institutions are optional, inverse-frequency weighted links, not cluster assignments',()=>{
  const es=affiliationEdges(speakers,history),link=(a,b)=>es.find(e=>[e.a,e.b].includes(a)&&[e.a,e.b].includes(b));
  assert(link('james-oswald','armin-karic').institutions.includes('University at Albany, SUNY'));
  assert(link('brandon-rozek','melvin-fitting').institutions.includes('Rensselaer Polytechnic Institute'));
  assert(link('thomas-ferguson','bradley-allen').institutions.includes('University of Amsterdam'));
  assert(link('thomas-ferguson','bradley-allen').affiliationWeight>link('brandon-rozek','melvin-fitting').affiliationWeight);
  assert.equal(edges.filter(e=>e.papers.length).length,40);
  assert.equal(new Set(edges.map(e=>[e.a,e.b].sort().join('|'))).size,edges.length);
});
test('secondary grid weighting remains intact',()=>{
  assert.equal(speakerWeight(2,'Professor of Philosophy'),7.5);
  assert.equal(speakerWeight(2,'M.S. Student in Mathematics'),1.35);
  const card=(id,role,talkCount)=>({id,dataset:{role,talkCount}});
  const cards=[card('regular','Researcher',1),card('prof','Assistant Professor',1),card('ms','M.S. Student',1),card('frequent','Researcher',5)];
  assert.deepEqual(weightedSpeakerOrder(cards,()=>.5).map(x=>x.id),['frequent','prof','regular','ms']);
});

test('all seven requested connections are present by default and do not invent coauthorship',()=>{
  assert.equal(connections.length,7);
  assert.equal(edges.filter(e=>e.curated).length,7);
  for(const c of connections){const e=edges.find(e=>[e.a,e.b].includes(c.a)&&[e.a,e.b].includes(c.b));assert(e.curated);assert.equal(e.papers.length,0);}
  const visible=edges.filter(e=>e.papers.length||e.curated);
  assert.equal(visible.length,47);
  assert.equal(new Set(visible.flatMap(e=>[e.a,e.b])).size,26);
});

test('idle motion stays within a gentle two-unit drift without altering physics positions',()=>{
  const {ambientPosition}=require('../assets/network.js');
  const sim=createSimulation(speakers,edges,1.5);
  for(let i=0;i<500;i++)stepSimulation(sim,{ambient:false});
  const node=sim.points[0],original=[node.x,node.y],first=ambientPosition(node,0);
  for(let t=0;t<1200;t++){
    const p=ambientPosition(node,t);
    assert(Math.abs(p.x-node.x)<=2.000001);
    assert(Math.abs(p.y-node.y)<=2.000001);
    assert.deepEqual([node.x,node.y],original);
  }
  assert.notDeepEqual(ambientPosition(node,120),first);
  assert.deepEqual(ambientPosition(node,120,false),{x:node.x,y:node.y});
  node.pinned=true;
  assert.deepEqual(ambientPosition(node,120),{x:node.x,y:node.y});
});
