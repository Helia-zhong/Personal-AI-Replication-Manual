(() => {
  const $=id=>document.getElementById(id),E=MechanismEngine;
  let playing=false,last=0;
  function render(){
    const lengths=['l1','l2','l3','l4'].map(id=>+$(id).value),angle=+$('angle').value,branch=+$('branch').value;
    $('angleValue').textContent=angle+'°';
    const canvas=$('mechanism'),rect=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1;
    canvas.width=rect.width*dpr;canvas.height=rect.height*dpr;
    const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,rect.width,rect.height);
    try{
      const info=E.classify(lengths),poses=Array.from({length:360},(_,i)=>E.solvePose(lengths,i*Math.PI/180,branch)),valid=poses.filter(Boolean),pose=E.solvePose(lengths,angle*Math.PI/180,branch);
      $('status').textContent=info.kind+'；'+(info.grashof?'满足':'不满足')+' Grashof；'+(info.full_rotation?'输入杆存在整周位置解':'输入杆存在不可达角度')+(info.critical?'。临界共线构型存在奇异位形。':'。');
      $('valid').textContent=valid.length+' / 360';
      $('gamma').textContent=valid.length?Math.min(...valid.map(p=>p.gamma)).toFixed(2)+'°':'—';
      $('residual').textContent=valid.length?Math.max(...valid.map(p=>p.closure_error)).toExponential(1)+' mm':'—';
      $('pose').textContent=pose?`当前传动角 ${pose.gamma.toFixed(2)}°；${pose.gamma<40?'低于 40° 参考阈值':'达到 40° 参考阈值'}。`:'当前角度无唯一闭合解，不绘制伪姿态。';
      const points=[[0,0],[lengths[0],0],...valid.flatMap(p=>[p.B,p.C,p.P])];
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
      const scale=Math.min((rect.width-70)/Math.max(1,xmax-xmin),(rect.height-70)/Math.max(1,ymax-ymin));
      const xy=p=>[(rect.width-(xmax-xmin)*scale)/2+(p[0]-xmin)*scale,(rect.height+(ymax-ymin)*scale)/2-(p[1]-ymin)*scale];
      ctx.strokeStyle='#dc6570';ctx.lineWidth=1.5;ctx.beginPath();let gap=true;
      poses.forEach(p=>{if(!p){gap=true;return;}const [x,y]=xy(p.P);if(gap)ctx.moveTo(x,y);else ctx.lineTo(x,y);gap=false;});ctx.stroke();
      if(pose){const links=[[[0,0],[lengths[0],0],'#89938d'],[[0,0],pose.B,'#3875c1'],[pose.B,pose.C,'#147d64'],[pose.C,[lengths[0],0],'#c48324']];
        links.forEach(([a,b,color])=>{ctx.beginPath();ctx.moveTo(...xy(a));ctx.lineTo(...xy(b));ctx.strokeStyle=color;ctx.lineWidth=5;ctx.stroke();[a,b].forEach(p=>{ctx.beginPath();ctx.arc(...xy(p),5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();});});}
    }catch(error){$('status').textContent=error.message;$('valid').textContent='—';$('gamma').textContent='—';$('residual').textContent='—';$('pose').textContent='请输入有效杆长。';}
  }
  ['l1','l2','l3','l4','angle','branch'].forEach(id=>$(id).addEventListener('input',render));
  $('play').addEventListener('click',()=>{playing=!playing;$('play').textContent=playing?'暂停扫描':'播放整周角度扫描';});
  function tick(time){if(playing&&time-last>45){$('angle').value=(+$('angle').value+1)%360;render();last=time;}requestAnimationFrame(tick);}requestAnimationFrame(tick);
  window.addEventListener('resize',render);render();
})();
