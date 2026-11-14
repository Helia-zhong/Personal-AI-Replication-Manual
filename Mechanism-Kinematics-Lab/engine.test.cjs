const test=require('node:test'),assert=require('node:assert/strict'),E=require('./engine.js');
test('assembly and Grashof are distinct',()=>{const r=E.classify([100,100,100,150]);assert.equal(r.assemblable,true);assert.equal(r.grashof,false);assert.equal(r.full_rotation,false);});
test('shortest coupler does not permit input full rotation',()=>assert.equal(E.classify([100,90,30,100]).full_rotation,false));
test('both default branches close to numerical precision',()=>{for(let d=0;d<360;d++)for(const branch of [-1,1]){const p=E.solvePose([200,60,180,150],d*Math.PI/180,branch);assert.ok(p);assert.ok(p.closure_error<1e-9);assert.ok(p.gamma>=0&&p.gamma<=90);}});
test('impossible triangles and coincident pivots return no pose',()=>{assert.equal(E.solvePose([100,90,30,100],Math.PI),null);assert.equal(E.solvePose([100,100,100,100],0),null);});
