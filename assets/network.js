/* Live, ungrouped weighted speaker network; no external runtime dependencies. */
(function(){
  'use strict';
  const NS='http://www.w3.org/2000/svg',GOLDEN=Math.PI*(3-Math.sqrt(5));
  function sizeFor(count,min,max){return max===min?36:29+14.5*(count-min)/(max-min);}
  function canonicalInstitution(name){return ({'Institute of Computer Science, Czech Academy of Sciences':'Czech Academy of Sciences','CUNY Graduate Center':'City University of New York'})[name]||name;}
  function institutions(speaker,history={}){return new Set([speaker.affiliation,...(history[speaker.id]||[]).map(h=>h.institution)].filter(Boolean).map(canonicalInstitution));}
  function affiliationEdges(speakers,history={}){
    const records=speakers.map(s=>({id:s.id,affiliations:institutions(s,history)})),frequency=new Map(),edges=[];
    for(const r of records)for(const i of r.affiliations)frequency.set(i,(frequency.get(i)||0)+1);
    for(let i=0;i<records.length;i++)for(let j=i+1;j<records.length;j++){
      const a=records[i],b=records[j],shared=[...a.affiliations].filter(x=>b.affiliations.has(x)).sort();
      if(shared.length)edges.push({a:a.id,b:b.id,institutions:shared,affiliationWeight:shared.reduce((sum,n)=>sum+1/Math.max(1,frequency.get(n)-1),0)});
    }
    return edges;
  }
  function coauthorEdges(papers,validIds){
    const edges=new Map();
    for(const paper of papers){
      const ids=[...new Set(paper.speakers)].filter(id=>validIds.has(id)).sort();
      for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
        const a=ids[i],b=ids[j],key=a+'|'+b;
        if(!edges.has(key))edges.set(key,{a,b,papers:[]});
        if(!edges.get(key).papers.some(p=>p.doi===paper.doi))edges.get(key).papers.push(paper);
      }
    }
    return [...edges.values()];
  }
  function combinedEdges(papers,speakers,history={},connections=[]){
    const ids=new Set(speakers.map(s=>s.id)),map=new Map();
    function add(e){const [a,b]=[e.a,e.b].sort(),key=a+'|'+b,prev=map.get(key)||{a,b,papers:[],institutions:[],affiliationWeight:0,curated:false};map.set(key,{...prev,...e,a,b});}
    for(const e of coauthorEdges(papers,ids))add(e);
    for(const e of affiliationEdges(speakers,history))add(e);
    for(const e of connections)if(e.a!==e.b&&ids.has(e.a)&&ids.has(e.b))add({a:e.a,b:e.b,curated:true});
    return [...map.values()];
  }
  function paperWeight(e){return Math.log2(1+e.papers.length);}
  function dimensions(aspect){
    const a=Math.max(.38,Math.min(2.8,aspect||1.5)),area=a<.9?490000:700000;
    return {width:Math.sqrt(area*a),height:Math.sqrt(area/a)};
  }
  function createSimulation(speakers,edges,aspect=1.5){
    const {width,height}=dimensions(aspect),nodes=new Map();
    const min=Math.min(...speakers.map(s=>s.count)),max=Math.max(...speakers.map(s=>s.count));
    const roster=[...speakers].sort((a,b)=>a.id.localeCompare(b.id));
    for(let i=0;i<roster.length;i++){
      const s=roster[i],theta=i*GOLDEN,rad=.88*Math.sqrt((i+.5)/roster.length);
      nodes.set(s.id,{...s,r:sizeFor(s.count,min,max),x:width/2+Math.cos(theta)*rad*width*.43,y:height/2+Math.sin(theta)*rad*height*.43,vx:0,vy:0,phase:i*GOLDEN,pinned:false});
    }
    const points=[...nodes.values()],degree=new Map(points.map(n=>[n.id,0]));
    for(const e of edges){const w=paperWeight(e)+(e.curated?.82:0);if(w){degree.set(e.a,(degree.get(e.a)||0)+w);degree.set(e.b,(degree.get(e.b)||0)+w);}}
    return {width,height,nodes,points,edges,degree,tick:0};
  }
  function clamp(n,sim,bounce=true){
    const m=n.r+12;
    if(n.x<m){n.x=m;if(bounce)n.vx=Math.abs(n.vx)*.65;}
    if(n.x>sim.width-m){n.x=sim.width-m;if(bounce)n.vx=-Math.abs(n.vx)*.65;}
    if(n.y<m){n.y=m;if(bounce)n.vy=Math.abs(n.vy)*.65;}
    if(n.y>sim.height-m-12){n.y=sim.height-m-12;if(bounce)n.vy=-Math.abs(n.vy)*.65;}
  }
  function stepSimulation(sim,{dt=1,affiliations=false,ambient=true}={}){
    const {points,nodes,edges,degree,width,height}=sim;sim.tick+=dt;
    for(const n of points){
      if(n.pinned){n.vx=n.vy=0;continue;}
      // Only global centering; no institutional anchors or clustering.
      n.vx+=(width/2-n.x)*.0046*dt;n.vy+=(height/2-n.y)*.0046*dt;
      // A soft inset wall prevents repulsion from lining nodes up along the frame.
      const padding=n.r+42,wall=.055;
      n.vx+=wall*(Math.max(0,padding-n.x)-Math.max(0,n.x-(width-padding)))*dt;
      n.vy+=wall*(Math.max(0,padding-n.y)-Math.max(0,n.y-(height-padding-12)))*dt;
      if(ambient){n.vx+=Math.sin(sim.tick*.023+n.phase)*.085*dt;n.vy+=Math.cos(sim.tick*.019+n.phase)*.085*dt;}
    }
    for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.01,Math.hypot(dx,dy)),ux=d<=.01?Math.cos(i+j):dx/d,uy=d<=.01?Math.sin(i+j):dy/d;
      const gap=a.r+b.r+18,force=(10500/(d*d+500)+Math.max(0,gap-d)*.17)*dt;
      if(!a.pinned){a.vx-=ux*force;a.vy-=uy*force;}
      if(!b.pinned){b.vx+=ux*force;b.vy+=uy*force;}
    }
    for(const e of edges){
      const a=nodes.get(e.a),b=nodes.get(e.b);if(!a||!b)continue;
      const paper=paperWeight(e),curated=e.curated?.82:0,aff=affiliations?e.affiliationWeight*.32:0;
      if(!paper&&!curated&&!aff)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy)),target=a.r+b.r+(paper||curated?67:130);
      // Normalize by collaboration degree so frequent coauthors do not monopolize space.
      const norm=Math.sqrt(Math.max(1,degree.get(a.id))*Math.max(1,degree.get(b.id)));
      const spring=(.033*(paper+curated)/Math.sqrt(norm)+.009*aff)*(d-target)*dt;
      if(!a.pinned){a.vx+=dx/d*spring;a.vy+=dy/d*spring;}
      if(!b.pinned){b.vx-=dx/d*spring;b.vy-=dy/d*spring;}
    }
    for(const n of points){if(!n.pinned){const damp=Math.pow(.86,dt);n.vx*=damp;n.vy*=damp;const v=Math.hypot(n.vx,n.vy);if(v>12){n.vx*=12/v;n.vy*=12/v;}n.x+=n.vx*dt;n.y+=n.vy*dt;}clamp(n,sim);}
    // Hard, elastic collision response leaves breathing room around each portrait.
    for(let pass=0;pass<3;pass++)for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),gap=a.r+b.r+9;
      if(d>=gap||a.pinned&&b.pinned)continue;
      const ux=d>0?dx/d:Math.cos(i+j),uy=d>0?dy/d:Math.sin(i+j),move=(gap-d+.02)/(a.pinned||b.pinned?1:2);
      if(!a.pinned){a.x-=ux*move;a.y-=uy*move;}
      if(!b.pinned){b.x+=ux*move;b.y+=uy*move;}
      const closing=(b.vx-a.vx)*ux+(b.vy-a.vy)*uy;
      if(closing<0){const impulse=-closing*.62;if(!a.pinned){a.vx-=ux*impulse;a.vy-=uy*impulse;}if(!b.pinned){b.vx+=ux*impulse;b.vy+=uy*impulse;}}
      clamp(a,sim);clamp(b,sim);
    }
    return sim;
  }
  // Run physics only after an interaction, then ease it to a complete stop.
  function settleFrame(sim,remaining,dt=1,affiliations=false){
    if(remaining<=0)return 0;
    const elapsed=Math.min(remaining,Math.max(0,dt));
    const ease=Math.min(1,remaining/40);
    if(elapsed>0)stepSimulation(sim,{dt:elapsed*ease,ambient:false,affiliations});
    const next=Math.max(0,remaining-elapsed);
    if(next===0)for(const n of sim.points){n.vx=0;n.vy=0;}
    return next;
  }
  function resizeSimulation(sim,aspect){
    const next=dimensions(aspect),sx=next.width/sim.width,sy=next.height/sim.height;
    sim.width=next.width;sim.height=next.height;
    for(const n of sim.points){n.x*=sx;n.y*=sy;clamp(n,sim,false);}return sim;
  }
  function el(tag,attrs={},content=null){const node=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));if(content!==null)node.textContent=content;return node;}
  function html(tag,cls='',content=null){const node=document.createElement(tag);if(cls)node.className=cls;if(content!==null)node.textContent=content;return node;}
  function lines(text,max){const result=[];let line='';for(const word of text.split(/\s+/)){if(line&&(line+' '+word).length>max){result.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)result.push(line);return result;}
  function init(){
    const grid=document.querySelector('.speaker-grid'),network=document.querySelector('.speaker-network'),svg=document.getElementById('network-svg'),detail=document.getElementById('network-detail');
    const switcher=document.querySelector('.speaker-view-switch'),reset=document.getElementById('network-reset'),toggle=document.getElementById('network-affiliations'),motion=document.getElementById('network-motion'),close=document.getElementById('network-close'),canvas=document.querySelector('.network-canvas');
    if(!grid||!network||!svg||!switcher||!canvas)return;
    const speakers=Array.from(grid.children,card=>({id:card.id,card,name:card.querySelector('h2').textContent.trim(),count:Number(card.dataset.talkCount)||0,role:card.dataset.role,affiliation:card.dataset.affiliation,photo:card.querySelector('img').getAttribute('src'),fallback:card.querySelector('img').dataset.fallback}));
    if(!speakers.length)return;
    const papers=JSON.parse(document.getElementById('coauthor-papers').textContent||'[]')||[],history=JSON.parse(document.getElementById('affiliation-history').textContent||'{}')||{};
    const connections=JSON.parse(document.getElementById('speaker-connections').textContent||'[]')||[];
    const edges=combinedEdges(papers,speakers,history,connections),sim=createSimulation(speakers,edges,1.5);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(motion)motion.checked=!reduced;
    const defs=el('defs'),links=el('g',{class:'network-edges','aria-hidden':'true'}),portraits=el('g',{class:'network-nodes'});
    svg.append(defs,links,portraits);svg.classList.toggle('network-hide-affiliations',!toggle?.checked);
    const edgeElements=[],nodeElements=new Map();
    for(const e of edges){
      const a=sim.nodes.get(e.a),b=sim.nodes.get(e.b),paper=e.papers.length;
      const line=el('line',{class:'network-link '+(paper?'network-link-paper':e.curated?'network-link-curated':'network-link-affiliation'),'data-a':a.id,'data-b':b.id,'stroke-width':paper?1+paperWeight(e)*.8:.9});
      const description=[...e.papers.map(p=>p.title),...(e.curated?['Additional connection']:[]),...e.institutions.map(name=>'Shared institution: '+name)];
      line.style.strokeWidth=paper?(1+paperWeight(e)*.8)+'px':e.curated?'1.65px':'.9px';
      line.append(el('title',{},`${a.name} & ${b.name}: ${description.join('; ')}`));links.append(line);edgeElements.push({e,line});
    }
    let selected=null,graphActive=false,frame=0,previous=0,settling=0;
    function redraw(){
      for(const {e,line} of edgeElements){const a=sim.nodes.get(e.a),b=sim.nodes.get(e.b);line.setAttribute('x1',a.x);line.setAttribute('y1',a.y);line.setAttribute('x2',b.x);line.setAttribute('y2',b.y);}
      for(const n of sim.points)nodeElements.get(n.id)?.setAttribute('transform',`translate(${n.x.toFixed(2)} ${n.y.toFixed(2)})`);
    }
    function clearSelection(){
      selected=null;network.classList.remove('network-has-selection');for(const g of nodeElements.values()){g.classList.remove('network-selected','network-dim');g.setAttribute('aria-pressed','false');}
      for(const {line} of edgeElements)line.classList.remove('network-link-active','network-link-dim');
      detail.replaceChildren(html('p','','Select a portrait to see academic profiles and related papers.'));
      if(reset)reset.disabled=true;if(close)close.hidden=true;
    }
    function detailSection(title,content){const group=html('details','network-detail-group'),summary=html('summary','',title);group.append(summary,content);return group;}
    function select(id,focus=false){
      const s=sim.nodes.get(id);if(!s)return;selected=id;network.classList.add('network-has-selection');
      if(reset)reset.disabled=false;if(close)close.hidden=false;
      const related=edges.filter(e=>e.a===id||e.b===id),visible=related.filter(e=>e.papers.length||e.curated||toggle?.checked),neighbors=new Set([id,...visible.map(e=>e.a===id?e.b:e.a)]);
      for(const [key,node] of nodeElements){node.classList.toggle('network-selected',key===id);node.classList.toggle('network-dim',!neighbors.has(key));node.setAttribute('aria-pressed',String(key===id));}
      for(const {e,line} of edgeElements){const active=e.a===id||e.b===id;line.classList.toggle('network-link-active',active);line.classList.toggle('network-link-dim',!active);}
      detail.replaceChildren();
      const profile=html('div','network-profile');const avatar=html('img','network-profile-image');avatar.src=s.photo;avatar.alt='';avatar.addEventListener('error',()=>{if(avatar.src!==s.fallback)avatar.src=s.fallback;},{once:true});profile.append(avatar,html('h2','',s.name));detail.append(profile,html('p','',`${s.role} · ${s.affiliation}`),html('p','network-profile-count',`${s.count} recorded talk${s.count===1?'':'s'}`));
      detail.append(s.card.querySelector('.speaker-talks').cloneNode(true),s.card.querySelector('.profiles').cloneNode(true));
      const paperRelated=related.filter(e=>e.papers.length),papersByDoi=new Map();
      for(const e of paperRelated)for(const p of e.papers)papersByDoi.set(p.doi,p);
      const heading=html('h3','','Shared papers');detail.append(heading);
      if(!papersByDoi.size)detail.append(html('p','','No shared papers verified in this dataset.'));
      else {const list=html('ul','network-publications');for(const p of papersByDoi.values()){const li=html('li'),a=html('a','',p.title);a.href='https://doi.org/'+p.doi;li.append(a);list.append(li);}detail.append(list);}
      const curated=related.filter(e=>e.curated);
      if(curated.length){detail.append(html('h3','','Additional connections'));const list=html('ul','network-publications');for(const e of curated){const other=sim.nodes.get(e.a===id?e.b:e.a),li=html('li'),b=html('button','network-neighbor',other.name);b.type='button';b.addEventListener('click',()=>select(other.id,true));li.append(b);list.append(li);}detail.append(list);}
      const prior=history[id]||[];
      if(prior.length){const list=html('ul','network-publications');for(const rec of prior){const li=html('li'),a=html('a','',rec.institution);a.href=rec.source;li.append(a,document.createTextNode(' · '+rec.kind));list.append(li);}detail.append(detailSection('Previous institutions ('+prior.length+')',list));}
      const institutional=related.filter(e=>e.institutions.length);
      if(institutional.length){const list=html('ul','network-publications');for(const e of institutional){const other=sim.nodes.get(e.a===id?e.b:e.a),li=html('li'),b=html('button','network-neighbor',other.name);b.type='button';b.addEventListener('click',()=>select(other.id,true));li.append(b,document.createTextNode(' · '+e.institutions.join(', ')));list.append(li);}detail.append(detailSection('Shared institutions ('+institutional.length+')',list));}
      detail.scrollTop=0;if(focus)nodeElements.get(id)?.focus({preventScroll:true});
    }
    for(const s of sim.points){
      const clipId='network-clip-'+s.id,clip=el('clipPath',{id:clipId});clip.append(el('circle',{cx:0,cy:0,r:s.r}));defs.append(clip);
      const g=el('g',{class:'network-node',tabindex:'0',role:'button','aria-label':`${s.name}, ${s.count} talks`,'aria-pressed':'false','data-speaker':s.id});
      g.append(el('circle',{cx:0,cy:0,r:s.r+2,class:'network-node-ring'}));
      const img=el('image',{href:s.photo,x:-s.r,y:-s.r,width:2*s.r,height:2*s.r,'clip-path':`url(#${clipId})`,preserveAspectRatio:'xMidYMid slice'});
      img.addEventListener('error',()=>{if(img.getAttribute('href')!==s.fallback)img.setAttribute('href',s.fallback);});g.append(img);
      const label=el('text',{x:0,y:s.r+16,'text-anchor':'middle',class:'network-name'});for(const [i,l] of lines(s.name,23).entries())label.append(el('tspan',{x:0,dy:i?13:0},l));g.append(label,el('title',{},s.name+' · '+s.count+' talks'));
      let drag=null,moved=false;
      function svgPoint(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
      g.addEventListener('pointerdown',e=>{if(e.button!==0)return;const p=svgPoint(e);drag={x:p.x-s.x,y:p.y-s.y,sx:p.x,sy:p.y,lastX:s.x,lastY:s.y};moved=false;s.pinned=true;g.setPointerCapture(e.pointerId);});
      g.addEventListener('pointermove',e=>{if(!drag)return;const p=svgPoint(e);if(Math.hypot(p.x-drag.sx,p.y-drag.sy)>4)moved=true;if(!moved)return;drag.lastX=s.x;drag.lastY=s.y;s.x=p.x-drag.x;s.y=p.y-drag.y;settling=180;clamp(s,sim,false);redraw();start();});
      function end(){if(!drag)return;s.pinned=false;if(moved){settling=180;s.vx=Math.max(-4,Math.min(4,(s.x-drag.lastX)*.20));s.vy=Math.max(-4,Math.min(4,(s.y-drag.lastY)*.20));}drag=null;start();if(!motion?.checked){for(let i=0;i<15;i++)stepSimulation(sim,{ambient:false,affiliations:toggle?.checked});redraw();}}
      g.addEventListener('pointerup',end);g.addEventListener('pointercancel',end);g.addEventListener('lostpointercapture',end);
      g.addEventListener('click',()=>{if(!moved)select(s.id);moved=false;});
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(s.id);}});
      portraits.append(g);nodeElements.set(s.id,g);
    }
    function animation(now){frame=0;if(!graphActive||!motion?.checked||document.hidden)return;const dt=previous?Math.min(1.5,(now-previous)/16.667):1;previous=now;settling=settleFrame(sim,settling,dt,toggle?.checked);redraw();if(settling>0)frame=requestAnimationFrame(animation);else previous=0;}
    function start(){if(!frame&&settling>0&&graphActive&&motion?.checked&&!document.hidden){previous=0;frame=requestAnimationFrame(animation);}}
    function stop(){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;}
    function fit(){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;resizeSimulation(sim,rect.width/rect.height);svg.setAttribute('viewBox',`0 0 ${sim.width} ${sim.height}`);for(let i=0;i<350;i++)stepSimulation(sim,{ambient:false,affiliations:toggle?.checked});settling=120;redraw();start();}
    const observer=new ResizeObserver(()=>{if(graphActive)fit();});observer.observe(canvas);
    for(let i=0;i<500;i++)stepSimulation(sim,{ambient:false});redraw();
    toggle?.addEventListener('change',()=>{svg.classList.toggle('network-hide-affiliations',!toggle.checked);if(selected)select(selected);settling=180;start();if(!motion?.checked){for(let i=0;i<80;i++)stepSimulation(sim,{ambient:false,affiliations:toggle.checked});redraw();}});
    motion?.addEventListener('change',()=>{if(motion.checked)start();else{stop();redraw();}});
    reset?.addEventListener('click',clearSelection);close?.addEventListener('click',clearSelection);
    svg.addEventListener('keydown',e=>{if(e.key==='Escape')clearSelection();});
    document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
    function mode(view){
      graphActive=view==='graph';grid.hidden=graphActive;network.hidden=!graphActive;
      document.body.classList.toggle('graph-page',graphActive);
      for(const button of switcher.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.view===view));
      if(graphActive){requestAnimationFrame(()=>{window.scrollTo(0,0);fit();start();});if(selected)select(selected);}else stop();
    }
    switcher.hidden=false;for(const b of switcher.querySelectorAll('button'))b.addEventListener('click',()=>mode(b.dataset.view));
    mode('graph');if(location.hash&&sim.nodes.has(location.hash.slice(1)))select(location.hash.slice(1));
    window.addEventListener('hashchange',()=>{if(sim.nodes.has(location.hash.slice(1)))select(location.hash.slice(1));});
  }
  if(typeof module!=='undefined')module.exports={sizeFor,coauthorEdges,affiliationEdges,combinedEdges,paperWeight,createSimulation,stepSimulation,resizeSimulation,canonicalInstitution,settleFrame};
  if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',init,{once:true});
})();
