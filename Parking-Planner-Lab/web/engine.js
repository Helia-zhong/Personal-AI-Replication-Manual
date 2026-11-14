(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ParkingEngine=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
    function obstacleSet(rects) {
      const set = new Set();
      rects.forEach(rect => {
        for (let x = rect.x; x < rect.x + rect.w; x += 1) {
          for (let y = rect.y; y < rect.y + rect.h; y += 1) {
            set.add(`${x},${y}`);
          }
        }
      });
      return set;
    }

    function neighbors(point, blocked, width, height) {
      const [x, y] = point;
      const result = [];
      for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height || blocked.has(`${nx},${ny}`)) continue;
        if (dx && dy && (blocked.has(`${x + dx},${y}`) || blocked.has(`${x},${y + dy}`))) continue;
        result.push([nx, ny]);
      }
      return result;
    }

    function dist(a, b) {
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    }

    function key(p) {
      return `${p[0]},${p[1]}`;
    }

    function astar(scene, width = 30, height = 18) {
      const blocked = obstacleSet(scene.obstacles);
      const start = scene.start;
      const goal = scene.goal;
      const valid = p => p.length === 2 && p.every(Number.isInteger) && p[0] >= 0 && p[0] < width && p[1] >= 0 && p[1] < height && !blocked.has(key(p));
      if (width <= 0 || height <= 0 || !valid(start) || !valid(goal)) return {path:[],visited:[]};
      const closed = new Set();
      const open = [{ p: start, f: 0 }];
      const came = new Map([[key(start), null]]);
      const cost = new Map([[key(start), 0]]);
      const visited = [];

      while (open.length) {
        open.sort((a, b) => a.f - b.f);
        const current = open.shift().p;
        if (closed.has(key(current))) continue;
        closed.add(key(current));
        visited.push(current);
        if (key(current) === key(goal)) break;

        for (const next of neighbors(current, blocked, width, height)) {
          const nk = key(next);
          if (blocked.has(nk)) continue;
          const newCost = cost.get(key(current)) + dist(current, next);
          if (!cost.has(nk) || newCost < cost.get(nk)) {
            cost.set(nk, newCost);
            came.set(nk, current);
            open.push({ p: next, f: newCost + dist(next, goal) });
          }
        }
      }

      const path = [];
      let cur = goal;
      if (!came.has(key(goal))) return { path, visited };
      while (cur) {
        path.push(cur);
        cur = came.get(key(cur));
      }
      path.reverse();
      return { path, visited };
    }

    function simplify(path) {
      if (path.length <= 2) return path;
      const out = [path[0]];
      let lastDir = null;
      for (let i = 1; i < path.length; i += 1) {
        const dir = [path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]].join(',');
        if (lastDir && dir !== lastDir) out.push(path[i - 1]);
        lastDir = dir;
      }
      out.push(path[path.length - 1]);
      return out;
    }

    function smooth(points) {
      if (points.length < 2) return points;
      const smoothed = [];
      for (let i = 0; i < points.length - 1; i += 1) {
        const a = points[i];
        const b = points[i + 1];
        const steps = Math.max(6, Math.round(dist(a, b) * 4));
        for (let j = 0; j < steps; j += 1) {
          const t = j / steps;
          const ease = t * t * (3 - 2 * t);
          smoothed.push([a[0] + (b[0] - a[0]) * ease, a[1] + (b[1] - a[1]) * ease]);
        }
      }
      smoothed.push(points[points.length - 1]);
      return smoothed;
    }


return {astar, simplify, smooth, dist};
});
