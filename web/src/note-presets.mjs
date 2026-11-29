/**
 * Plain-English draft for the current MANUAL selections.
 * This is a deterministic UI helper, NOT an AI output, evidence or a claim
 * that the user actually has any document. The user can edit before analysis.
 */
export function noteForChoices(scenario) {
  if (scenario?.procedure === 'first') return 'I am applying for my first passport.';
  if (scenario?.procedure !== 'renewal') return '';
  const drafts = {
    available: 'I have my previous passport. I am renewing it.',
    lost: 'I lost my previous passport. I need to renew it.',
    stolen: 'My previous passport was stolen. I need to renew it.',
    uncertain: 'I am not sure whether my previous passport is lost or misplaced. I need to renew it.'
  };
  return drafts[scenario.oldPassport] ?? '';
}

/**
 * A previous generated draft is still a preset even if a browser interaction
 * accidentally marked it custom. Never leave it describing the wrong request.
 * Truly edited notes remain untouched and need an explicit review/action.
 */
export function isKnownPresetNote(value) {
  const normalized = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!normalized) return false;
  const known = [
    noteForChoices({procedure:'first'}),
    ...['available','lost','stolen','uncertain'].map(oldPassport => noteForChoices({procedure:'renewal',oldPassport}))
  ];
  return known.some(draft => normalized === draft);
}

export function reconcileNoteWithChoices({ scenario, currentNote, noteOrigin }) {
  const editable = String(currentNote ?? '');
  if (noteOrigin === 'custom' && editable.trim() && !isKnownPresetNote(editable)) {
    return { note: currentNote, origin: 'custom', preserved: true };
  }
  return { note: noteForChoices(scenario), origin: 'preset', preserved: false };
}

export function canAnalyzePreviousPassport(scenario) {
  // The local model's validated schema only classifies PREVIOUS passport status.
  return scenario?.procedure === 'renewal';
}
