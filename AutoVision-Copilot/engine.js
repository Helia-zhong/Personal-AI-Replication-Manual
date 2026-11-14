(function (root) {
  "use strict";
  function pixelStatistics(data) {
    let sum = 0, squares = 0, dark = 0, bright = 0;
    const count = data.length / 4;
    if (!count) throw Error('图像没有可读取像素。');
    for (let index = 0; index < data.length; index += 4) {
      const luminance = 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
      sum += luminance; squares += luminance * luminance;
      if (luminance < 25) dark += 1;
      if (luminance > 230) bright += 1;
    }
    const mean = sum / count;
    return { mean_luminance: Number(mean.toFixed(2)), luminance_std: Number(Math.sqrt(Math.max(0, squares / count - mean * mean)).toFixed(2)), dark_pixel_ratio: Number((dark / count).toFixed(4)), bright_pixel_ratio: Number((bright / count).toFixed(4)), sampled_pixels: count };
  }
  function analyze(annotation, question) {
    const { speed_kmh: speed, distance_m: distance, pedestrian_conflict: pedestrian, signal, visibility } = annotation;
    if (speed !== null && (!Number.isFinite(speed) || speed < 0 || speed > 200)) throw Error('车速必须在 0–200 km/h 内，未知时留空。');
    if (distance !== null && (!Number.isFinite(distance) || distance <= 0 || distance > 200)) throw Error('车距必须在 0–200 m 内，未知时留空。');
    if (!['unknown', 'red', 'yellow', 'green'].includes(signal) || !['unknown', 'clear', 'low'].includes(visibility)) throw Error('无效场景标注。');
    const evidence = [], rules = [];
    let risk = 'undetermined';
    const headway = speed > 0 && distance !== null ? distance / (speed / 3.6) : null;
    if (signal !== 'unknown') evidence.push(`人工标注信号灯：${{ red: '红灯', yellow: '黄灯', green: '绿灯' }[signal]}`);
    if (pedestrian) { evidence.push('人工确认：行人进入冲突路径'); rules.push('行人冲突 → 需停车复核'); risk = 'high'; }
    if (signal === 'red') { rules.push('红灯 → 需停车复核'); risk = 'high'; }
    if (visibility === 'low') { evidence.push('人工标注：能见度低'); rules.push('低能见度 → 需额外观察'); if (risk !== 'high') risk = 'medium'; }
    if (headway !== null) {
      evidence.push(`人工输入车速 ${speed} km/h、车距 ${distance} m → 时间车距 ${headway.toFixed(2)} s`);
      if (headway < 2) { rules.push(`时间车距 < 2 s → ${headway < 1 ? '高' : '中'}关注（演示阈值）`); if (headway < 1) risk = 'high'; else if (risk !== 'high') risk = 'medium'; }
    }
    let response = '这些输入无法确认画面中的对象数量、信号灯或车道状态；需要人工补充标注。';
    if (/信号|红绿灯|红灯|绿灯/.test(question)) response = signal === 'unknown' ? '信号灯尚未标注，无法判断颜色。' : `你标注的信号为${{ red: '红灯', yellow: '黄灯', green: '绿灯' }[signal]}，未通过图像验证。`;
    else if (/车距|距离|跟车/.test(question)) response = headway === null ? '请补充非零车速与前车距离，才能计算时间车距。' : `按你的输入，时间车距为 ${headway.toFixed(2)} s；单帧像素不能测出实际距离。`;
    else if (/行人/.test(question)) response = pedestrian ? '你已标注行人进入冲突路径，规则要求停车复核。' : '尚无已确认的行人冲突标注，不能据此推断画面没有行人。';
    else if (/风险|建议|注意|安全/.test(question)) response = rules.length ? rules.join('；') : '现有输入未触发阈值；整体风险仍无法确认。';
    return { risk, response, evidence, rules, headway_sec: headway === null ? null : Number(headway.toFixed(3)), method: 'manual annotations + deterministic rules; no vision model' };
  }
  root.AutoVisionEngine = { pixelStatistics, analyze };
}(globalThis));
