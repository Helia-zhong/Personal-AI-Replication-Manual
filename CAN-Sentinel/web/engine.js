(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CANEngine = factory();
})(typeof self !== 'undefined' ? self : this, function() {
  'use strict';
  const signals = ['speed_kph', 'rpm', 'throttle_pct', 'brake_pct', 'steering_deg', 'yaw_rate_dps', 'battery_v', 'coolant_temp_c'];
    function rngFactory(baseSeed) {
      let s = baseSeed >>> 0;
      return () => {
        s = (1664525 * s + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }

    function noise(rand, amp) {
      return (rand() * 2 - 1) * amp;
    }

    function generateTrace(scenario, count = 180, baseSeed = 42) {
      const rand = rngFactory(baseSeed);
      const frames = [];
      for (let i = 0; i < count; i += 1) {
        const t = +(i * 0.2).toFixed(2);
        let speed = 42 + 12 * Math.sin(i / 26) + noise(rand, 1.2);
        let throttle = 28 + 18 * Math.sin(i / 35 + 0.8) + noise(rand, 2.5);
        let brake = Math.max(0, 8 * Math.sin(i / 21 - 1.4) + noise(rand, 1.0));
        const steering = 9 * Math.sin(i / 18) + noise(rand, 1.2);
        let yaw = steering * 0.18 + noise(rand, 0.8);
        let rpm = 850 + speed * 35 + throttle * 7 + noise(rand, 50);
        let battery = 13.6 + noise(rand, 0.08);
        let coolant = 82 + 2.5 * Math.sin(i / 45) + noise(rand, 0.3);

        if (scenario === 'voltage_drop' && i >= 70 && i <= 112) battery -= 2.2 + 0.35 * Math.sin(i / 7);
        if (scenario === 'pedal_conflict' && i >= 82 && i <= 124) {
          throttle = 72 + noise(rand, 4);
          brake = 46 + noise(rand, 3);
        }
        if (scenario === 'steering_mismatch' && i >= 60 && i <= 118) yaw = -steering * 0.08 + noise(rand, 0.5);
        if (scenario === 'thermal_rise' && i >= 65) coolant += (i - 64) * 0.14;
        if (scenario === 'sensor_spike' && [48, 49, 96, 97, 144].includes(i)) {
          rpm += 1400 + noise(rand, 90);
          speed += 12 + rand() * 6;
        }

        frames.push({
          timestamp_s: t,
          speed_kph: +Math.max(0, speed).toFixed(2),
          rpm: +Math.max(0, rpm).toFixed(1),
          throttle_pct: +Math.min(100, Math.max(0, throttle)).toFixed(1),
          brake_pct: +Math.min(100, Math.max(0, brake)).toFixed(1),
          steering_deg: +steering.toFixed(2),
          yaw_rate_dps: +yaw.toFixed(2),
          battery_v: +battery.toFixed(2),
          coolant_temp_c: +coolant.toFixed(2)
        });
      }
      return frames;
    }

    function median(values) {
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }


  function validate(frames) {
    if (!Array.isArray(frames) || frames.length > 10000) throw Error('最多导入 10000 帧');
    let previous = -1;
    frames.forEach((f, i) => {
      for (const key of ['timestamp_s', ...signals]) {
        if (!f || typeof f[key] !== 'number' || !Number.isFinite(f[key])) throw Error(`第 ${i} 帧 ${key} 必须是有限数字`);
      }
      if (f.timestamp_s < 0 || f.timestamp_s <= previous) throw Error('时间戳必须非负且严格递增');
      if (f.throttle_pct < 0 || f.throttle_pct > 100 || f.brake_pct < 0 || f.brake_pct > 100) throw Error('踏板百分比必须在 0..100');
      previous = f.timestamp_s;
    });
  }
  function detect(frames) {
    validate(frames);
    const events = [];
    frames.forEach((f, i) => {
      const rules = []; let score = 0;
      if (f.battery_v < 12) { rules.push('battery voltage below 12.0 V'); score += 8; }
      if (f.throttle_pct > 55 && f.brake_pct > 25) { rules.push('throttle and brake conflict'); score += 10; }
      if (Math.abs(f.steering_deg) > 4 && Math.abs(f.yaw_rate_dps - f.steering_deg * .18) > 1.2) { rules.push('yaw response residual above 1.2 deg/s'); score += 7; }
      if (f.coolant_temp_c > 95) { rules.push('coolant temperature above 95 C'); score += 9; }
      const nearby = frames.slice(Math.max(0, i - 3), Math.min(frames.length, i + 4)).filter(v => v !== f).map(v => v.rpm);
      if (nearby.length >= 3 && Math.abs(f.rpm - median(nearby)) > 700) { rules.push('rpm local median residual above 700 rpm'); score += 7; }
      if (rules.length) events.push({timestamp_s:f.timestamp_s, severity:score >= 15 ? 'high' : score >= 8 ? 'medium' : 'low', score, rules, snapshot:f});
    });
    const episodes = [];
    events.forEach(e => {
      const last = episodes[episodes.length - 1];
      if (last && e.timestamp_s - last.end_s <= .21) { last.end_s = e.timestamp_s; last.samples += 1; }
      else episodes.push({start_s:e.timestamp_s,end_s:e.timestamp_s,samples:1});
    });
    const high = events.filter(e => e.severity === 'high').length;
    const medium = events.filter(e => e.severity === 'medium').length;
    return {summary:{risk:high ? 'high' : medium ? 'medium' : events.length ? 'low' : frames.length ? 'normal' : 'unknown',score:Math.max(0,...events.map(e=>e.score)),events:events.length,high_events:high,medium_events:medium,episodes:episodes.length},events,episodes,signals};
  }
  return {generateTrace,detect,validate,signals};
});
