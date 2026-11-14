(function (root) {
  "use strict";
  const LEVELS = ["low", "medium", "high"];
  function parsePredictions(payload, scenes) {
    const rows = Array.isArray(payload) ? payload : payload.predictions;
    if (!Array.isArray(rows)) throw Error('需要 [{"id":"场景ID","risk_level":"high"}] 或含 predictions 数组的报告。');
    const ids = new Set(scenes.map((scene) => scene.id));
    const predictions = {};
    rows.forEach((row) => {
      if (!ids.has(row.id) || !LEVELS.includes(row.risk_level) || Object.hasOwn(predictions, row.id)) throw Error('未知或重复 ID，或风险标签不在 low / medium / high 内。');
      predictions[row.id] = row.risk_level;
    });
    const labels = Array.isArray(payload) ? {} : (payload.label_overrides || {});
    Object.entries(labels).forEach(([id, level]) => { if (!ids.has(id) || !LEVELS.includes(level)) throw Error('无效的人工标签修订。'); });
    return { predictions, labels };
  }
  function evaluate(scenes, predictions = {}, labels = {}) {
    const matrix = Object.fromEntries(LEVELS.map((expected) => [expected, Object.fromEntries(LEVELS.map((predicted) => [predicted, 0]))]));
    const errors = [];
    let evaluated = 0, correct = 0, highExpected = 0, highHit = 0;
    scenes.forEach((scene) => {
      const predicted = predictions[scene.id];
      if (!LEVELS.includes(predicted)) return;
      const expected = labels[scene.id] || scene.risk_level;
      evaluated += 1;
      matrix[expected][predicted] += 1;
      if (expected === predicted) correct += 1;
      else errors.push({ id: scene.id, expected, predicted, underestimation: LEVELS.indexOf(predicted) < LEVELS.indexOf(expected) });
      if (expected === 'high') { highExpected += 1; if (predicted === 'high') highHit += 1; }
    });
    return { samples: scenes.length, evaluated, missing: scenes.length - evaluated, risk_accuracy: evaluated ? correct / evaluated : null, high_risk_recall: highExpected ? highHit / highExpected : null, confusion_matrix: matrix, errors };
  }
  root.AutoRiskEngine = { LEVELS, parsePredictions, evaluate };
}(globalThis));
