const {test}=require('node:test');
const assert=require('node:assert/strict');
const {buildTimeline,timePosition,portraitDiameter,dateLabel}=require('../assets/timeline.js');
const speakers=require('../_data/speakers.json'), talks=require('../_data/talks.json');
test('all 26 speakers are sorted by first actual archived talk',()=>{
  const m=buildTimeline(speakers,talks);
  assert.equal(m.rows.length,26);
  assert.equal(m.rows[0].id,'brandon-rozek');
  assert.equal(m.rows[0].first.date,'2022-05-11');
  assert.equal(m.rows.at(-1).id,'jacob-coleman');
  assert.equal(m.rows.at(-1).first.date,'2026-10-14');
  assert.equal(m.total,81);
  assert.deepEqual([...m.cohorts].map(([year,rows])=>[year,rows.length]),[[2022,7],[2023,5],[2024,5],[2025,5],[2026,4]]);
  for(const row of m.rows){
    const matching=talks.filter(t=>t.speakers.includes(row.id)).sort((a,b)=>a.date.localeCompare(b.date));
    assert.equal(row.count,matching.length);
    assert.equal(row.first.date,matching[0].date);
  }
});
test('real-time positions preserve chronology; portraits are capped at exactly 2:1 diameter',()=>{
  const m=buildTimeline(speakers,talks);
  assert.equal(timePosition('2022-01-01',m),0);
  assert.equal(timePosition('2027-01-01',m),100);
  assert(timePosition('2024-06-01',m)>timePosition('2024-02-01',m));
  assert.equal(portraitDiameter(21,1,21),2*portraitDiameter(1,1,21));
  assert.equal(dateLabel('2022-05-11'),'May 11, 2022');
});
test('co-presenters receive the same date and missing archive entries stay explicitly unrecorded',()=>{
  const ss=[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}];
  const m=buildTimeline(ss,[{date:'2024-01-01',title:'Seminar',speakers:['a','b','b']}]);
  assert.equal(m.rows[0].count,1);assert.equal(m.rows[1].count,1);assert.equal(m.rows[2].first,null);
  assert(m.cohorts.has('Unrecorded'));assert.equal(m.total,1);
});
