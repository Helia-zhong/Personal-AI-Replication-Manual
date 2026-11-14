(function(root,factory){root.MotorAlarm=factory();})(globalThis,function(){
  'use strict';
  // A separate clear threshold avoids flapping around the 80 C raise threshold.
  function create(){
    let warning=false;
    return {update(temperature){
      if(!Number.isFinite(temperature))throw Error('Temperature must be finite');
      const before=warning;
      if(!warning&&temperature>80)warning=true;
      else if(warning&&temperature<77)warning=false;
      return {warning,transition:warning===before?null:warning?'raised':'recovered'};
    }};
  }
  function scenario(name='recovery',seed=7){
    let state=seed>>>0,temperature=50;
    const rng=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
    const alarm=create();
    return Array.from({length:180},(_,time)=>{
      const target=name==='normal'?65:name==='overheat'||time<90?90:60;
      temperature+=.08*(target-temperature)+(rng()-.5)*.2;
      const result=alarm.update(temperature);
      return {time,rpm:1550+Math.round((rng()-.5)*10),temp:temperature,...result};
    });
  }
  return {create,scenario};
});
