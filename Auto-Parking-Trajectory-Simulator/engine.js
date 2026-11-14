(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.TrajectoryEngine=factory();})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  const VEHICLE=Object.freeze({length:4.35,width:1.86,wheelbase:2.65,maxSteer:35*Math.PI/180,slotLength:5.2});
  function coefficients(a,b,da,db){const d=b-a;return [a,da,0,10*d-6*da-4*db,-15*d+8*da+7*db,6*d-3*da-3*db];}
  function sample(c,t){return {p:c.reduce((s,v,i)=>s+v*t**i,0),d:c.reduce((s,v,i)=>s+(i?i*v*t**(i-1):0),0),dd:c.reduce((s,v,i)=>s+(i>1?i*(i-1)*v*t**(i-2):0),0)};}
  function makePath(p){
    const distance=Math.hypot(p.endX-p.startX,p.endY-p.startY);
    if(distance<1e-6)throw Error('起点和终点必须不同');
    const tangent=distance*1.2;
    const cx=coefficients(p.startX,p.endX,tangent*Math.cos(p.startYaw),tangent*Math.cos(p.endYaw));
    const cy=coefficients(p.startY,p.endY,tangent*Math.sin(p.startYaw),tangent*Math.sin(p.endYaw));
    return Array.from({length:241},(_,i)=>{
      const s=i/240,x=sample(cx,s),y=sample(cy,s),speed=Math.hypot(x.d,y.d);
      return {x:x.p,y:y.p,yaw:Math.atan2(y.d,x.d),s,speed,curvature:speed<1e-7?Infinity:Math.abs(x.d*y.dd-y.d*x.dd)/speed**3};
    });
  }
  function pathStats(points,p){
    const maxK=Math.max(...points.map(v=>v.curvature));
    const limit=Math.tan(VEHICLE.maxSteer)/VEHICLE.wheelbase;
    const clearance=(p.slotWidth-VEHICLE.width)/2;
    let yawDelta=0;for(let i=1;i<points.length;i++)yawDelta+=Math.abs(Math.atan2(Math.sin(points[i].yaw-points[i-1].yaw),Math.cos(points[i].yaw-points[i-1].yaw)));
    return {length:points.reduce((v,q,i)=>v+(i?Math.hypot(q.x-points[i-1].x,q.y-points[i-1].y):0),0),maxK,yawDelta:yawDelta*180/Math.PI,clearance,
      curvatureLimit:limit,minRadius:maxK>0?1/maxK:Infinity,geometryWithinLimits:maxK<=limit&&clearance>=0};
  }
  return {VEHICLE,makePath,pathStats};
});
