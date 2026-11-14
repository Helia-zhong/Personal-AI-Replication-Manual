(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.MechanismEngine=factory();})(typeof self!=='undefined'?self:this,function(){
  'use strict';
  function classify(lengths) {
    if(lengths.length!==4 || lengths.some(v=>!Number.isFinite(v)||v<=0)) throw Error('请输入四个正数杆长');
    const [g,a,b,c]=lengths, s=Math.min(...lengths),l=Math.max(...lengths),sum=lengths.reduce((v,n)=>v+n,0);
    const assemblable=l<sum-l,grashof=s+l<=sum-s-l+1e-9;
    return {assemblable,grashof,full_rotation:assemblable&&Math.abs(g-a)>=Math.abs(b-c)-1e-9&&g+a<=b+c+1e-9,
      critical:Math.abs(s+l-(sum-s-l))<1e-9,
      kind:!assemblable?'无法构成非退化四杆机构':!grashof?'非 Grashof 双摇杆':g===s?'双曲柄':b===s?'双摇杆（最短杆为连杆）':'曲柄摇杆'};
  }
  function solvePose(lengths,angle,branch=-1) {
    classify(lengths);
    const [g,a,b,c]=lengths,bx=a*Math.cos(angle),by=a*Math.sin(angle),d=Math.hypot(bx-g,by);
    if(d<1e-10||d>b+c+1e-9||d<Math.abs(b-c)-1e-9)return null;
    const alpha=Math.acos(Math.max(-1,Math.min(1,(c*c+d*d-b*b)/(2*c*d))));
    const theta4=Math.atan2(by,bx-g)+(branch>0?1:-1)*alpha,cx=g+c*Math.cos(theta4),cy=c*Math.sin(theta4),theta3=Math.atan2(cy-by,cx-bx);
    return {B:[bx,by],C:[cx,cy],P:[(bx+cx)/2,(by+cy)/2],theta3,theta4,
      gamma:Math.acos(Math.min(1,Math.abs(Math.cos(theta3-theta4))))*180/Math.PI,
      closure_error:Math.max(Math.abs(Math.hypot(cx-bx,cy-by)-b),Math.abs(Math.hypot(cx-g,cy)-c))};
  }
  return {classify,solvePose};
});
