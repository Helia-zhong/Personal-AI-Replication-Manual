const assert = require('node:assert/strict');
require('./engine.js');
const E = globalThis.AutoVisionEngine;
const unknown = { speed_kmh: null, distance_m: null, signal: 'unknown', visibility: 'unknown', pedestrian_conflict: false };
assert.equal(E.analyze(unknown, '信号灯是什么状态').risk, 'undetermined');
assert.match(E.analyze(unknown, '行人在哪里').response, /不能据此推断/);
assert.equal(E.analyze({ ...unknown, speed_kmh: 72, distance_m: 10 }, '跟车距离').headway_sec, 0.5);
assert.equal(E.analyze({ ...unknown, speed_kmh: 72, distance_m: 10 }, '风险').risk, 'high');
assert.equal(E.analyze({ ...unknown, signal: 'red' }, '风险').risk, 'high');
assert.throws(() => E.analyze({ ...unknown, speed_kmh: -1 }, '风险'));
assert.equal(E.pixelStatistics(new Uint8ClampedArray([0, 0, 0, 255])).dark_pixel_ratio, 1);
assert.equal(E.pixelStatistics(new Uint8ClampedArray([255, 255, 255, 255])).bright_pixel_ratio, 1);
assert.equal(E.pixelStatistics(new Uint8ClampedArray([255, 255, 255, 255])).luminance_std, 0);
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const messages = [];
const chat = { querySelector: () => null, appendChild: message => messages.push(message) };
const sandbox = { document: {
  getElementById: id => id === 'chatArea' ? chat : { addEventListener() {} },
  createElement: () => {
    const element = { style: {} };
    Object.defineProperty(element, 'innerHTML', { set() { throw Error('Unsafe HTML rendering'); } });
    return element;
  }
} };
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const inline = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(match => match[1].trim())[1];
vm.createContext(sandbox);
vm.runInContext(inline, sandbox);
const malicious = '<img src=x onerror="globalThis.hacked=true">';
sandbox.addMessage('user', malicious);
assert.equal(messages[0].textContent, malicious);
assert.equal(sandbox.hacked, undefined);
console.log('AutoVision: 11 assertions passed, including plain-text rendering');
