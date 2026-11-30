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
    const state={root,started:false,playing:false,progress:0,raf:0};scenes.push(state);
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
    scenes.forEach(s=>{const r=s.root.getBoundingClientRect();if(!s.started&&r.top<innerHeight*.7&&r.bottom>innerHeight*.3)s.play();});
  }
  document.addEventListener('pointermove',e=>{pointer={y:e.clientY};startVisible();},{passive:true});
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
    const scene=scenes.find(s=>s.root===e.target);
    if(e.isIntersecting&&!scene.started){if(matchMedia('(pointer: coarse)').matches)scene.play();else startVisible();}
  }),{rootMargin:'-30% 0px -30% 0px'});
  scenes.forEach(s=>observer.observe(s.root));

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
