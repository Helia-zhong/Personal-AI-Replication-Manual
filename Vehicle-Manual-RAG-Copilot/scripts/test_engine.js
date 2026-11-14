const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../web/engine.js');
const E = globalThis.VehicleManualEngine;
const chunks = E.parseManual(fs.readFileSync(path.join(__dirname, '../docs/manual.md'), 'utf8'));
assert.equal(chunks.length, 8);
for (const [query, title] of Object.entries({ '胎压报警怎么办': '胎压报警', '自动泊车时要注意什么': '自动泊车', '自适应巡航什么时候需要接管': '自适应巡航', '刹车踏板变硬怎么办': '制动系统报警', '水温过高怎么处理': '冷却液温度过高', '12V电池报警': '低压蓄电池报警' })) {
  const result = E.answer(query, chunks);
  assert.equal(result.abstained, false);
  assert.equal(result.sources[0].title, title);
}
for (const query of ['', '今天北京天气怎么样', '我的银行账户如何取消', '写一首关于车辆的诗', '如何打开车载投影仪', '?', '车']) {
  const result = E.answer(query, chunks);
  assert.equal(result.abstained, true);
  assert.deepEqual(result.sources, []);
}
console.log('Vehicle RAG: 13 query cases and 27 assertions passed');
