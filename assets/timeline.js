/* An objective timeline of recorded seminar appearances. */
(function(){
  'use strict';
  function dateValue(date){return Date.parse(date+'T00:00:00Z');}
  function buildTimeline(speakers,talks){
    const records=new Map(speakers.map(s=>[s.id,{...s,talks:[]}]));
    const events=talks.filter(t=>Number.isFinite(dateValue(t.date))).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title));
    for(const event of events)for(const id of new Set(event.speakers||[]))if(records.has(id))records.get(id).talks.push(event);
    const rows=[...records.values()].map(s=>({...s,first:s.talks[0]||null,last:s.talks.at(-1)||null,count:s.talks.length}))
      .sort((a,b)=>(a.first?.date||'9999').localeCompare(b.first?.date||'9999')||a.name.localeCompare(b.name));
    const dates=events.map(e=>e.date);
    const firstYear=dates.length?Number(dates[0].slice(0,4)):new Date().getUTCFullYear(),lastYear=dates.length?Number(dates.at(-1).slice(0,4)):firstYear;
    const start=Date.UTC(firstYear,0,1),end=Date.UTC(lastYear+1,0,1);
    const years=Array.from({length:lastYear-firstYear+1},(_,i)=>firstYear+i);
    const cohorts=new Map();
    for(const row of rows){const year=row.first?Number(row.first.date.slice(0,4)):'Unrecorded';if(!cohorts.has(year))cohorts.set(year,[]);cohorts.get(year).push(row);}
    return {rows,years,cohorts,start,end,total:events.length,firstYear,lastYear};
  }
  function timePosition(date,model){return Math.max(0,Math.min(100,100*(dateValue(date)-model.start)/(model.end-model.start)));}
  function portraitDiameter(count,min,max){return max===min?48:32+32*(count-min)/(max-min);}
  function dateLabel(date){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(dateValue(date)));}
  function element(tag,className='',text=null){const el=document.createElement(tag); if(className)el.className=className;if(text!==null)el.textContent=text;return el;}
  function init(){
    const section=document.getElementById('speaker-timeline'),grid=document.querySelector('.speaker-grid'),chart=document.getElementById('timeline-chart');
    if(!section||!grid||!chart)return;
    const cards=[...grid.children];
    const speakers=cards.map(card=>({id:card.id,name:card.querySelector('h2').textContent.trim(),affiliation:card.dataset.affiliation,card,photo:card.querySelector('img').getAttribute('src'),fallback:card.querySelector('img').dataset.fallback}));
    const talks=JSON.parse(document.getElementById('timeline-talks').textContent||'[]')||[];
    const model=buildTimeline(speakers,talks),max=Math.max(1,...model.rows.map(s=>s.count)),min=Math.min(...model.rows.map(s=>s.count));
    const stats=document.getElementById('timeline-stats');
    for(const [value,label] of [[model.rows.length,'speakers'],[model.total,'talks'],[model.lastYear-model.firstYear+1,'years']]){
      const item=element('div','timeline-stat');item.append(element('strong','',String(value)),element('span','',label));stats.append(item);
    }
    const cohortNav=document.getElementById('timeline-cohorts');
    const title=section.querySelector('h2');
    title.textContent=model.firstYear+'–'+model.lastYear+' · The Logic Group over time';
    const toggler=document.getElementById('timeline-show-talks');
    toggler.addEventListener('change',()=>section.classList.toggle('timeline-first-only',!toggler.checked));
    const axis=element('div','timeline-axis');axis.append(element('div','timeline-axis-label','First appearance'));
    const axisTrack=element('div','timeline-track timeline-axis-track'),axisScale=element('div','timeline-scale');
    for(const year of model.years){const tick=element('div','timeline-year-tick',String(year));tick.style.left=timePosition(year+'-01-01',model)+'%';axisScale.append(tick);}
    axisTrack.append(axisScale);axis.append(axisTrack);chart.append(axis);
    let active=null;
    function chooseSpeaker(s,row,details,event){
      if(active&&active.row!==row){active.row.classList.remove('timeline-selected');active.details.hidden=true;active.button.setAttribute('aria-expanded','false');}
      const button=row.querySelector('.timeline-speaker-button');
      if(active?.row===row&&!event&&!details.hidden){row.classList.remove('timeline-selected');details.hidden=true;button.setAttribute('aria-expanded','false');active=null;return;}
      row.classList.add('timeline-selected');details.hidden=false;button.setAttribute('aria-expanded','true');active={row,details,button};
      details.replaceChildren();
      const selected=event||s.first;
      const head=element('div','timeline-detail-head');
      head.append(element('h3','',s.name),element('p','',s.card.dataset.role+' · '+s.affiliation));
      details.append(head);
      if(selected){
        const record=element('div','timeline-detail-talk');
        record.append(element('span','timeline-detail-date',dateLabel(selected.date)),element('strong','',selected.title));
        if(selected.url){const material=element('a','','Talk materials');material.href=selected.url;record.append(material);}
        details.append(record);
      }
      const links=element('div','timeline-detail-links');links.append(s.card.querySelector('.speaker-talks').cloneNode(true),s.card.querySelector('.profiles').cloneNode(true));details.append(links);
    }
    for(const [year,rows] of model.cohorts){
      const cohort=element('section','timeline-cohort');cohort.id='timeline-cohort-'+year;
      const header=element('div','timeline-cohort-heading');
      header.append(element('h3','',String(year)),element('span','',rows.length+' first appearance'+(rows.length===1?'':'s')));
      cohort.append(header);
      const anchor=element('a','',String(year)+' · '+rows.length);anchor.href='#'+cohort.id;cohortNav.append(anchor);
      for(const s of rows){
        const block=element('div','timeline-block');block.id='timeline-speaker-'+s.id;
        const row=element('div','timeline-row'),info=element('div','timeline-person');
        const name=element('button','timeline-speaker-button',s.name);name.type='button';name.setAttribute('aria-expanded','false');
        const meta=element('span','timeline-person-meta',s.first?dateLabel(s.first.date):'No recorded talk');
        const count=element('span','timeline-count',s.count+' talk'+(s.count===1?'':'s'));
        info.append(name,meta,count);row.append(info);
        const track=element('div','timeline-track'),scale=element('div','timeline-scale');
        for(const y of model.years){const rule=element('span','timeline-year-rule');rule.style.left=timePosition(y+'-01-01',model)+'%';scale.append(rule);}
        if(s.first){
          const first=timePosition(s.first.date,model),last=timePosition(s.last.date,model);
          const baseline=element('div','timeline-activity');baseline.style.left=first+'%';baseline.style.width=Math.max(0,last-first)+'%';scale.append(baseline);
          const position=element('div','timeline-portrait-anchor');position.style.left=first+'%';
          const portrait=element('button','timeline-portrait');portrait.type='button';const diameter=portraitDiameter(s.count,min,max);
          portrait.style.setProperty('--diameter',diameter+'px');
          const img=element('img');img.src=s.photo;img.alt='';img.loading='lazy';img.addEventListener('error',()=>{if(img.getAttribute('src')!==s.fallback)img.src=s.fallback;});
          portrait.setAttribute('aria-label',s.name+', first talk '+dateLabel(s.first.date)+', '+s.count+' recorded talks');
          portrait.title=s.first.title;portrait.append(img);position.append(portrait);scale.append(position);
          // Dots on a separate baseline keep even very closely spaced talks visible.
          const byDate=new Map();for(const talk of s.talks){if(!byDate.has(talk.date))byDate.set(talk.date,[]);byDate.get(talk.date).push(talk);}
          for(const [date,events] of byDate){
            const dot=element('button','timeline-event'+(date===s.first.date?' timeline-event-first':''));dot.type='button';
            dot.style.left=timePosition(date,model)+'%';dot.title=events.map(t=>t.title).join('; ');
            dot.setAttribute('aria-label',dateLabel(date)+': '+events.map(t=>t.title).join('; '));
            if(events.length>1)dot.dataset.count=String(events.length);
            dot.addEventListener('click',()=>chooseSpeaker(s,row,details,events[0]));scale.append(dot);
          }
          portrait.addEventListener('click',()=>chooseSpeaker(s,row,details,s.first));
        }
        track.append(scale);row.append(track);block.append(row);
        const details=element('div','timeline-details');details.hidden=true;block.append(details);
        name.addEventListener('click',()=>chooseSpeaker(s,row,details,null));
        cohort.append(block);
      }
      chart.append(cohort);
    }
    function selectHash(){
      const id=location.hash.slice(1),row=model.rows.find(s=>s.id===id);if(!row||section.hidden)return;
      const block=document.getElementById('timeline-speaker-'+id);
      if(block){chooseSpeaker(row,block.querySelector('.timeline-row'),block.querySelector('.timeline-details'),row.first);block.scrollIntoView({block:'center'});}
    }
    window.addEventListener('hashchange',selectHash);
    if(location.hash)requestAnimationFrame(selectHash);
  }
  if(typeof module!=='undefined')module.exports={buildTimeline,timePosition,portraitDiameter,dateValue,dateLabel};
  if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',init,{once:true});
})();
