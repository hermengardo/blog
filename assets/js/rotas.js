(() => {
  if(!window.d3||!window.RotasMath)return;
  const d3=window.d3,M=window.RotasMath;
  const data=JSON.parse(document.getElementById('rotas-data').textContent);
  const A=data.values,players=data.players,roles=data.roles;
  const C=M.cost(A),R=M.rows(C),D=M.columns(R);
  const blue='#0072B2',orange='#D55E00';
  const decimal=(v,digits=1)=>v.toLocaleString('pt-BR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const number=v=>decimal(v/10);
  const scenes=[];
  let pointer;
  function controls(root,count,render,milliseconds=1200){
    const button=root.querySelector('.rotas-toggle,.rotas-replay');
    const replayOnly=button.classList.contains('rotas-replay');
    const state={root,viewport:root.querySelector('.hungarian-stage')||root,started:false,playing:false,progress:0,raf:0};scenes.push(state);
    function updateButton(){
      root.dataset.playing=String(state.playing);
      if(replayOnly){button.style.visibility=state.progress===1?'visible':'hidden';return;}
      const label=state.playing?'Pausar animação':state.progress===1?'Repetir animação':state.progress>0?'Continuar animação':'Reproduzir animação';
      button.setAttribute('aria-label',label);button.title=label;
      button.querySelector('.rotas-icon-play').style.display=state.playing?'none':'';
      button.querySelector('.rotas-icon-pause').style.display=state.playing?'':'none';
    }
    function stop(){cancelAnimationFrame(state.raf);state.raf=0;state.playing=false;updateButton();}
    function seek(p){
      state.progress=Math.max(0,Math.min(1,p));root.dataset.progress=state.progress;
      render(state.progress);updateButton();
    }
    function play(){
      stop();state.started=true;state.playing=true;
      const start=performance.now(),initial=state.progress===1?0:state.progress;
      const duration=(count-1)*(matchMedia('(prefers-reduced-motion: reduce)').matches?450:milliseconds);
      seek(initial);
      function tick(now){
        seek(initial+(now-start)/duration);
        if(state.progress<1)state.raf=requestAnimationFrame(tick);else stop();
      }
      state.raf=requestAnimationFrame(tick);
    }
    button.addEventListener('click',()=>{state.started=true;if(state.playing)stop();else play();});
    root.querySelector('.rotas-controls').hidden=false;
    state.play=play;state.stop=()=>{stop();state.started=true;};state.seek=seek;
    seek(0);return state;
  }
  document.querySelectorAll('[data-rotas]').forEach(root=>{
    const kind=root.dataset.rotas,status=root.querySelector('.rotas-status');
    if(kind==='tracking'){
      const frames=M.trackingFrames(data.tracking),colors=[blue,orange],canvas=root.querySelector('.rotas-tracking-canvas');
      const svg=d3.select(canvas).append('svg').attr('role','img').attr('aria-label',root.getAttribute('aria-label'));
      const frameLabel=svg.append('text').attr('class','tracking-frame').attr('x',0).attr('y',20);
      const trails=svg.append('g').selectAll('path').data([0,1]).join('path').attr('class','tracking-trail').attr('stroke',i=>colors[i]);
      const pairs=[{track:0,col:0},{track:0,col:1},{track:1,col:0},{track:1,col:1}];
      const candidates=svg.append('g').selectAll('line').data(pairs).join('line').attr('class','tracking-candidate');
      const links=svg.append('g').selectAll('line').data([0,1]).join('line').attr('class','tracking-link').attr('stroke',i=>colors[i]);
      const previousDots=svg.append('g').selectAll('circle').data([0,1]).join('circle').attr('class','tracking-previous').attr('r',5).attr('fill',i=>colors[i]);
      const detections=svg.append('g').selectAll('circle').data([0,1]).join('circle').attr('class','tracking-detection').attr('r',8);
      const dots=svg.append('g').selectAll('g').data([0,1]).join('g').attr('class','tracking-object');
      dots.append('circle').attr('r',8).attr('fill',i=>colors[i]);
      dots.append('text').attr('x',-13).attr('y',-13).text(i=>i===0?'A':'B');
      let progress=0;
      function render(p){
        progress=p;
        const width=Math.max(240,canvas.clientWidth),height=260;
        const x=value=>24+value/640*(width-48),y=value=>42+value/240*190;
        svg.attr('viewBox',`0 0 ${width} ${height}`);
        const position=p*(frames.length-1),index=Math.min(frames.length-2,Math.floor(position));
        const t=p===1?1:position-index,current=frames[index],next=frames[index+1];
        const move=d3.easeCubicInOut(Math.max(0,Math.min(1,(t-.35)/.55)));
        const fade=Math.max(0,Math.min(1,(1-t)/.15));
        const heads=current.positions.map((point,i)=>point.map((value,axis)=>value+(next.positions[i][axis]-value)*move));
        const path=d3.line().x(point=>x(point[0])).y(point=>y(point[1]));
        root.dataset.frame=move===1?index+2:index+1;root.dataset.assignment=next.assignment.join(',');
        root.dataset.phase=p===1?'done':t<.15?'detect':t<.35?'associate':'move';
        frameLabel.text(`Frame ${root.dataset.frame} / ${frames.length}`);
        trails.attr('d',i=>path([...frames.slice(0,index+1).map(frame=>frame.positions[i]),heads[i]]));
        candidates.attr('x1',d=>x(current.positions[d.track][0])).attr('y1',d=>y(current.positions[d.track][1]))
          .attr('x2',d=>x(next.detections[d.col][0])).attr('y2',d=>y(next.detections[d.col][1]))
          .attr('opacity',t>.08&&t<.35?.35:0);
        links.attr('x1',i=>x(current.positions[i][0])).attr('y1',i=>y(current.positions[i][1]))
          .attr('x2',i=>x(next.positions[i][0])).attr('y2',i=>y(next.positions[i][1]))
          .attr('opacity',t>=.2?fade:0);
        previousDots.attr('cx',i=>x(current.positions[i][0])).attr('cy',i=>y(current.positions[i][1])).attr('opacity',.3*fade);
        detections.attr('cx',i=>x(next.detections[i][0])).attr('cy',i=>y(next.detections[i][1]))
          .attr('opacity',t>.03?fade:0);
        dots.attr('transform',i=>`translate(${x(heads[i][0])},${y(heads[i][1])})`);
      }
      controls(root,frames.length,render,850);
      new ResizeObserver(()=>render(progress)).observe(canvas);
      return;
    }
    if(kind==='hungarian'){
      const initial=[[4,1,3],[2,0,5],[3,2,2]],events=M.hungarianEvents(initial);
      const agents=['A','B','C'],tasks=['I','II','III'];
      const tableRows=[...root.querySelectorAll('.hungarian-table tbody tr')];
      const steps=[...root.querySelectorAll('[data-hungarian-step]')];
      const left=65,top=47,cw=75,ch=44,right=left+3*cw,bottom=top+3*ch;
      const svg=d3.select(root.querySelector('.rotas-matrix-canvas')).append('svg')
        .attr('viewBox','0 0 330 224').attr('role','img').attr('aria-label','Matriz de custos. Linhas A, B e C. Colunas I, II e III.');
      const active=svg.append('rect').attr('class','hungarian-active-axis');
      svg.append('path').attr('class','matrix-brackets').attr('d',`M${left-4},${top-4}h-8V${bottom+4}h8M${right+4},${top-4}h8V${bottom+4}h-8`);
      const rowLabels=svg.append('g').selectAll('text').data(agents).join('text').attr('class','assignment-label')
        .attr('x',left-25).attr('y',(_,r)=>top+(r+.5)*ch+5).attr('text-anchor','middle').text(d=>d);
      const colLabels=svg.append('g').selectAll('text').data(tasks).join('text').attr('class','assignment-label')
        .attr('x',(_,c)=>left+(c+.5)*cw).attr('y',top-18).attr('text-anchor','middle').text(d=>d);
      const rowMarks=svg.append('g').selectAll('line').data(agents).join('line').attr('class','hungarian-mark')
        .attr('x1',left-33).attr('x2',left-17).attr('y1',(_,r)=>top+(r+.5)*ch+10).attr('y2',(_,r)=>top+(r+.5)*ch+10);
      const colMarks=svg.append('g').selectAll('line').data(tasks).join('line').attr('class','hungarian-mark')
        .attr('x1',(_,c)=>left+(c+.5)*cw-10).attr('x2',(_,c)=>left+(c+.5)*cw+10).attr('y1',top-12).attr('y2',top-12);
      const covers=svg.append('g').attr('class','assignment-crosses');
      const entries=initial.flatMap((values,r)=>values.map((_,c)=>({r,c})));
      const groups=svg.append('g').selectAll('g').data(entries).join('g')
        .attr('transform',d=>`translate(${left+(d.c+.5)*cw},${top+(d.r+.5)*ch})`);
      groups.append('rect').attr('class','hungarian-minimum').attr('x',-16).attr('y',-15).attr('width',32).attr('height',29);
      groups.append('text').attr('class','matrix-value hungarian-old').attr('text-anchor','middle');
      groups.append('text').attr('class','matrix-value hungarian-new').attr('text-anchor','middle');
      const selected=svg.append('g').selectAll('circle').data(entries).join('circle').attr('class','assignment-selected')
        .attr('cx',d=>left+(d.c+.5)*cw).attr('cy',d=>top+(d.r+.5)*ch).attr('r',16);
      const arithmetic=svg.append('text').attr('class','hungarian-arithmetic').attr('x',165).attr('y',213).attr('text-anchor','middle');
      controls(root,events.length,p=>{
        const position=p*(events.length-1),index=Math.min(events.length-1,Math.floor(position));
        const event=events[index],previous=events[Math.max(0,index-1)],t=d3.easeCubicInOut(position-index);
        root.dataset.event=event.kind;root.dataset.eventIndex=index;root.dataset.step=event.step;
        steps.forEach(step=>{
          const current=step.dataset.hungarianStep===event.step;
          step.classList.toggle('is-active',current);
          if(current)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
        });
        const hasRow=event.row!==undefined,hasCol=event.col!==undefined;
        active.attr('opacity',hasRow||hasCol?1:0)
          .attr('x',hasRow?left:left+(event.col||0)*cw).attr('y',hasRow?top+event.row*ch:top)
          .attr('width',hasRow?3*cw:cw).attr('height',hasRow?ch:3*ch);
        rowLabels.classed('is-marked',(_,r)=>event.markedRows.includes(r));
        colLabels.classed('is-marked',(_,c)=>event.markedCols.includes(c));
        rowMarks.attr('opacity',(_,r)=>event.markedRows.includes(r)?1:0);
        colMarks.attr('opacity',(_,c)=>event.markedCols.includes(c)?1:0);
        const lines=[...event.coverRows.map(row=>({axis:'row',index:row})),...event.coverCols.map(col=>({axis:'col',index:col}))];
        covers.selectAll('line').data(lines,d=>`${d.axis}-${d.index}`).join('line')
          .attr('x1',d=>d.axis==='row'?left-12:left+(d.index+.5)*cw)
          .attr('x2',d=>d.axis==='row'?right+12:left+(d.index+.5)*cw)
          .attr('y1',d=>d.axis==='row'?top+(d.index+.5)*ch:top-4)
          .attr('y2',d=>d.axis==='row'?top+(d.index+.5)*ch:bottom+4);
        groups.select('.hungarian-old').text(d=>previous.values[d.r][d.c])
          .attr('y',d=>6-(previous.values[d.r][d.c]!==event.values[d.r][d.c]?12*t:0))
          .attr('opacity',d=>previous.values[d.r][d.c]!==event.values[d.r][d.c]?1-t:1);
        groups.select('.hungarian-new').text(d=>event.values[d.r][d.c]).attr('y',18-12*t)
          .attr('opacity',d=>previous.values[d.r][d.c]!==event.values[d.r][d.c]?t:0);
        groups.select('.hungarian-minimum').attr('opacity',d=>{
          if(event.kind==='minimum')return !event.coverRows.includes(d.r)&&!event.coverCols.includes(d.c)&&event.values[d.r][d.c]===event.amount?1:0;
          if(event.kind==='row-minimum')return d.r===event.row&&event.values[d.r][d.c]===event.amount?1:0;
          if(event.kind==='column-minimum')return d.c===event.col&&event.values[d.r][d.c]===event.amount?1:0;
          return 0;
        });
        selected.attr('opacity',d=>event.assignment[d.r]===d.c?1:0);
        tableRows.forEach((row,r)=>{
          const cell=row.querySelector('.assignment-role'),col=event.assignment[r],task=col>=0?tasks[col]:'—';
          if(cell.textContent!==task)cell.textContent=task;
          row.classList.toggle('is-assigned',col>=0);row.classList.toggle('is-current',event.kind==='assign'&&event.row===r);
        });
        let operation='';
        if(event.kind==='minimum')operation=`m = ${event.amount}`;
        else if(event.kind.endsWith('minimum'))operation=`min(${hasRow?agents[event.row]:tasks[event.col]}) = ${event.amount}`;
        else if(['row-reduce','column-reduce','subtract','add'].includes(event.kind))operation=`${hasRow?agents[event.row]:tasks[event.col]} ${event.kind==='add'?'+':'−'} ${event.amount}`;
        arithmetic.text(operation);
      },550);
      return;
    }
    if(kind==='greedy'){
      const events=M.greedyEvents(A),rows=[...root.querySelectorAll('tbody tr')];
      const arrow=d3.select(root).append('span').attr('class','rotas-player-arrow').attr('aria-hidden','true').text('→');
      rows.forEach(row=>['.rotas-role','.rotas-kda'].forEach(selector=>{
        const cell=d3.select(row.querySelector(selector));
        cell.append('span').attr('class','choices-old').attr('aria-hidden','true');cell.append('span').attr('class','choices-new').attr('aria-hidden','true');
      }));
      controls(root,2,p=>{
        const position=p*(events.length-1),index=Math.min(events.length-1,Math.floor(position));
        const event=events[index],previous=events[Math.max(0,index-1)];
        const t=d3.easeCubicInOut(position-index),finished=p===1;
        root.dataset.event=event.kind;root.dataset.eventIndex=index;
        rows.forEach((row,r)=>{
          row.classList.toggle('is-winner',event.kind==='keep'&&r===event.row);
          row.classList.remove('is-loser');
          ['.rotas-role','.rotas-kda'].forEach((selector,i)=>{
            const cell=d3.select(row.querySelector(selector));
            const before=previous.choices[r],after=event.choices[r],moving=before!==after;
            const text=c=>i===0?roles[c]:number(A[r][c]);
            cell.attr('aria-label',text(moving&&t<.5?before:after));
            cell.select('.choices-old').text(text(moving?before:after)).style('opacity',moving?1-t:1)
              .style('transform',`translateY(calc(-50% - ${moving?18*t:0}px))`);
            cell.select('.choices-new').text(text(after)).style('opacity',moving?t:0)
              .style('transform',`translateY(calc(-50% + ${moving?18*(1-t):0}px))`);
          });
        });
        const rootTop=root.getBoundingClientRect().top;
        const center=r=>{const b=rows[r].getBoundingClientRect();return b.top-rootTop+b.height/2-12;};
        arrow.style('top',`${center(previous.row)+(center(event.row)-center(previous.row))*t}px`);
        const row=event.row,route=event.route;
        const descriptions={
          start:()=>'',inspect:()=>`${roles[route]}: ${players[row]} tem ${number(A[row][route])}.`,
          compare:()=>`${roles[route]}: ${number(A[row][route])} ${A[row][route]>A[event.opponent][route]?'>':'≤'} ${number(A[event.opponent][route])}.`,
          keep:()=>`${players[row]} permanece como ${roles[route].toLocaleLowerCase('pt-BR')}.`,
          search:()=>`Examinar as rotas disponíveis para ${players[row]}.`,
          skip:()=>`${roles[route]} já está com ${players[event.owner]}.`,
          scan:()=>event.previous<0?`${roles[route]}: ${number(A[row][route])}.`:`${roles[route]}: ${number(A[row][route])} ${A[row][route]>A[row][event.previous]?'>':'≤'} ${number(A[row][event.previous])} (${roles[event.previous]}).`,
          assign:()=>`${players[row]} → ${roles[route]} (${number(A[row][route])}).`,done:()=>''
        };
        status.textContent=descriptions[event.kind]();
        if(finished)rows.forEach((row,r)=>row.querySelectorAll('.rotas-role,.rotas-kda').forEach((cell,i)=>{
          d3.select(cell).select('.choices-old').text(i===0?roles[event.choices[r]]:number(A[r][event.choices[r]])).style('opacity',1).style('transform','translateY(-50%)');
          d3.select(cell).select('.choices-new').style('opacity',0);
        }));
      },Math.min(18000,(events.length-1)*450));
      return;
    }
    if(kind==='assignment'){
      const assignment=M.zeroMatching(D),events=[],choices=Array(A.length).fill(-1);
      const tableRows=[...root.querySelectorAll('.rotas-assignment-table tbody tr')];
      const emit=(kind,row=-1,col=-1,contenders=[])=>events.push({kind,row,col,contenders,choices:choices.slice()});
      emit('start');
      // Start with Pedro, continuing the preceding scene, then free Caio for support.
      for(const row of [2,0,3,1,4]){
        const col=assignment[row];
        if(col<0)continue;
        const contenders=D.map((values,r)=>choices[r]<0&&values[col]===0?r:-1).filter(r=>r>=0);
        if(contenders.length>1)emit('collision',row,col,contenders);
        emit('inspect',row,col);
        choices[row]=col;emit('select',row,col);
      }
      emit('done');
      const left=68,top=46,cw=49,ch=33,right=left+5*cw,bottom=top+5*ch;
      const svg=d3.select(root.querySelector('.rotas-matrix-canvas')).append('svg')
        .attr('viewBox','0 0 330 224').attr('role','img').attr('aria-label',root.getAttribute('aria-label'));
      const entries=D.flatMap((values,r)=>values.map((value,c)=>({r,c,value})));
      svg.append('path').attr('class','matrix-brackets').attr('d',`M${left-3},${top-3}h-6V${bottom+3}h6M${right+3},${top-3}h6V${bottom+3}h-6`);
      svg.append('g').selectAll('text').data(players).join('text').attr('class','assignment-label')
        .attr('x',left-15).attr('y',(_,r)=>top+(r+.5)*ch+5).attr('text-anchor','end').text(d=>d);
      svg.append('g').selectAll('text').data(['Topo','Meio','Caça','Atir.','Sup.']).join('text').attr('class','assignment-label')
        .attr('x',(_,c)=>left+(c+.5)*cw).attr('y',top-15).attr('text-anchor','middle').text(d=>d);
      const crosses=svg.append('g').attr('class','assignment-crosses');
      const groups=svg.append('g').selectAll('g').data(entries).join('g')
        .attr('transform',d=>`translate(${left+(d.c+.5)*cw},${top+(d.r+.5)*ch})`);
      groups.append('circle').attr('class','assignment-candidate').attr('r',13);
      groups.append('text').attr('class','matrix-value').attr('text-anchor','middle').attr('y',6).text(d=>d.value===0?'0':number(d.value));
      const circles=svg.append('g').selectAll('circle').data(entries).join('circle').attr('class','assignment-selected')
        .attr('cx',d=>left+(d.c+.5)*cw).attr('cy',d=>top+(d.r+.5)*ch).attr('r',13);
      controls(root,events.length,p=>{
        const position=p*(events.length-1),index=Math.min(events.length-1,Math.floor(position));
        const event=events[index],previous=events[Math.max(0,index-1)],t=d3.easeCubicInOut(position-index);
        const selected=event.choices.flatMap((col,row)=>col>=0?[{row,col}]:[]);
        root.dataset.event=event.kind;root.dataset.eventIndex=index;
        groups.attr('opacity',d=>event.choices[d.r]===d.c?1:selected.some(s=>s.row===d.r||s.col===d.c)?.25:1);
        groups.select('.assignment-candidate').attr('opacity',d=>event.kind==='collision'&&d.c===event.col&&event.contenders.includes(d.r)||event.kind==='inspect'&&d.r===event.row&&d.c===event.col?1:0);
        circles.attr('opacity',d=>event.choices[d.r]===d.c?(previous.choices[d.r]===d.c?1:t):0);
        crosses.selectAll('line').data(selected.flatMap(s=>[{...s,axis:'row'},{...s,axis:'col'}]),d=>`${d.row}-${d.axis}`).join('line')
          .attr('x1',d=>d.axis==='row'?left-8:left+(d.col+.5)*cw)
          .attr('y1',d=>d.axis==='row'?top+(d.row+.5)*ch:top-3)
          .attr('x2',d=>d.axis==='row'?left-8+(right-left+16)*(previous.choices[d.row]>=0?1:t):left+(d.col+.5)*cw)
          .attr('y2',d=>d.axis==='row'?top+(d.row+.5)*ch:top-3+(bottom-top+6)*(previous.choices[d.row]>=0?1:t));
        tableRows.forEach((row,r)=>{
          const cell=row.querySelector('.assignment-role'),col=event.choices[r],role=col>=0?roles[col]:'—';
          if(cell.textContent!==role)cell.textContent=role;
          row.classList.toggle('is-assigned',col>=0);
          row.classList.toggle('is-current',event.kind==='select'&&event.row===r);
        });
      },750);
      return;
    }
    const maximum=Math.max(...A.flat());
    const base=kind==='rows'?C:kind==='columns'?R:kind==='choice'?D:A;
    const width=330,height=214,left=30,top=13,cellWidth=54,cellHeight=30;
    const right=left+5*cellWidth,bottom=top+5*cellHeight;
    const svg=d3.select(root.querySelector('.rotas-matrix-canvas')).append('svg')
      .attr('viewBox',`0 0 ${width} ${height}`).attr('role','img').attr('aria-label',root.getAttribute('aria-label'));
    svg.append('path').attr('class','matrix-brackets').attr('d',`M${left-4},${top-5}h-8V${bottom+1}h8M${right+4},${top-5}h8V${bottom+1}h-8`);
    const axisArrow=svg.append('text').attr('class','matrix-axis-arrow').attr('text-anchor','middle');
    const minima=svg.append('g');
    const maximumMarks=svg.append('g').attr('class','matrix-maximum-marks');
    if(kind==='cost')maximumMarks.selectAll('rect').data(A.flatMap((row,r)=>row.flatMap((v,c)=>v===maximum?[{r,c}]:[]))).join('rect')
      .attr('x',d=>left+(d.c+.5)*cellWidth-20).attr('y',d=>top+(d.r+.5)*cellHeight-13)
      .attr('width',40).attr('height',26).attr('fill','none').attr('stroke',orange).attr('stroke-width',2);
    maximumMarks.attr('opacity',0);
    const minimumLabel=svg.append('text').attr('class','matrix-minimum').attr('text-anchor','middle').attr('x',width/2).attr('y',199);
    const operand=svg.append('text').attr('class','matrix-arithmetic');
    const subtraction=svg.append('text').attr('class','matrix-arithmetic');
    const equals=svg.append('text').attr('class','matrix-arithmetic');
    const resultToken=svg.append('text').attr('class','matrix-arithmetic');
    const rowCross=svg.append('line').attr('class','matrix-row-cross').attr('stroke',orange);
    const colCross=svg.append('line').attr('class','matrix-col-cross').attr('stroke',orange);
    const entries=d3.range(25).map(i=>({r:Math.floor(i/5),c:i%5}));
    const groups=svg.selectAll('g.matrix-entry').data(entries).join('g').attr('class','matrix-entry')
      .attr('transform',d=>`translate(${left+(d.c+.5)*cellWidth},${top+(d.r+.5)*cellHeight})`);
    groups.append('text').attr('class','matrix-operation').attr('text-anchor','middle').attr('y',-7);
    groups.append('text').attr('class','matrix-value').attr('text-anchor','middle').attr('y',6);
    function paint(values,{cross=0}={}){
      groups.attr('opacity',1);
      groups.select('.matrix-value').text(d=>values[d.r][d.c]===0?'0':number(values[d.r][d.c]))
        .attr('y',6).attr('opacity',1)
        .style('font-weight',d=>kind==='choice'&&d.r===2&&d.c===1&&cross>0?600:400);
      rowCross.attr('x1',left-8).attr('x2',left-8+(right-left+16)*cross).attr('y1',top+2.5*cellHeight).attr('y2',top+2.5*cellHeight).attr('opacity',cross>0?1:0);
      colCross.attr('x1',left+1.5*cellWidth).attr('x2',left+1.5*cellWidth).attr('y1',top-5).attr('y2',top-5+(bottom-top+6)*cross).attr('opacity',cross>0?1:0);
    }
    function render(p){
      axisArrow.attr('opacity',0);minimumLabel.text('');minima.selectAll('*').remove();maximumMarks.attr('opacity',0);
      [operand,subtraction,equals,resultToken].forEach(text=>text.attr('opacity',0));
      if(kind==='choice'){
        svg.attr('viewBox','0 0 330 174');
        paint(D,{cross:d3.easeCubicInOut(Math.max(0,Math.min(1,(p-.2)/.6)))});return;
      }
      if(kind==='cost'&&p<.2){
        paint(A);root.dataset.maximum=maximum;
        const fade=d3.easeCubicInOut(Math.max(0,Math.min(1,p/.04)));
        const restore=d3.easeCubicInOut(Math.max(0,Math.min(1,(p-.10)/.06)));
        groups.attr('opacity',d=>A[d.r][d.c]===maximum?1:1-.82*fade*(1-restore));
        maximumMarks.attr('opacity',fade*(1-d3.easeCubicInOut(Math.max(0,Math.min(1,(p-.16)/.04)))));
        root.dataset.phase=p<.1?'maximum':'restore';
        return;
      }
      minimumLabel.attr('x',width/2).attr('text-anchor','middle').style('font-family','var(--sans)').style('font-size','16px');
      root.dataset.phase='subtract';
      const localProgress=kind==='cost'?(p-.2)/.8:p;
      const column=kind==='columns',position=localProgress*30,phase=Math.min(29,Math.floor(position));
      const axis=Math.floor(phase/6),cell=phase%6-1,t=position-phase;
      const values=base.map(row=>row.slice());
      const amountFor=index=>kind==='cost'?Math.max(...A.flat()):Math.min(...(column?base.map(row=>row[index]):base[index]));
      const transformed=(r,c,amount)=>kind==='cost'?amount-base[r][c]:base[r][c]-amount;
      for(let i=0;i<5;i++)for(let j=0;j<5;j++){
        const r=column?j:i,c=column?i:j;
        if(p===1||i<axis||(i===axis&&j<cell))values[r][c]=transformed(r,c,amountFor(i));
      }
      if(cell>=0&&t>.9){const r=column?cell:axis,c=column?axis:cell;values[r][c]=transformed(r,c,amountFor(axis));}
      paint(values);
      if(p===1)return;
      const amount=amountFor(axis);
      axisArrow.text(column?'↓':'→').attr('x',column?left+(axis+.5)*cellWidth:10)
        .attr('y',column?7:top+(axis+.5)*cellHeight+6).attr('opacity',1);
      if(cell<0){
        minimumLabel.text(kind==='cost'?`Máximo de A: ${number(amount)}`:`Mínimo da ${column?'coluna':'linha'}: ${number(amount)}`);
        if(kind!=='cost'){
          const indexes=d3.range(5).filter(j=>(column?base[j][axis]:base[axis][j])===amount);
          minima.selectAll('line').data(indexes).join('line').attr('stroke','#202124')
            .attr('x1',j=>left+((column?axis:j)+.5)*cellWidth-12).attr('x2',j=>left+((column?axis:j)+.5)*cellWidth+12)
            .attr('y1',j=>top+((column?j:axis)+.5)*cellHeight+10).attr('y2',j=>top+((column?j:axis)+.5)*cellHeight+10);
        }
        return;
      }
      const r=column?cell:axis,c=column?axis:cell,a=kind==='cost'?amount:base[r][c],b=kind==='cost'?base[r][c]:amount;
      const final=transformed(r,c,amount),sx=left+(c+.5)*cellWidth,sy=top+(r+.5)*cellHeight+6;
      operand.text(number(a));subtraction.text(` − ${number(b)}`);equals.text(' = ');resultToken.text(number(final));
      const tokens=[operand,subtraction,equals,resultToken],widths=tokens.map(node=>node.node().getComputedTextLength());
      const x=(width-widths.reduce((sum,v)=>sum+v,0))/2;
      const xs=[x,x+widths[0],x+widths[0]+widths[1],x+widths[0]+widths[1]+widths[2]];
      const down=d3.easeCubicInOut(Math.min(1,t/.3)),up=d3.easeCubicInOut(Math.max(0,(t-.75)/.25));
      if(kind==='cost'){
        operand.attr('x',xs[0]).attr('y',200).attr('opacity',down*(1-up));
        subtraction.attr('x',sx-widths[1]/2+(xs[1]-sx+widths[1]/2)*down).attr('y',sy+(200-sy)*down).attr('opacity',1-up);
      }else{
        operand.attr('x',sx-widths[0]/2+(xs[0]-sx+widths[0]/2)*down).attr('y',sy+(200-sy)*down).attr('opacity',1-up);
        subtraction.attr('x',xs[1]).attr('y',200).attr('opacity',down*(1-up));
      }
      equals.attr('x',xs[2]).attr('y',200).attr('opacity',Math.max(0,Math.min(1,(t-.4)/.2))*(1-up));
      resultToken.attr('x',xs[3]+(sx-widths[3]/2-xs[3])*up).attr('y',200+(sy-200)*up).attr('opacity',Math.max(0,Math.min(1,(t-.4)/.2)));
      groups.filter(d=>d.r===r&&d.c===c).select('.matrix-value').attr('opacity',t>.04&&t<.98?0:1);
    }
    controls(root,kind==='cost'||kind==='choice'?2:31,render,kind==='cost'?17000:kind==='choice'?1200:560);
  });
  function startVisible(){
    if(!pointer||pointer.y<innerHeight*.3||pointer.y>innerHeight*.7)return;
    scenes.forEach(s=>{const r=s.viewport.getBoundingClientRect();if(!s.started&&r.top<innerHeight*.7&&r.bottom>innerHeight*.3)s.play();});
  }
  document.addEventListener('pointermove',e=>{pointer={y:e.clientY};startVisible();},{passive:true});
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
    const scene=scenes.find(s=>s.viewport===e.target);
    if(e.isIntersecting&&!scene.started){if(matchMedia('(pointer: coarse)').matches)scene.play();else startVisible();}
  }),{rootMargin:'-30% 0px -30% 0px'});
  scenes.forEach(s=>observer.observe(s.viewport));

  document.querySelectorAll('[data-rotas-negation]').forEach(root=>{
    const canvas=root.querySelector('.rotas-curve'),svg=d3.select(canvas).append('svg').attr('role','img').attr('aria-label','f(x) = 4 − x² tem máximo 4 em x = 0. −f(x) = x² − 4 tem mínimo −4 no mesmo x.');
    function render(){
      const w=canvas.clientWidth,h=250,x=d3.scaleLinear().domain([-2.1,2.1]).range([40,w-20]),y=d3.scaleLinear().domain([-5,5]).range([h-30,20]);
      svg.attr('viewBox',`0 0 ${w} ${h}`).attr('height',h);
      svg.selectAll('g.x-axis').data([0]).join('g').attr('class','x-axis').attr('transform',`translate(0,${y(0)})`).call(d3.axisBottom(x).ticks(4));
      svg.selectAll('g.y-axis').data([0]).join('g').attr('class','y-axis').attr('transform',`translate(${x(0)},0)`).call(d3.axisLeft(y).ticks(4));
      const points=d3.range(-2,2.001,.025);
      const series=[{sign:1,color:blue,label:'f(x) = 4 − x²'},{sign:-1,color:orange,label:'−f(x) = x² − 4'}];
      svg.selectAll('path.curve').data(series).join('path').attr('class','curve').attr('fill','none').attr('stroke',s=>s.color).attr('stroke-width',2).attr('d',s=>d3.line().x(v=>x(v)).y(v=>y(s.sign*(4-v*v)))(points));
      svg.selectAll('text.function').data(series).join('text').attr('class','function').attr('x',x(-1.9)).attr('y',s=>y(s.sign*4)+(s.sign===1?-6:15)).style('fill',s=>s.color).text(s=>s.label);
      const value=0,f=4;
      svg.selectAll('line.probe').data([0]).join('line').attr('class','probe').attr('x1',x(value)).attr('x2',x(value)).attr('y1',y(f)).attr('y2',y(-f)).attr('stroke','#777').attr('stroke-dasharray','3 4');
      svg.selectAll('circle.probe').data(series).join('circle').attr('class','probe').attr('cx',x(value)).attr('cy',s=>y(s.sign*f)).attr('r',4).attr('fill',s=>s.color);
      svg.selectAll('text.extremum').data(series).join('text').attr('class','extremum')
        .attr('x',x(0)+10).attr('y',s=>y(s.sign*4)+(s.sign===1?21:-10))
        .style('fill',s=>s.color).text(s=>s.sign===1?'máximo: 4':'mínimo: −4');
    }
    new ResizeObserver(render).observe(canvas);render();
  });
})();
