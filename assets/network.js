/* Affiliation clusters and verified shared-paper edges. No external runtime dependencies. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const WIDTH=1320, HEIGHT=900, GOLDEN=Math.PI*(3-Math.sqrt(5));
  function sizeFor(count, min, max) {
    return max === min ? 42 : 30 + 30 * (count - min) / (max - min);
  }
  function canonicalInstitution(name) {
    return ({
      'Institute of Computer Science, Czech Academy of Sciences':'Czech Academy of Sciences',
      'CUNY Graduate Center':'City University of New York'
    })[name] || name;
  }
  function institutions(speaker, history={}) {
    return new Set([speaker.affiliation,...(history[speaker.id]||[]).map(h=>h.institution)].filter(Boolean).map(canonicalInstitution));
  }
  function affiliationEdges(speakers, history={}) {
    const records=speakers.map(s=>({id:s.id, affiliations:institutions(s,history)})), edges=[];
    for(let i=0;i<records.length;i++) for(let j=i+1;j<records.length;j++) {
      const a=records[i],b=records[j],shared=[...a.affiliations].filter(x=>b.affiliations.has(x)).sort();
      if(shared.length) edges.push({a:a.id,b:b.id,institutions:shared});
    }
    return edges;
  }
  function combinedEdges(papers,speakers,history={}) {
    const ids=new Set(speakers.map(s=>s.id)), map=new Map();
    function add(e) {
      const [a,b]=[e.a,e.b].sort(),key=a+'|'+b;
      const prev=map.get(key)||{a,b,papers:[],institutions:[]};
      map.set(key,{...prev,...e,a,b});
    }
    for(const e of coauthorEdges(papers,ids))add(e);
    for(const e of affiliationEdges(speakers,history))add(e);
    return [...map.values()];
  }
  function clusterLayout(speakers, history={}, edges=[]) {
    if(!speakers.length)return {clusters:[],nodes:new Map(),width:WIDTH,height:HEIGHT};
    const frequency=new Map(), affiliations=new Map();
    for(const s of speakers) {
      const inst=institutions(s,history); affiliations.set(s.id,inst);
      for(const name of inst)frequency.set(name,(frequency.get(name)||0)+1);
    }
    const groups=new Map();
    for(const s of speakers) {
      const current=canonicalInstitution(s.affiliation);
      // Let an alumni connection pull a singleton into the largest institutional community.
      const rank=[...affiliations.get(s.id)].sort((a,b)=>(frequency.get(b)||0)-(frequency.get(a)||0)||(a===current?-1:b===current?1:a.localeCompare(b)));
      const key=rank[0]||current||'Other';
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(s);
    }
    const clusters=Array.from(groups,([affiliation,members])=>({affiliation,members})).sort((a,b)=>b.members.length-a.members.length||a.affiliation.localeCompare(b.affiliation));
    const min=Math.min(...speakers.map(s=>s.count)),max=Math.max(...speakers.map(s=>s.count));
    const nodes=new Map(),center={x:WIDTH/2,y:HEIGHT/2};
    const outer=clusters.length-1;
    for(const [k,c] of clusters.entries()) {
      const theta=-Math.PI/2+(k-1)*2*Math.PI/Math.max(1,outer)+.19;
      c.cx=k===0?center.x:center.x+Math.cos(theta)*465;
      c.cy=k===0?center.y:center.y+Math.sin(theta)*325;
      c.members.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
      c.members.forEach((s,i)=>{
        const r=sizeFor(s.count,min,max),theta=GOLDEN*i+k*.51,rad=78*Math.sqrt(i);
        nodes.set(s.id,{...s,x:c.cx+Math.cos(theta)*rad,y:c.cy+Math.sin(theta)*rad,r,c,vx:0,vy:0});
      });
    }
    const points=[...nodes.values()];
    const degree=new Map(points.map(n=>[n.id,0]));
    for(const e of edges)if(nodes.has(e.a)&&nodes.has(e.b)){
      degree.set(e.a,degree.get(e.a)+1);degree.set(e.b,degree.get(e.b)+1);
    }
    const clamp=n=>{
      n.x=Math.max(n.r+26,Math.min(WIDTH-n.r-26,n.x));
      n.y=Math.max(n.r+38,Math.min(HEIGHT-n.r-54,n.y));
    };
    // A deterministic, continuous force layout: repulsion, collisions, institutional
    // cluster gravity and attraction along coauthor / historical affiliation springs.
    for(let step=0;step<420;step++) {
      const alpha=Math.max(.08,1-step/450);
      for(const n of points) {
        n.vx+=.029*(n.c.cx-n.x)*alpha;
        n.vy+=.029*(n.c.cy-n.y)*alpha;
      }
      for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++) {
        const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.01,Math.hypot(dx,dy)), ux=d===.01?Math.cos(i+j):dx/d,uy=d===.01?Math.sin(i+j):dy/d;
        const gap=a.r+b.r+33;
        const force=(14000/(d*d+100)+Math.max(0,gap-d)*.24)*alpha;
        a.vx-=ux*force;a.vy-=uy*force;b.vx+=ux*force;b.vy+=uy*force;
      }
      for(const e of edges) {
        const a=nodes.get(e.a),b=nodes.get(e.b); if(!a||!b)continue;
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy));
        const paper=e.papers?.length>0, target=a.r+b.r+(paper?72:95);
        const spring=(paper?.023:.007)*(d-target)*alpha/Math.sqrt(Math.max(1,Math.min(degree.get(a.id),degree.get(b.id))));
        a.vx+=dx/d*spring;a.vy+=dy/d*spring;b.vx-=dx/d*spring;b.vy-=dy/d*spring;
      }
      for(const n of points){n.vx*=.72;n.vy*=.72;n.x+=n.vx;n.y+=n.vy;clamp(n);}
    }
    // Final collision passes maintain space for the portraits and their labels.
    for(let pass=0;pass<100;pass++)for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),gap=a.r+b.r+30;
      if(d>=gap)continue;
      const ux=d>0?dx/d:Math.cos(i+j),uy=d>0?dy/d:Math.sin(i+j),push=(gap-d)/2+.01;
      a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push;clamp(a);clamp(b);
    }
    return {clusters,nodes,width:WIDTH,height:HEIGHT};
  }
  function hullFor(points) {
    const samples=points.flatMap(p=>Array.from({length:12},(_,i)=>{
      const angle=i*Math.PI/6,r=p.r+27;return {x:p.x+Math.cos(angle)*r,y:p.y+Math.sin(angle)*r};
    })).sort((a,b)=>a.x-b.x||a.y-b.y);
    if(samples.length<3)return [];
    const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
    const half=arr=>{
      const result=[];for(const p of arr){while(result.length>=2&&cross(result.at(-2),result.at(-1),p)<=0)result.pop();result.push(p);}return result;
    };
    const lower=half(samples),upper=half([...samples].reverse());return lower.slice(0,-1).concat(upper.slice(0,-1));
  }
  function coauthorEdges(papers, validIds) {
    const edges = new Map();
    for (const paper of papers) {
      const ids = [...new Set(paper.speakers)].filter(id=>validIds.has(id)).sort();
      for(let i=0;i<ids.length;i++) for(let j=i+1;j<ids.length;j++) {
        const a=ids[i],b=ids[j], key=a+'|'+b;
        if(!edges.has(key)) edges.set(key,{a,b,papers:[]});
        if(!edges.get(key).papers.some(p=>p.doi===paper.doi)) edges.get(key).papers.push(paper);
      }
    }
    return [...edges.values()];
  }
  function el(tag,attrs={},content=null) {
    const node=document.createElementNS(NS,tag);
    for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,String(value));
    if(content!==null) node.textContent=content;
    return node;
  }
  function lines(text,max) {
    const result=[]; let line='';
    for(const word of text.split(/\s+/)) {
      if(line && (line+' '+word).length>max){result.push(line);line=word;}
      else line+=(line?' ':'')+word;
    }
    if(line)result.push(line);
    return result;
  }
  function label(parent,text,x,y,max,className) {
    const t=el('text',{x,y,'text-anchor':'middle',class:className});
    for(const [i,line] of lines(text,max).entries()) t.append(el('tspan',{x,dy:i?13:0},line));
    parent.append(t);
  }
  function init() {
    const grid=document.querySelector('.speaker-grid'), network=document.querySelector('.speaker-network');
    const svg=document.getElementById('network-svg'), detail=document.getElementById('network-detail');
    const switcher=document.querySelector('.speaker-view-switch'), reset=document.getElementById('network-reset'), toggle=document.getElementById('network-affiliations');
    if(!grid||!network||!svg||!switcher)return;
    const speakers=Array.from(grid.children,card=>({
      id:card.id,card,name:card.querySelector('h2').textContent.trim(),
      count:Number(card.dataset.talkCount)||0,role:card.dataset.role,affiliation:card.dataset.affiliation,
      photo:card.querySelector('img').getAttribute('src'),fallback:card.querySelector('img').dataset.fallback
    }));
    if(!speakers.length)return;
    const papers=JSON.parse(document.getElementById('coauthor-papers').textContent||'[]')||[];
    const history=JSON.parse(document.getElementById('affiliation-history').textContent||'{}')||{};
    const edges=combinedEdges(papers,speakers,history), layout=clusterLayout(speakers,history,edges);
    const defs=el('defs'), hulls=el('g',{class:'network-clusters'}), links=el('g',{class:'network-edges'}), portraits=el('g',{class:'network-nodes'});
    svg.setAttribute('viewBox',`0 0 ${layout.width} ${layout.height}`);
    svg.append(defs,hulls,links,portraits);
    const clusterElements=new Map();
    for(const c of layout.clusters) {
      if(c.members.length<2)continue;
      const path=el('path',{class:'network-hull'});
      const text=el('text',{'text-anchor':'middle',class:'network-affiliation'},c.affiliation);
      hulls.append(path,text);clusterElements.set(c.affiliation,{path,text});
    }
    const edgeElements=[];
    for(const e of edges) {
      const a=layout.nodes.get(e.a),b=layout.nodes.get(e.b);
      const path=el('line',{class:'network-link '+(e.papers.length?'network-link-paper':'network-link-affiliation'),'data-a':a.id,'data-b':b.id});
      const descriptions=[...e.papers.map(p=>p.title),...e.institutions.map(name=>'Shared institution: '+name)];
      path.append(el('title',{},`${a.name} & ${b.name}: ${descriptions.join('; ')}`));
      links.append(path);edgeElements.push({e,path});
    }
    toggle?.addEventListener('change',()=>svg.classList.toggle('network-hide-affiliations',!toggle.checked));
    function redrawGeometry() {
      for(const {e,path} of edgeElements){const a=layout.nodes.get(e.a),b=layout.nodes.get(e.b);for(const [key,value] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y}))path.setAttribute(key,value);}
      for(const c of layout.clusters) {
        const elements=clusterElements.get(c.affiliation);if(!elements)continue;
        const points=c.members.map(s=>layout.nodes.get(s.id)), hull=hullFor(points);
        elements.path.setAttribute('d',hull.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ')+' Z');
        elements.text.setAttribute('x',points.reduce((sum,p)=>sum+p.x,0)/points.length);
        elements.text.setAttribute('y',Math.max(16,Math.min(...hull.map(p=>p.y))-9));
      }
    }
    const nodeElements=new Map();
    let selected=null;
    function clearSelection() {
      selected=null;
      for(const node of nodeElements.values()) {
        node.classList.remove('network-selected','network-dim');
        node.setAttribute('aria-pressed','false');
      }
      for(const link of links.children) link.classList.remove('network-link-active','network-link-dim');
      const p=document.createElement('p'); p.textContent='Select a portrait to see shared papers and institutional connections. Shared institutions do not imply that speakers were there at the same time.';
      detail.replaceChildren(p);
      if(reset)reset.disabled=true;
    }
    reset?.addEventListener('click',clearSelection);
    svg.addEventListener('keydown',e=>{if(e.key==='Escape')clearSelection();});
    function select(id,focus=false) {
      const speaker=layout.nodes.get(id);
      if(!speaker)return;
      selected=id;
      if(reset)reset.disabled=false;
      const neighbors=new Set([id]);
      for(const e of edges) if(e.a===id||e.b===id) neighbors.add(e.a===id?e.b:e.a);
      for(const [key,node] of nodeElements) {
        node.classList.toggle('network-selected',key===id);
        node.classList.toggle('network-dim',!neighbors.has(key));
        node.setAttribute('aria-pressed',String(key===id));
      }
      for(const link of links.children) {
        const active=link.dataset.a===id||link.dataset.b===id;
        link.classList.toggle('network-link-active',active);
        link.classList.toggle('network-link-dim',!active);
      }
      detail.replaceChildren();
      const header=document.createElement('h2'); header.textContent=speaker.name; detail.append(header);
      const info=document.createElement('p'); info.textContent=`${speaker.role} · ${speaker.affiliation} · ${speaker.count} talk${speaker.count===1?'':'s'}`; detail.append(info);
      detail.append(speaker.card.querySelector('.speaker-talks').cloneNode(true),speaker.card.querySelector('.profiles').cloneNode(true));
      const related=edges.filter(e=>e.a===id||e.b===id);
      const institutional=related.filter(e=>e.institutions.length);
      const affiliations=history[id]||[];
      if(affiliations.length) {const h=document.createElement('h3');h.textContent='Previous institutions';detail.append(h);const list=document.createElement('ul');list.className='network-publications';for(const rec of affiliations){const li=document.createElement('li'),link=document.createElement('a');link.href=rec.source;link.textContent=rec.institution;li.append(link,document.createTextNode(' · '+rec.kind));list.append(li);}detail.append(list);}
      if(institutional.length){const h=document.createElement('h3');h.textContent='Shared institutions (past or present)';detail.append(h);const list=document.createElement('ul');list.className='network-publications';for(const e of institutional){const other=layout.nodes.get(e.a===id?e.b:e.a), li=document.createElement('li'), button=document.createElement('button');button.type='button';button.className='network-neighbor';button.textContent=other.name;button.addEventListener('click',()=>select(other.id,true));li.append(button,document.createTextNode(' · '+e.institutions.join(', ')));list.append(li);}detail.append(list);}
      const paperRelated=related.filter(e=>e.papers.length);
      const heading=document.createElement('h3'); heading.textContent='Shared publications'; detail.append(heading);
      if(!paperRelated.length) {const p=document.createElement('p'); p.textContent='No shared publications verified in this dataset.'; detail.append(p);}
      else {
        const papersByDoi=new Map();
        for(const edge of paperRelated) for(const paper of edge.papers) papersByDoi.set(paper.doi,paper);
        const list=document.createElement('ul'); list.className='network-publications';
        for(const paper of papersByDoi.values()) {
          const li=document.createElement('li'),a=document.createElement('a'); a.href='https://doi.org/'+paper.doi; a.textContent=paper.title;li.append(a);
          const others=paper.speakers.filter(s=>s!==id&&layout.nodes.has(s));
          const desc=document.createElement('span'); desc.textContent=' · '+others.map(s=>layout.nodes.get(s).name).join(', ');li.append(desc);list.append(li);
        }
        detail.append(list);
      }
      if(focus) nodeElements.get(id)?.focus();
    }
    for(const s of layout.nodes.values()) {
      const clipId='network-clip-'+s.id;
      const clip=el('clipPath',{id:clipId});clip.append(el('circle',{cx:s.x,cy:s.y,r:s.r}));defs.append(clip);
      const g=el('g',{class:'network-node',tabindex:'0',role:'button','aria-label':`${s.name}, ${s.count} talks, ${s.affiliation}`,'aria-pressed':'false','data-speaker':s.id});
      g.append(el('circle',{cx:s.x,cy:s.y,r:s.r+3,class:'network-node-ring'}));
      const image=el('image',{href:s.photo,x:s.x-s.r,y:s.y-s.r,width:2*s.r,height:2*s.r,'clip-path':`url(#${clipId})`,preserveAspectRatio:'xMidYMid slice'});
      image.addEventListener('error',()=>{if(image.getAttribute('href')!==s.fallback)image.setAttribute('href',s.fallback);});
      g.append(image); label(g,s.name,s.x,s.y+s.r+15,22,'network-name');
      g.append(el('title',{},`${s.name} — ${s.count} talk${s.count===1?'':'s'}`));
      const startX=s.x,startY=s.y;let drag=null,moved=false;
      g.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'||e.button!==0)return;
        const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
        const p=pt.matrixTransform(svg.getScreenCTM().inverse());
        drag={x:p.x-s.x,y:p.y-s.y,startX:p.x,startY:p.y};moved=false;g.setPointerCapture(e.pointerId);
      });
      g.addEventListener('pointermove',e=>{
        if(!drag)return;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());
        if(Math.hypot(p.x-drag.startX,p.y-drag.startY)>4)moved=true;
        if(!moved)return;
        s.x=Math.max(s.r+15,Math.min(layout.width-s.r-15,p.x-drag.x));
        s.y=Math.max(s.r+20,Math.min(layout.height-s.r-45,p.y-drag.y));
        g.setAttribute('transform',`translate(${s.x-startX} ${s.y-startY})`);redrawGeometry();
      });
      const endDrag=()=>{drag=null;};
      g.addEventListener('pointerup',endDrag);g.addEventListener('pointercancel',endDrag);
      g.addEventListener('click',()=>{if(!moved)select(s.id);moved=false;});
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(s.id);}});
      portraits.append(g);nodeElements.set(s.id,g);
    }
    redrawGeometry();
    function mode(view) {
      const graph=view==='graph';
      grid.hidden=view!=='grid';network.hidden=!graph;
      const timeline=document.getElementById('speaker-timeline');if(timeline)timeline.hidden=view!=='timeline';
      for(const button of switcher.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.view===view));
      if(graph&&selected)select(selected);
    }
    switcher.hidden=false;
    for(const button of switcher.querySelectorAll('button'))button.addEventListener('click',()=>mode(button.dataset.view));
    mode(document.getElementById('speaker-timeline')?'timeline':'graph');
    if(location.hash && layout.nodes.has(location.hash.slice(1))&&!document.getElementById('speaker-timeline'))select(location.hash.slice(1));
    window.addEventListener('hashchange',()=>{if(layout.nodes.has(location.hash.slice(1)))select(location.hash.slice(1));});
  }
  if(typeof module!=='undefined') module.exports={sizeFor,clusterLayout,coauthorEdges,affiliationEdges,combinedEdges,hullFor,canonicalInstitution,lines};
  if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',init,{once:true});
})();
