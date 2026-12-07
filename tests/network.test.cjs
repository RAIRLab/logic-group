const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sizeFor, clusterLayout, coauthorEdges } = require('../assets/network.js');
const { speakerWeight, weightedSpeakerOrder } = require('../assets/portraits.js');
const roster = require('../_data/speakers.json');
const talks = require('../_data/talks.json');
const papers = require('../_data/coauthor_papers.json');
const speakers = roster.map(s => ({...s, count: talks.filter(t => t.speakers.includes(s.id)).length}));
test('every speaker appears once, in the correct cluster, without portrait overlap', () => {
  const layout = clusterLayout(speakers);
  const nodes = [...layout.nodes.values()];
  assert.equal(nodes.length, roster.length);
  assert.equal(layout.clusters.length, new Set(roster.map(s=>s.affiliation)).size);
  assert.equal(Math.max(...nodes.map(s=>s.r)),2*Math.min(...nodes.map(s=>s.r)));
  for(const n of nodes) {
    const c=layout.clusters.find(c=>c.affiliation===n.affiliation);
    assert(c.members.some(s=>s.id===n.id));
    assert(n.x-n.r>=c.x&&n.x+n.r<=c.x+c.width);
    assert(n.y-n.r>=c.y&&n.y+n.r<=c.y+c.height);
  }
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)assert(Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y)>nodes[i].r+nodes[j].r);
});
test('diameters vary monotonically by talk count and never exceed twice the smallest',()=>{
  assert.equal(sizeFor(0,0,20),30);
  assert.equal(sizeFor(10,0,20),45);
  assert.equal(sizeFor(20,0,20),60);
  assert.equal(sizeFor(5,5,5),42);
});
test('only verified shared papers form edges; duplicate paper records are deduplicated',()=>{
  const ids = new Set(roster.map(s=>s.id));
  assert.equal(new Set(papers.map(p=>p.doi)).size,papers.length);
  for(const p of papers) {
    assert(p.doi.startsWith('10.'));
    assert(p.title);
    assert(p.speakers.length>=2);
    assert(p.speakers.every(id=>ids.has(id)));
  }
  const edges=coauthorEdges(papers,ids);
  assert.equal(edges.length,40);
  assert.equal(new Set(edges.flatMap(e=>[e.a,e.b])).size,20);
  assert(edges.every(e=>e.a!==e.b&&e.papers.every(p=>p.speakers.includes(e.a)&&p.speakers.includes(e.b))));
  assert.deepEqual(coauthorEdges([...papers,...papers],ids),edges);
});
test('secondary grid favors professors and frequent speakers without excluding M.S. students',()=>{
  assert.equal(speakerWeight(2,'Professor of Philosophy'),7.5);
  assert.equal(speakerWeight(2,'M.S. Student in Mathematics'),1.35);
  const card=(id,role,talkCount)=>({id,dataset:{role,talkCount}});
  const cards=[card('regular','Researcher',1),card('prof','Assistant Professor',1),card('ms','M.S. Student',1),card('frequent','Researcher',5)];
  assert.deepEqual(weightedSpeakerOrder(cards,()=>.5).map(x=>x.id),['frequent','prof','regular','ms']);
});
