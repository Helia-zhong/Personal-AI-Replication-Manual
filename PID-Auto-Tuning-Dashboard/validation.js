(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PIDValidation=factory();})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  // These combinations are deliberately absent from the PSO cost function.
  const HELDOUT_CASES=Object.freeze([
    {name:'heavy-low-damping',label:{zh:'惯量 +30%，阻尼 −25%',en:'Inertia +30%, damping −25%'},plant:{J:1.3,B:3}},
    {name:'stiff-heavy',label:{zh:'惯量 +15%，刚度 +30%',en:'Inertia +15%, stiffness +30%'},plant:{J:1.15,Ks:3.9}},
    {name:'strong-load',label:{zh:'负载 +50%，5s 施加',en:'Load +50%, applied at 5s'},plant:{loadStep:45,loadAt:5}}
  ]);
  function evaluate(engine,gains,target){return HELDOUT_CASES.map(c=>({...c,metrics:engine.metrics(engine.simulate(gains,target,c.plant))}));}
  return {HELDOUT_CASES,evaluate};
});
