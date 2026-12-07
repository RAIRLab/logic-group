/* Affiliation clusters and verified shared-paper edges. No external runtime dependencies. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const CELL_W = 178, CELL_H = 192, COLS = 7;
  function sizeFor(count, min, max) {
    return max === min ? 42 : 30 + 30 * (count - min) / (max - min);
  }
  function clusterLayout(speakers) {
    const groups = new Map();
    for (const s of speakers) {
      const group = groups.get(s.affiliation) || [];
      group.push(s); groups.set(s.affiliation, group);
    }
    const clusters = Array.from(groups, ([affiliation, members]) => {
      const cols = Math.min(COLS, Math.ceil(Math.sqrt(members.length)));
      return { affiliation, members, cols, rows: Math.ceil(members.length / cols) };
    }).sort((a,b) => b.members.length - a.members.length || a.affiliation.localeCompare(b.affiliation));
    const cells = new Set();
    let rows = Math.max(1, Math.ceil((clusters.reduce((sum,c)=>sum+c.rows*c.cols,0)+2)/COLS));
    const fits = (c,x,y) => x+c.cols<=COLS && y+c.rows<=rows &&
      Array.from({length:c.rows},(_,dy)=>Array.from({length:c.cols},(_,dx)=>!cells.has((y+dy)*COLS+x+dx))).flat().every(Boolean);
    const place = (c,x,y) => {
      c.x = x*CELL_W+7; c.y = y*CELL_H+7;
      c.width = c.cols*CELL_W-14; c.height = c.rows*CELL_H-14;
      for(let dy=0;dy<c.rows;dy++) for(let dx=0;dx<c.cols;dx++) cells.add((y+dy)*COLS+x+dx);
    };
    for (const [index,c] of clusters.entries()) {
      if (!index && c.members.length>2) {
        rows = Math.max(rows,c.rows);
        place(c, Math.floor((COLS-c.cols)/2), Math.floor((rows-c.rows)/2));
      } else {
        let done=false;
        while(!done) {
          for(let y=0;y<rows&&!done;y++) for(let x=0;x<COLS&&!done;x++) {
            if(fits(c,x,y)) {place(c,x,y); done=true;}
          }
          if(!done) rows++;
        }
      }
    }
    const min = Math.min(...speakers.map(s=>s.count)), max = Math.max(...speakers.map(s=>s.count));
    const nodes = new Map();
    for (const c of clusters) {
      c.members.sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
      const slots = Array.from({length:c.rows*c.cols},(_,i)=>({col:i%c.cols,row:Math.floor(i/c.cols)}));
      // Give a large cluster's most frequent speaker the central slot.
      slots.sort((a,b)=>Math.hypot(a.col-(c.cols-1)/2,a.row-(c.rows-1)/2)-Math.hypot(b.col-(c.cols-1)/2,b.row-(c.rows-1)/2));
      c.members.forEach((s,i)=>{
        let {col,row}=slots[i];
        let r=sizeFor(s.count,min,max);
        const x=c.x+col*CELL_W+(CELL_W-14)/2;
        const y=c.y+row*CELL_H+92;
        nodes.set(s.id,{...s,x,y,r});
      });
    }
    return { clusters, nodes, width:COLS*CELL_W, height:rows*CELL_H };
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
    const switcher=document.querySelector('.speaker-view-switch'), reset=document.getElementById('network-reset');
    if(!grid||!network||!svg||!switcher)return;
    const speakers=Array.from(grid.children,card=>({
      id:card.id,card,name:card.querySelector('h2').textContent.trim(),
      count:Number(card.dataset.talkCount)||0,role:card.dataset.role,affiliation:card.dataset.affiliation,
      photo:card.querySelector('img').getAttribute('src'),fallback:card.querySelector('img').dataset.fallback
    }));
    if(!speakers.length)return;
    const papers=JSON.parse(document.getElementById('coauthor-papers').textContent||'[]')||[];
    const layout=clusterLayout(speakers), edges=coauthorEdges(papers, new Set(layout.nodes.keys()));
    const defs=el('defs'), hulls=el('g',{class:'network-clusters'}), links=el('g',{class:'network-edges'}), portraits=el('g',{class:'network-nodes'});
    svg.setAttribute('viewBox',`0 0 ${layout.width} ${layout.height}`);
    svg.append(defs,hulls,links,portraits);
    for(const c of layout.clusters) {
      if(c.members.length>1) {
        hulls.append(el('rect',{x:c.x,y:c.y,width:c.width,height:c.height,rx:32,class:'network-hull'}));
      }
      label(hulls,c.affiliation,c.x+c.width/2,c.y+13,c.members.length>1?72:25,'network-affiliation');
    }
    for(const e of edges) {
      const a=layout.nodes.get(e.a),b=layout.nodes.get(e.b);
      const path=el('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,class:'network-link','data-a':a.id,'data-b':b.id});
      path.append(el('title',{},`${a.name} & ${b.name}: ${e.papers.map(p=>p.title).join('; ')}`));
      links.append(path);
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
      const p=document.createElement('p'); p.textContent='Select a speaker to see their profile, talks, and shared publications.';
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
      const heading=document.createElement('h3'); heading.textContent='Shared publications'; detail.append(heading);
      if(!related.length) {const p=document.createElement('p'); p.textContent='No shared publications verified in this dataset.'; detail.append(p);}
      else {
        const papersByDoi=new Map();
        for(const edge of related) for(const paper of edge.papers) papersByDoi.set(paper.doi,paper);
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
      g.addEventListener('click',()=>select(s.id));
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(s.id);}});
      portraits.append(g);nodeElements.set(s.id,g);
    }
    function mode(view) {
      const graph=view==='graph';
      grid.hidden=graph;network.hidden=!graph;
      for(const button of switcher.querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.view===view));
      if(graph&&selected)select(selected);
    }
    switcher.hidden=false;
    for(const button of switcher.querySelectorAll('button'))button.addEventListener('click',()=>mode(button.dataset.view));
    mode('graph');
    if(location.hash && layout.nodes.has(location.hash.slice(1)))select(location.hash.slice(1));
    window.addEventListener('hashchange',()=>{if(layout.nodes.has(location.hash.slice(1)))select(location.hash.slice(1));});
  }
  if(typeof module!=='undefined') module.exports={sizeFor,clusterLayout,coauthorEdges,lines};
  if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',init,{once:true});
})();
