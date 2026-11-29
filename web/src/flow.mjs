import { evaluate, DEMO_A, DEMO_B, DOCS, SOURCE } from './rules.mjs';

/** Pure helpers for narrative, provenance and safe, reproducible exports. */
export function requirementDelta(before, after) {
  const a = new Set(evaluate(before).required.map(x => x.key));
  const b = new Set(evaluate(after).required.map(x => x.key));
  return {
    added: [...b].filter(key => !a.has(key)),
    removed: [...a].filter(key => !b.has(key))
  };
}

export function isCurrentRequest(startRevision, currentRevision, startText, currentText) {
  return startRevision === currentRevision && startText === currentText;
}

export function makeChecklistText(scenario) {
  const outcome = evaluate(scenario);
  const lines = [
    'ONETRIP — PASSPORT READINESS (DEMO)',
    'This checklist is informational. It does not guarantee approval.',
    `Scope: ${SOURCE.scope}`,
    `Official reference: ${SOURCE.url}`,
    `Last source review: ${SOURCE.checkedOn}`,
    `Procedure: ${scenario.procedure}`,
    `Previous passport: ${scenario.procedure === 'renewal' ? scenario.oldPassport : 'not applicable'}`,
    `Result: ${outcome.status}`,
    '',
    'REQUIRED ITEMS (self-reported status)',
    ...outcome.required.map(d => `${d.present ? '[x]' : '[ ]'} ${d.label}`),
    ...(outcome.questions.length ? ['', 'QUESTIONS', ...outcome.questions] : []),
    '',
    'Confirm all requirements on the official portal before visiting an office.',
    'No identity card numbers, passport numbers or free-form notes included.'
  ];
  return lines.join('\n');
}

export function abaEvidence() {
  const first = evaluate(DEMO_A);
  const middle = evaluate(DEMO_B);
  const restore = evaluate(DEMO_A);
  const delta = requirementDelta(DEMO_A, DEMO_B);
  return {
    identicalRestore: JSON.stringify(first) === JSON.stringify(restore),
    exactAdded: delta.added,
    exactRemoved: delta.removed,
    foundMissing: middle.missing.map(d => d.key),
    declarationSource: DOCS.declaration.source
  };
}
