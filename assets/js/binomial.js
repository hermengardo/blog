(() => {
  if (!window.d3) return;
  const d3 = window.d3;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [];
  const palette = root => {
    const style = getComputedStyle(root);
    return {primary: style.getPropertyValue('--plot-primary').trim(), secondary: style.getPropertyValue('--plot-secondary').trim()};
  };
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = t => Math.max(0,Math.min(1,t));
  async function prepare() {
    await window.MathJax?.startup?.promise;
    if (!window.MathJax?.tex2svgPromise) return;
    const templates = new Map();
    async function glyph(tex, height) {
      if (!templates.has(tex)) templates.set(tex,(await MathJax.tex2svgPromise(tex)).querySelector('svg'));
      const node=templates.get(tex).cloneNode(true);
      const box=node.getAttribute('viewBox').split(/\s+/).map(Number);
      const width=height*box[2]/box[3];
      node.setAttribute('width',width);node.setAttribute('height',height);
      return {node,width};
    }
    for(const root of document.querySelectorAll('[data-binomial]')) {
      const general=root.dataset.binomial==='general';
      const two=root.dataset.binomial==='two';
      const w=Math.min(520,root.clientWidth), h=(general||two)?142:138;
      const svg=d3.select(root.querySelector('.binomial-motion')).append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('role','img').attr('aria-label',root.getAttribute('aria-label'));
      const button=root.querySelector('.binomial-toggle');
      const controls=root.querySelector('.binomial-controls');
      const objects=[];
      const nodeItem=(node,width)=>{
        const g=svg.append('g');g.node().append(node);
        const obj={g,width,frames:[]};objects.push(obj);return obj;
      };
      async function item(tex,height=26,color='#202124') {
        const math=await glyph(tex,height);
        const o=nodeItem(math.node,math.width);o.g.attr('color',color);return o;
      }
      function dots(color='#202124') {
        const g=document.createElementNS('http://www.w3.org/2000/svg','g');
        [3,9,15].forEach(cx=>{
          const circle=document.createElementNS(g.namespaceURI,'circle');
          circle.setAttribute('cx',cx);circle.setAttribute('cy',0);circle.setAttribute('r',1.35);circle.setAttribute('fill',color);g.append(circle);
        });
        return nodeItem(g,18);
      }
      function annotation(text,x,y,width) {
        const g=svg.append('g');
        if(width)g.append('path').attr('d',`M${x},${y}q0,6 6,6h${width/2-12}q6,0 6,5q0,-5 6,-5h${width/2-12}q6,0 6,-6`).attr('fill','none').attr('stroke','#202124');
        g.append('text').attr('class','annotation').attr('text-anchor','middle').attr('x',x+(width||0)/2).attr('y',width?y+25:y).text(text);
        const o={g,width:0,frames:[]};objects.push(o);return o;
      }
      // Every object has positions at the same keyframes. Seeking and playback
      // use this single interpolation, so dragging never races a transition.
      const frames=(obj,values)=>{obj.frames=values;return obj;};
      const pose=(x,y,opacity=1)=>[x,y,opacity];
      let steps,descriptions;
      if(two) {
        steps=7;
        descriptions=['Dois fatores, um por tentativa','Sucesso ou fracasso na primeira tentativa','A segunda tentativa tem as mesmas duas possibilidades em cada caminho','Multiplicar as probabilidades ao longo de cada caminho','Escrever os produtos como potências','Somar as probabilidades dos quatro caminhos','SF e FS contribuem pq cada um: juntos, 2pq'];
        const {primary: blue,secondary: failureColor}=palette(root);
        const all=[0,1,2,3,4,5,6];
        const first=await item('(p+q)',25),second=await item('(p+q)',25);
        const gap=24,total=first.width+second.width+gap,left=(w-total)/2;
        frames(first,all.map(i=>pose(left,25,i===0?1:0)));
        frames(second,all.map(i=>pose(left+first.width+gap,25,i===0?1:0)));
        const times=await item('\\cdot',4);
        frames(times,all.map(i=>pose(left+first.width+9,38,i===0?1:0)));
        [first,second].forEach((factor,index)=>{
          const b=annotation(`${index+1}ª tentativa`,left+index*(first.width+gap),57,factor.width);
          frames(b,all.map(i=>pose(0,0,i===0?1:0)));
        });
        const x1=8,x2=w*.43,x3=Math.min(w*.85,w-43);
        const firstYs=[34,85],leafYs=[21,47,73,99];
        const headings=[annotation('1ª tentativa',x1+36,12),annotation('2ª tentativa',x2+36,12),annotation('Probabilidade',x3,12)];
        headings.forEach((o,index)=>frames(o,all.map(i=>pose(0,0,i>=1&&i<=4&&(index!==2||i>=3)?1:0))));
        function outcome(failure) {
          const text=svg.append('text').attr('y',14).style('fill',failure?failureColor:blue)
            .text(failure?'Fracasso (q)':'Sucesso (p)');
          return nodeItem(text.node(),text.node().getComputedTextLength());
        }
        const nodes=[];
        for(let i=0;i<2;i++){
          const o=outcome(i);
          frames(o,all.map(j=>pose(j===0?left:x1,j===0?25:firstYs[i],j>=1&&j<=4?1:0)));
          nodes.push(o);
        }
        async function sizedTerm(tex,color) {
          const math=await glyph(tex,1);
          const box=math.node.getAttribute('viewBox').split(/\s+/).map(Number);
          const o=await item(tex,box[3]*23/1000,color);
          o.baselineOffset=box[1]*23/1000;
          return o;
        }
        const products=[];
        for(let i=0;i<4;i++){
          const parent=Math.floor(i/2),failure=i%2;
          const node=outcome(failure);
          frames(node,all.map(j=>pose(j<2?x1:x2,j<2?firstYs[parent]:leafYs[i],j>=2&&j<=4?1:0)));
          const line=svg.append('path').attr('d',`M${x1+nodes[parent].width+5},${firstYs[parent]+9}L${x2-6},${leafYs[i]+9}`).attr('fill','none').attr('stroke',failure?failureColor:blue).attr('stroke-width',1.2);
          const link={g:line,frames:[]};objects.push(link);
          frames(link,all.map(j=>pose(0,0,j>=2&&j<=4?.55:0)));
          const color=i===0?blue:i===3?failureColor:'#202124';
          const raw=await sizedTerm(['p\\cdot p','p\\cdot q','q\\cdot p','q\\cdot q'][i],color);
          frames(raw,all.map(j=>pose(x3-raw.width/2,leafYs[i]+18+raw.baselineOffset,j===3?1:0)));
          const term=await sizedTerm(['p^2','pq','qp','q^2'][i],color);
          products.push(term);
        }
        const pluses=[];
        for(let i=0;i<3;i++)pluses.push(await item('+',14));
        const rowLabelWidth=78,columnWidth=(w-rowLabelWidth)/4;
        const columnCenter=i=>rowLabelWidth+(i+.5)*columnWidth;
        products.forEach((o,i)=>{
          const x=columnCenter(i)-o.width/2;
          frames(o,[pose(x3-o.width/2,leafYs[i],0),pose(x3-o.width/2,leafYs[i],0),pose(x2,leafYs[i],0),pose(x3-o.width/2,leafYs[i],0),pose(x3-o.width/2,leafYs[i]+18+o.baselineOffset),pose(x,99+o.baselineOffset),pose(i===1||i===2?w/2-o.width/2:x,99+o.baselineOffset,0)]);
          if(i<3){
            const plus=pluses[i];
            frames(plus,all.map(j=>pose(rowLabelWidth+(i+1)*columnWidth-plus.width/2,84,j===5?1:0)));
          }
        });
        for(let row=0;row<2;row++) {
          const y=30+row*26;
          const heading=annotation(`${row+1}ª tentativa`,4,y);
          heading.g.select('text').attr('text-anchor','start').style('font-size','12px');
          frames(heading,all.map(j=>pose(0,0,j===5?1:0)));
          for(let column=0;column<4;column++) {
            const failure=row===0?column>=2:column%2===1;
            const result=annotation(failure?'Fracasso':'Sucesso',columnCenter(column),y);
            result.g.select('text').style('font-size','12px').style('fill',failure?failureColor:blue);
            frames(result,all.map(j=>pose(0,0,j===5?1:0)));
          }
        }
        const combined=await item('(p+q)^2=p^2+2pq+q^2=1',23);
        frames(combined,all.map(j=>pose((w-combined.width)/2,48,j===6?1:0)));
      } else if(general) {

        steps=6;
        descriptions=['Uma tentativa','Duas tentativas','Três tentativas','Quatro tentativas','n tentativas','Cada fator corresponde a uma tentativa'];
        const factors=[];
        for(let i=0;i<4;i++)factors.push(await item('(p+q)',25));
        const fw=factors[0].width,gap=8;
        const chainWidth=3*fw+18+3*gap;
        const left=(w-chainWidth)/2;
        const end=[left,left+fw+gap,0,left+2*fw+18+3*gap];
        factors.forEach((o,i)=>{
          const values=[];
          for(let n=1;n<=4;n++)values.push(pose((w-(n*fw+(n-1)*gap))/2+Math.min(i,n-1)*(fw+gap),18,i<n?1:0));
          values.push(pose(i===2?end[1]:end[i],18,i===2?0:1));values.push(values[4]);frames(o,values);
        });
        const ellipsis=dots();
        frames(ellipsis,[0,1,2,3,4,5].map(i=>pose(left+2*fw+2*gap,31,i>=4?1:0)));
        for(let i=1;i<=4;i++){
          const power=await item(`=(p+q)^{${i===4?'n':i+1}}`,27);
          frames(power,[0,1,2,3,4,5].map(j=>pose((w-power.width)/2,66,j===i?1:0)));
        }
        const final=await item('=(p+q)^n=p^n+\\cdots+q^n=1',23);
        frames(final,[0,1,2,3,4,5].map(i=>pose((w-final.width)/2,108,i===5?1:0)));
        [0,1,3].forEach((index,j)=>{
          const brace=annotation(['1ª tentativa','2ª tentativa','n-ésima'][j],end[index],49,fw);
          frames(brace,[0,1,2,3,4,5].map(i=>pose(0,0,i===5?1:0)));
        });
      } else {
        steps=4;
        descriptions=['k sucessos e n − k fracassos','Agrupar os fatores em potências','Contar as escolhas das k posições','Multiplicar a contagem pela probabilidade de cada sequência'];
        const {primary: blue,secondary: failureColor}=palette(root);
        const pk=await item('p^k',27,blue), qn=await item('q^{n-k}',27,failureColor);
        const count=await item('\\binom{n}{k}',36),lhs=await item('P(X=k)=',25);
        const total=lhs.width+count.width+pk.width+qn.width+24,base=(w-total)/2;
        const px=w/2-42,qx=w/2+12;
        const pEnd=base+lhs.width+count.width+16,qEnd=pEnd+pk.width+8;
        const starts=[w/2-123,w/2+22];
        for(let group=0;group<2;group++){
          const color=group?failureColor:blue;
          for(let i=0;i<3;i++){
            const o=i===1?dots(color):await item(group?'q':'p',24,color);
            frames(o,[pose(starts[group]+i*26,i===1?32:18),pose(group?qx:px,18,0),pose(group?qx:px,18,0),pose(group?qEnd:pEnd,42,0)]);
          }
          const brace=annotation(group?'n − k fracassos':'k sucessos',starts[group],49,76);
          frames(brace,[pose(0,0),pose(0,0,0),pose(0,0,0),pose(0,0,0)]);
        }
        frames(pk,[pose(px,18,0),pose(px,18),pose(px,18),pose(pEnd,42)]);
        frames(qn,[pose(qx,18,0),pose(qx,18),pose(qx,18),pose(qEnd,42)]);
        frames(count,[pose((w-count.width)/2,79,0),pose((w-count.width)/2,79,0),pose((w-count.width)/2,79),pose(base+lhs.width+8,35)]);
        frames(lhs,[pose(base,42,0),pose(base,42,0),pose(base,42,0),pose(base,42)]);
        const label=annotation('Escolhas das k posições entre n',w/2,133);
        frames(label,[pose(0,0,0),pose(0,0,0),pose(0,0),pose(0,0,0)]);
      }
      const scene={root,started:false,playing:false,progress:0};scenes.push(scene);
      let raf;
      function render(progress) {
        scene.progress=clamp(progress);
        const position=scene.progress*(steps-1),index=Math.min(steps-2,Math.floor(position));
        const t=d3.easeCubicInOut(position-index);
        objects.forEach(o=>{
          const a=o.frames[index],b=o.frames[index+1];
          o.g.attr('transform',`translate(${mix(a[0],b[0],t)},${mix(a[1],b[1],t)})`).attr('opacity',mix(a[2],b[2],t));
        });
        root.dataset.progress=scene.progress;
        root.dataset.step=Math.round(position);
        updateButton();
      }
      function updateButton(){
        root.dataset.playing=String(scene.playing);
        const label=scene.playing?'Pausar animação':scene.progress===1?'Repetir animação':scene.progress>0?'Continuar animação':'Reproduzir animação';
        button.setAttribute('aria-label',label);button.title=label;
        button.querySelector('.binomial-icon-play').style.display=scene.playing?'none':'';
        button.querySelector('.binomial-icon-pause').style.display=scene.playing?'':'none';
      }
      function stop(){cancelAnimationFrame(raf);scene.playing=false;updateButton();}
      function play() {
        stop();scene.started=true;scene.playing=true;
        const initial=scene.progress===1?0:scene.progress;
        const started=performance.now(),duration=(steps-1)*(reduced.matches?900:1700);
        render(initial);
        function tick(now){
          render(Math.min(1,initial+(now-started)/duration));
          if(scene.progress<1)raf=requestAnimationFrame(tick);else stop();
        }
        raf=requestAnimationFrame(tick);
      }
      button.addEventListener('click',()=>{scene.started=true;if(scene.playing)stop();else play();});
      scene.play=play;
      controls.hidden=false;root.querySelector('.binomial-fallback').hidden=true;
      root.classList.add('is-ready');render(0);
    }
  }
  let pointer;
  function startVisible(){
    if(!pointer||pointer.y<innerHeight*.3||pointer.y>innerHeight*.7)return;
    scenes.forEach(scene=>{
      const r=scene.root.getBoundingClientRect();
      if(!scene.started&&r.top<innerHeight*.7&&r.bottom>innerHeight*.3)scene.play();
    });
  }
  document.addEventListener('pointermove',e=>{pointer={y:e.clientY};startVisible();},{passive:true});
  new Promise(resolve=>document.readyState==='complete'?resolve():window.addEventListener('load',resolve,{once:true}))
    .then(prepare).then(()=>{
      const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
        const s=scenes.find(s=>s.root===e.target);
        if(e.isIntersecting&&!s.started){if(matchMedia('(pointer: coarse)').matches)s.play();else startVisible();}
      }),{rootMargin:'-30% 0px -30% 0px'});
      scenes.forEach(s=>observer.observe(s.root));startVisible();
    });
  function probabilities(n, p) {
    if(p===0 || p===1) return d3.range(n+1).map(k=>({k,probability:k===(p===0?0:n)?1:0}));
    // Logarithms keep the full distribution stable near p = 0 or p = 1.
    let logChoose=0;
    return d3.range(n+1).map(k=>{
      if(k) logChoose+=Math.log(n-k+1)-Math.log(k);
      return {k,probability:Math.exp(logChoose+k*Math.log(p)+(n-k)*Math.log1p(-p))};
    });
  }
  document.querySelectorAll('[data-binomial-chart]').forEach(root => {
    const input = root.querySelector('#binomial-n');
    const probabilityInputs = [root.querySelector('#binomial-women'), root.querySelector('#binomial-men')];
    const output = root.querySelector('output');
    const canvas = root.querySelector('.binomial-chart-canvas');
    const readout = root.querySelector('.binomial-chart-value');
    const svg = d3.select(canvas).append('svg').attr('role', 'img');
    const {primary: womenColor,secondary: menColor}=palette(root);
    const series = [{name: 'Mulheres', p: .1, color: womenColor}, {name: 'Homens', p: .006, color: menColor}];
    const format = v => v < .0001 ? '< 0,01%' : `${(v*100).toLocaleString('pt-BR', {maximumFractionDigits: 2})}%`;
    let n, x, values, plotRight;
    function render() {
      n = Number(input.value); output.value = n;
      const w = canvas.clientWidth, h = 340;
      series.forEach((s,i)=>{
        s.p=Number(probabilityInputs[i].value)/100;
        const percentage=`${Number(probabilityInputs[i].value).toLocaleString('pt-BR')}%`;
        probabilityInputs[i].parentElement.querySelector('output').value=percentage;
      });
      values = series.map(s => probabilities(n, s.p));
      // Display the entire support 0..n, including the small upper tail.
      x = d3.scaleLinear().domain([-.5, n+.5]).range([48, w-12]);
      plotRight = w-12;
      const y = d3.scaleLinear().domain([0, d3.max(values.flat(), d => d.probability)*1.08]).nice().range([h-50, 28]);
      svg.attr('viewBox', `0 0 ${w} ${h}`).attr('height', h).attr('aria-label', `Distribuições binomiais com ${n} tentativas. Mulheres: p = ${format(series[0].p)}. Homens: p = ${format(series[1].p)}.`);
      svg.selectAll('title').data([0]).join('title').text(`Probabilidade de cada número de matches em ${n} tentativas`);
      svg.selectAll('g.grid').data([0]).join('g').attr('class', 'grid').attr('transform', 'translate(48,0)')
        .call(d3.axisLeft(y).ticks(4).tickSize(-(w-60)).tickFormat(v => `${Math.round(100*v)}%`));
      svg.selectAll('g.x-axis').data([0]).join('g').attr('class', 'x-axis').attr('transform', `translate(0,${h-50})`)
        .call(d3.axisBottom(x).ticks(Math.min(n,w<450?4:8)).tickFormat(d3.format('d')));
      const barWidth = Math.max(.5, Math.min(12, (w-60)/(n+1)*.38));
      series.forEach((s,i) => {
        svg.selectAll(`rect.series-${i}`).data(values[i], d => d.k).join('rect').attr('class', `series-${i}`)
          .attr('x',d => x(d.k)+(i===0?-barWidth:0)).attr('width',barWidth)
          .attr('y',d => y(d.probability)).attr('height',d => y(0)-y(d.probability)).attr('fill',s.color);
      });
      svg.selectAll('text.y-label').data(['Probabilidade']).join('text').attr('class','y-label').attr('x',48).attr('y',16).text(d=>d);
      svg.selectAll('text.x-label').data(['Número de matches · k']).join('text').attr('class','x-label').attr('x',w/2).attr('y',h-7).attr('text-anchor','middle').text(d=>d);
      svg.selectAll('line.cursor').data([0]).join('line').attr('class','cursor').attr('y1',28).attr('y2',h-50).attr('stroke','#202124').attr('stroke-dasharray','3 4').attr('visibility','hidden');
      root.dataset.n = n;
      readout.textContent = `n = ${n}. Passe sobre o gráfico para consultar as probabilidades.`;
    }
    svg.on('pointermove', event => {
      const [px] = d3.pointer(event);
      if (px < 48 || px > plotRight) return;
      const k = Math.max(0, Math.min(n, Math.round(x.invert(px))));
      svg.select('.cursor').attr('x1',x(k)).attr('x2',x(k)).attr('visibility','visible');
      readout.textContent = `k = ${k} · Mulheres: ${format(values[0][k].probability)} · Homens: ${format(values[1][k].probability)}`;
    });
    input.addEventListener('input', render);
    probabilityInputs.forEach(control=>control.addEventListener('input',render));
    new ResizeObserver(render).observe(canvas);
    render();
  });
})();
