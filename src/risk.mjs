const modes = ['require', 'import'];

function learnedMode(check) {
  return modes.includes(check?.mode) && typeof check.source === 'string' &&
    check.source.startsWith('observed:') && Array.isArray(check.args) &&
    Object.hasOwn(check, 'equals') && ['sync', 'promise'].includes(check.returns);
}

function repeatedLoad({ check, observations }, runs, learned) {
  return learned.has(check?.mode) && ['manifest:root', 'manifest:require'].includes(check.source) &&
    !check.args && check.export === undefined && !check.callable && !check.setup && !check.subpath &&
    runs >= 2 && Array.isArray(observations) && observations.length === runs &&
    observations.every(row => row?.status === 'FAIL' && row.code === 'LOAD_ERROR');
}

// Diagnostic only. The signed handoff verdict and policy remain authoritative.
export function riskSummary(evidence, verdict, stage) {
  const cases = Array.isArray(evidence?.cases) ? evidence.cases : [];
  const runs = evidence?.runs;
  const learned = new Set(cases.filter(row => learnedMode(row?.check)).map(row => row.check.mode));
  const counts = { wrong: 0, load: 0, changed: 0, conflicts: 0, unstable: 0, incomplete: 0,
    missing: Array.isArray(evidence?.missing) ? evidence.missing.length : 0 };
  let unknown = false;
  for (const row of cases) {
    switch (row?.outcome) {
      case 'WRONG_RESULT':
      case 'WRONG_RETURN_KIND': counts.wrong++; break;
      case 'BASELINE_CONFLICT': counts.conflicts++; break;
      case 'UNSTABLE': counts.unstable++; break;
      case 'OBSERVED_CHANGE': counts.changed++; break;
      case 'INCOMPLETE':
        if (repeatedLoad(row, runs, learned)) counts.load++;
        else counts.incomplete++;
        break;
      case 'PASS':
        if (!Array.isArray(row.observations) || row.observations.length !== runs ||
            !row.observations.every(obs => obs?.status === 'PASS')) counts.incomplete++;
        break;
      default: unknown = true; counts.incomplete++;
    }
  }

  let level = 'HOLD';
  if (counts.wrong || counts.load) level = 'BLOCK';
  else if (!unknown && !counts.conflicts && !counts.unstable && ['handoff', 'review'].includes(stage)) {
    if (counts.changed && verdict === 'UNVERIFIED') level = 'CHANGE';
    else if (!counts.changed && !counts.incomplete && !counts.missing && cases.length &&
        Array.isArray(evidence.missing) && evidence.verdict === 'HANDOFF' &&
        evidence.coverage?.calls >= 1 && (runs === 1 || (runs === 2 && evidence.coverage.expected >= 1))) {
      if (stage === 'handoff' && verdict === 'HANDOFF') level = 'READY';
      if (stage === 'review' && verdict === 'PASSED' && runs === 2) level = 'CLEAR';
      if (stage === 'review' && verdict === 'SMOKE_PASSED' && runs === 1) level = 'SMOKE';
    }
  }
  return { level, counts };
}
