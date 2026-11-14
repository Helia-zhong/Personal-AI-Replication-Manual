(function (root) {
  "use strict";
  function tokenize(text) {
    let lower = text.toLowerCase();
    Object.entries({ "刹车": "制动", "水温": "冷却液温度", acc: "自适应巡航", lka: "车道保持" }).forEach(([alias, canonical]) => { lower = lower.replaceAll(alias, canonical); });
    const words = lower.match(/[a-z0-9]+/g) || [];
    const pairs = (lower.match(/[\u4e00-\u9fff]+/g) || []).flatMap((run) => Array.from({ length: Math.max(0, run.length - 1) }, (_, index) => run.slice(index, index + 2)));
    return words.concat(pairs);
  }
  function parseManual(raw) {
    return raw.replace(/\r/g, "").split("\n## ").slice(1).map((section) => {
      const [title, ...body] = section.trim().split("\n");
      return { title: title.trim(), text: body.join("\n").trim() };
    });
  }
  function retrieve(query, chunks, topK = 3) {
    const indexed = chunks.map((chunk) => ({ ...chunk, tokens: tokenize(`${chunk.title}\n${chunk.text}`) }));
    const df = {};
    indexed.forEach((chunk) => new Set(chunk.tokens).forEach((term) => { df[term] = (df[term] || 0) + 1; }));
    const queryTokens = tokenize(query);
    const terms = [...new Set(queryTokens)];
    if (!terms.length) return [];
    return indexed.map((chunk) => {
      const matched = terms.filter((term) => chunk.tokens.includes(term)).sort();
      let score = 0;
      matched.forEach((term) => { score += queryTokens.filter((t) => t === term).length * chunk.tokens.filter((t) => t === term).length * (Math.log((chunks.length + 1) / (df[term] + 1)) + 1); });
      return { title: chunk.title, text: chunk.text, score: Number((score / Math.max(chunk.tokens.length, 1) ** 0.45).toFixed(4)), matched_terms: matched, query_coverage: Number((matched.length / terms.length).toFixed(4)) };
    }).filter((hit) => hit.score > 0).sort((a, b) => b.score - a.score).slice(0, topK);
  }
  function answer(query, chunks) {
    const hits = retrieve(query, chunks).filter((hit) => hit.matched_terms.length >= 2 && hit.query_coverage >= 0.25);
    if (!hits.length) return { answer: "手册资料中没有找到足够相关的内容。请换一种问法，或补充车辆型号、报警提示和具体场景。", confidence: "low", sources: [], abstained: true, reason: "insufficient_evidence" };
    return { answer: `根据《${hits[0].title}》部分：${hits[0].text}`, confidence: hits[0].query_coverage >= 0.5 ? "high" : "medium", sources: hits, abstained: false, reason: "lexical_evidence" };
  }
  root.VehicleManualEngine = { tokenize, parseManual, retrieve, answer };
}(globalThis));
