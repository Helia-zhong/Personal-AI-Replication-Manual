const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('./engine.js');
const scene = (start, goal, obstacles=[]) => ({start,goal,obstacles});
test('diagonal corner trap is unreachable',()=>assert.equal(E.astar(scene([0,0],[1,1],[{x:1,y:0,w:1,h:1},{x:0,y:1,w:1,h:1}]),2,2).path.length,0));
test('invalid and blocked endpoints return no route',()=>{
  assert.equal(E.astar(scene([-1,0],[2,2]),3,3).path.length,0);
  assert.equal(E.astar(scene([0,0],[2,2],[{x:0,y:0,w:1,h:1}]),3,3).path.length,0);
  assert.equal(E.astar(scene([0,0],[3,2]),3,3).path.length,0);
});
test('free map returns an optimal diagonal path',()=>{
  const p=E.astar(scene([0,0],[4,4]),5,5).path;
  assert.equal(p.length,5);assert.deepEqual(p[0],[0,0]);assert.deepEqual(p.at(-1),[4,4]);
});
