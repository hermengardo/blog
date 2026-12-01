/* Integer tenths keep every subtraction in the article exact. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.RotasMath=factory();
})(typeof globalThis==='object'?globalThis:this,function(){
  function cost(a,byRow=false){const maximum=Math.max(...a.flat());return a.map(row=>row.map(v=>(byRow?Math.max(...row):maximum)-v));}
  function rows(a){return a.map(row=>row.map(v=>v-Math.min(...row)));}
  function columns(a){const mins=a[0].map((_,j)=>Math.min(...a.map(row=>row[j])));return a.map(row=>row.map((v,j)=>v-mins[j]));}
  function greedy(a){
    const choices=a.map(row=>row.indexOf(Math.max(...row))),trace=[choices.slice()],locked=new Set();
    for(let round=0;round<a.length;round++){
      const collisions=[];
      for(let c=0;c<a.length;c++){
        const contenders=choices.map((v,r)=>v===c?r:-1).filter(r=>r>=0);
        if(contenders.length>1){
          contenders.sort((r,s)=>a[s][c]-a[r][c]||r-s);
          locked.add(c);collisions.push(...contenders.slice(1));
        }
      }
      if(!collisions.length)break;
      collisions.forEach(r=>{let best=-1;for(let c=0;c<a.length;c++)if(!locked.has(c)&&(best<0||a[r][c]>a[r][best]))best=c;choices[r]=best;});
      trace.push(choices.slice());
    }
    return trace;
  }
  function greedyEvents(a){
    const choices=a.map(row=>row.indexOf(Math.max(...row))),events=[],locked=new Map();
    const emit=(kind,row,extra={})=>events.push({kind,row,choices:choices.slice(),...extra});
    emit('start',0);
    for(let round=0;round<a.length;round++){
      const losers=[];
      if(round>0)for(let c=0;c<a.length;c++){
        const owners=choices.map((v,r)=>v===c?r:-1).filter(r=>r>=0);
        if(owners.length===1)locked.set(c,owners[0]);
      }
      for(let c=0;c<a.length;c++){
        const contenders=choices.map((v,r)=>v===c?r:-1).filter(r=>r>=0);
        if(contenders.length<2)continue;
        let winner=contenders[0];emit('inspect',winner,{route:c});
        for(const candidate of contenders.slice(1)){
          const opponent=winner;if(a[candidate][c]>a[winner][c])winner=candidate;
          emit('compare',candidate,{route:c,opponent,winner});
        }
        locked.set(c,winner);emit('keep',winner,{route:c});
        losers.push(...contenders.filter(r=>r!==winner));
      }
      if(!losers.length)break;
      for(const row of losers){
        let best=-1;emit('search',row);
        for(let c=0;c<a.length;c++){
          if(locked.has(c)){emit('skip',row,{route:c,owner:locked.get(c)});continue;}
          const previous=best;if(best<0||a[row][c]>a[row][best])best=c;
          emit('scan',row,{route:c,previous,best});
        }
        choices[row]=best;emit('assign',row,{route:best});
      }
    }
    emit('done',0);return events;
  }
  function maximumEvents(a){
    let best=-Infinity,bestRow=0,bestCol=0;
    return a.flatMap((row,r)=>row.map((value,c)=>{
      const previous=Number.isFinite(best)?best:null;
      if(value>best){best=value;bestRow=r;bestCol=c;}
      return {row:r,col:c,value,previous,best,bestRow,bestCol};
    }));
  }
  /* Augmenting paths resolve competing zeros without fixing a greedy choice. */
  function zeroMatching(a){
    const owners=Array(a.length).fill(-1),assignment=Array(a.length).fill(-1);
    function augment(row,seen){
      for(let col=0;col<a.length;col++){
        if(a[row][col]!==0||seen.has(col))continue;
        seen.add(col);
        if(owners[col]<0||augment(owners[col],seen)){owners[col]=row;return true;}
      }
      return false;
    }
    a.forEach((_,row)=>augment(row,new Set()));
    owners.forEach((row,col)=>{if(row>=0)assignment[row]=col;});
    return assignment;
  }
  function hungarianEvents(a){
    const n=a.length;
    if(!n||a.some(row=>row.length!==n||row.some(value=>!Number.isFinite(value))))throw new Error('A matriz de custos deve ser quadrada e finita.');
    const values=a.map(row=>row.slice()),events=[];
    let assignment=Array(n).fill(-1),markedRows=new Set(),markedCols=new Set(),coverRows=[],coverCols=[];
    function emit(kind,step,extra={}){
      events.push({kind,step,values:values.map(row=>row.slice()),assignment:assignment.slice(),
        markedRows:[...markedRows],markedCols:[...markedCols],coverRows:coverRows.slice(),coverCols:coverCols.slice(),...extra});
    }
    emit('start','rows');
    for(let row=0;row<n;row++){
      const amount=Math.min(...values[row]);emit('row-minimum','rows',{row,amount});
      values[row]=values[row].map(value=>value-amount);emit('row-reduce','rows',{row,amount});
    }
    for(let col=0;col<n;col++){
      const amount=Math.min(...values.map(row=>row[col]));emit('column-minimum','columns',{col,amount});
      values.forEach(row=>{row[col]-=amount;});emit('column-reduce','columns',{col,amount});
    }
    while(true){
      markedRows=new Set();markedCols=new Set();coverRows=[];coverCols=[];
      const matching=zeroMatching(values);assignment=Array(n).fill(-1);emit('match-start','match');
      matching.forEach((col,row)=>{if(col>=0){assignment[row]=col;emit('assign','match',{row,col});}});
      if(assignment.every(col=>col>=0)){emit('done','done');return events;}
      assignment.forEach((col,row)=>{if(col<0){markedRows.add(row);emit('mark-free-row','mark-rows',{row});}});
      let changed=true;
      while(changed){
        changed=false;
        for(const row of markedRows)for(let col=0;col<n;col++){
          if(values[row][col]===0&&!markedCols.has(col)){
            markedCols.add(col);changed=true;emit('mark-column','mark-columns',{col});
          }
        }
        assignment.forEach((col,row)=>{
          if(markedCols.has(col)&&!markedRows.has(row)){
            markedRows.add(row);changed=true;emit('mark-assigned-row','mark-assigned',{row});
          }
        });
      }
      coverRows=Array.from({length:n},(_,row)=>row).filter(row=>!markedRows.has(row));coverCols=[...markedCols];
      emit('cover','cover');
      const amount=Math.min(...values.flatMap((row,r)=>row.filter((_,col)=>markedRows.has(r)&&!markedCols.has(col))));
      emit('minimum','minimum',{amount});
      for(const row of markedRows){values[row]=values[row].map(value=>value-amount);emit('subtract','subtract',{row,amount});}
      for(const col of markedCols){values.forEach(row=>{row[col]+=amount;});emit('add','add',{col,amount});}
      emit('repeat','repeat');
    }
  }
  function trackingFrames(frames){
    let positions=frames[0].map(point=>point.slice());
    return frames.map((detections,index)=>{
      const costs=index?positions.map(point=>detections.map(next=>Math.round(1000*Math.hypot(next[0]-point[0],next[1]-point[1])))):null;
      const assignment=index?hungarianEvents(costs).at(-1).assignment:positions.map((_,i)=>i);
      positions=assignment.map(col=>detections[col].slice());
      return {positions,detections:detections.map(point=>point.slice()),assignment,costs};
    });
  }
  return {cost,rows,columns,greedy,greedyEvents,maximumEvents,zeroMatching,hungarianEvents,trackingFrames};
});
