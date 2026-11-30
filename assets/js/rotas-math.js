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
  return {cost,rows,columns,greedy,greedyEvents,maximumEvents};
});
