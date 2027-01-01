const release = /^(?:(?:0|[1-9]\d{0,14})\.){2}(?:0|[1-9]\d{0,14})$/;

export function versionCases(examples) {
  const seeds = examples.filter(row => typeof row.args?.[0] === 'string' && release.test(row.args[0]));
  const range = seeds.find(row => row.export === 'satisfies' && typeof row.args[1] === 'string'
    && (row.equals === undefined || typeof row.equals === 'boolean'));
  const inc = seeds.find(row => row.export === 'inc' && row.args[1] === 'prerelease'
    && typeof row.args[2] === 'string' && /^[a-z][a-z0-9-]{0,31}$/i.test(row.args[2]));
  if (!range && !inc) return;

  const related = row => [range, inc].some(seed =>
    seed && seed.mode === row.mode && seed.receiver === row.receiver);
  const handled = new Set();
  const variants = [];
  function add(row, args, equals) {
    handled.add(row);
    const check = { ...row, args, source: 'version:' + row.source, equals };
    delete check.aliases;
    if (equals === undefined) delete check.equals;
    variants.push(check);
  }

  if (range) {
    const [major, minor] = range.args[0].split('.');
    for (const [partial, floor, upper] of [
      [major, major + '.0.0', (+major + 1) + '.0.0'],
      [major + '.' + minor, major + '.' + minor + '.0', major + '.' + (+minor + 1) + '.0'],
    ]) {
      const pre = floor + '-rc.1';
      const tilde = '~' + partial;
      add(range, [pre, tilde, { includePrerelease: true }]);
      add(range, [pre, tilde], false);
      add(range, [pre, partial + '.x', { includePrerelease: true }], true);
      add(range, [floor, tilde], true);
      add(range, [upper + '-rc.1', tilde, { includePrerelease: true }], false);
    }
  }
  if (inc) {
    const [version, action, label] = inc.args;
    for (const id of [label + '.next', label + '.1']) {
      const prefix = version + '-' + id;
      add(inc, [prefix + '.9', action, id], prefix + '.10');
      add(inc, [prefix + '.0', action, id], prefix + '.1');
      add(inc, [prefix + '1.9', action, id], prefix + '.0');
      add(inc, [prefix + '.test.9', action, id], prefix + '.0');
    }
  }

  const stable = (range ?? inc).args[0];
  const pre = stable + '-rc.1';
  for (const [name, args, expected] of [
    ['valid', [pre], pre], ['clean', [' v' + pre + ' '], pre],
    ['lt', [pre, stable], true], ['gt', [stable, pre], true],
  ]) {
    const row = examples.find(row => related(row) && row.export === name && row.args?.length === args.length);
    if (row) add(row, args, expected);
  }
  return {
    examples: examples.map(row => related(row) && row.export === 'minVersion' &&
      typeof row.equals === 'string' && release.test(row.equals)
      ? { ...row, project: 'version' } : row),
    handles: row => row.project === 'version' || [...handled].some(seed =>
      seed.mode === row.mode && seed.receiver === row.receiver && seed.export === row.export),
    variants,
  };
}
