const test=require('node:test'),assert=require('node:assert/strict'),E=require('./engine.js');
const base={startX:0,startY:0,endX:7.2,endY:2.2,startYaw:0,endYaw:Math.PI/2,slotWidth:2.6};
test('quintic meets endpoint positions and tangent headings',()=>{const p=E.makePath(base);assert.ok(Math.hypot(p[0].x,p[0].y)<1e-9);assert.ok(Math.hypot(p.at(-1).x-7.2,p.at(-1).y-2.2)<1e-9);assert.ok(Math.abs(p[0].yaw)<1e-9);assert.ok(Math.abs(p.at(-1).yaw-Math.PI/2)<1e-9);});
test('heading input changes geometry',()=>{const a=E.makePath(base),b=E.makePath({...base,startYaw:.4});assert.notEqual(a[100].y,b[100].y);});
test('vehicle heading follows finite difference path tangent',()=>{const p=E.makePath(base);for(let i=1;i<p.length-1;i++){const yaw=Math.atan2(p[i+1].y-p[i-1].y,p[i+1].x-p[i-1].x);assert.ok(Math.abs(Math.atan2(Math.sin(yaw-p[i].yaw),Math.cos(yaw-p[i].yaw)))<.01);}});
test('straight route meets curvature and narrow slot has negative clearance',()=>{const q={...base,endY:0,endYaw:0};assert.ok(E.pathStats(E.makePath(q),q).geometryWithinLimits);const bad={...q,slotWidth:1.6};assert.ok(E.pathStats(E.makePath(bad),bad).clearance<0);});
test('tight turn is explicitly outside steering limit',()=>{assert.equal(E.pathStats(E.makePath({...base,endX:1,endY:1}),base).geometryWithinLimits,false);});
