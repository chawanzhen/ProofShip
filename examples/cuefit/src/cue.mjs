// Every pair is [cue time, observed speech time] in milliseconds.
export function diagnose(anchors, tolerance = 40) {
  if (!Array.isArray(anchors) || !Number.isSafeInteger(tolerance) || tolerance < 0) {
    throw new TypeError('Expected anchors and a nonnegative integer tolerance in ms');
  }
  anchors.forEach((pair, i) => {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some((ms, k) =>
      !Number.isSafeInteger(ms) || ms < 0 || ms > 86400000 || (i && ms <= anchors[i - 1][k]))) {
      throw new RangeError('Both clocks must increase, with integer ms in [0, 86400000]');
    }
  });

  const offsets = anchors.map(([x, y]) => y - x);
  if (anchors.length < 3) return {rule: 'resample'};

  function fit(values) {
    const lo = Math.min(...values), hi = Math.max(...values);
    return hi - lo <= 2 * tolerance ? Math.round((lo + hi) / 2) : null;
  }
  const shift = fit(offsets);
  if (shift !== null) return {rule: 'shift', shift};

  const [x0, y0] = anchors[0], [x1, y1] = anchors.at(-1);
  const residuals = anchors.map(([x, y]) => y - y0 - Math.round((x - x0) * (y1 - y0) / (x1 - x0)));
  const linear = residuals.every(r => Math.abs(r) <= tolerance);
  const breaks = [];
  for (let i = 2; i <= anchors.length - 2; i++) {
    const before = fit(offsets.slice(0, i)), after = fit(offsets.slice(i));
    if (before !== null && after !== null && Math.abs(after - before) > 2 * tolerance) {
      breaks.push({between: [anchors[i - 1][0], anchors[i][0]], before, after});
    }
  }
  if (linear && !breaks.length) return {rule: 'drift', from: [x0, x1], to: [y0, y1]};
  if (!linear && breaks.length === 1) return {rule: 'splice', breaks};
  return {rule: 'resample'};
}

export function preview(anchors, ms, tolerance = 40) {
  const model = diagnose(anchors, tolerance);
  if (!Number.isSafeInteger(ms) || !anchors.length ||
      ms < anchors[0][0] || ms > anchors.at(-1)[0]) return null;
  if (model.rule === 'shift') return ms + model.shift < 0 ? null : ms + model.shift;
  if (model.rule !== 'drift') return null;
  const {from, to} = model;
  return to[0] + Math.round((ms - from[0]) * (to[1] - to[0]) / (from[1] - from[0]));
}
