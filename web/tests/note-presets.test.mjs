import test from 'node:test';
import assert from 'node:assert/strict';
import {noteForChoices,reconcileNoteWithChoices,canAnalyzePreviousPassport,isKnownPresetNote} from '../src/note-presets.mjs';
import {explicitPassportClaim, defaultScenario, validateSuggestion} from '../src/rules.mjs';
import {readFileSync} from 'node:fs';
const S = oldPassport => ({...defaultScenario(), oldPassport});

test('selecting Lost creates a Lost note, never stale Available text',()=>{
  const a=noteForChoices(S('available'));
  const b=noteForChoices(S('lost'));
  assert.equal(explicitPassportClaim(a),'available');
  assert.equal(explicitPassportClaim(b),'lost');
  assert.doesNotMatch(b,/i have my previous passport/i);
});
test('Stolen generated note is recognized by independent evidence check',()=>{
  assert.equal(explicitPassportClaim(noteForChoices(S('stolen'))),'stolen');
});
test('Uncertain note does not assert loss',()=>{
  const n=noteForChoices(S('uncertain'));
  assert.match(n,/not sure/i);
  assert.equal(explicitPassportClaim(n),null);
});
test('First application generates text without inventing a previous passport',()=>{
  const s={...S('available'),procedure:'first'};
  assert.match(noteForChoices(s),/first passport/i);
  assert.doesNotMatch(noteForChoices(s),/previous passport/i);
  assert.equal(canAnalyzePreviousPassport(s),false);
});
test('Text analysis stays enabled on renewal',()=>{
  assert.equal(canAnalyzePreviousPassport(S('lost')),true);
});
test('Manual selection replaces an untouched preset',()=>{
  const original=noteForChoices(S('available'));
  const result=reconcileNoteWithChoices({scenario:S('lost'),currentNote:original,noteOrigin:'preset'});
  assert.equal(result.origin,'preset');
  assert.equal(explicitPassportClaim(result.note),'lost');
  assert.equal(result.preserved,false);
});
test('Manual selection does not overwrite custom user text',()=>{
  const original='I cannot find my old passport. I am not sure if I lost it.';
  const result=reconcileNoteWithChoices({scenario:S('lost'),currentNote:original,noteOrigin:'custom'});
  assert.equal(result.note,original);
  assert.equal(result.origin,'custom');
  assert.equal(result.preserved,true);
});
test('Blank custom text may be filled from selection',()=>{
  const result=reconcileNoteWithChoices({scenario:S('stolen'),currentNote:'   ',noteOrigin:'custom'});
  assert.equal(explicitPassportClaim(result.note),'stolen');
});
test('Generated notes still pass strict model-evidence validation without invented quotes',()=>{
  const note=noteForChoices(S('lost'));
  const proposal=JSON.stringify({old_passport:'lost',certainty:'clear',evidence:'I lost my previous passport.'});
  assert.equal(validateSuggestion(proposal,note).accepted,true);
  assert.equal(validateSuggestion(JSON.stringify({old_passport:'available',certainty:'clear',evidence:'I lost my previous passport.'}),note).accepted,false);
});

test('BUGFIX: First passport replaces previous-renewal preset even if origin was marked custom',()=>{
  const first={...S('available'),procedure:'first'};
  const result=reconcileNoteWithChoices({scenario:first,currentNote:noteForChoices(S('available')),noteOrigin:'custom'});
  assert.equal(result.note,'I am applying for my first passport.');
  assert.equal(result.origin,'preset');
  assert.equal(result.preserved,false);
});
test('BUGFIX: Switching back to renewal replaces first-application preset',()=>{
  const result=reconcileNoteWithChoices({scenario:S('lost'),currentNote:'I am applying for my first passport.',noteOrigin:'custom'});
  assert.equal(result.note,noteForChoices(S('lost')));
  assert.equal(result.origin,'preset');
});
test('Known generated notes are recognized even with extraneous whitespace',()=>{
  assert.equal(isKnownPresetNote('  I have my previous passport.   I am renewing it.  '),true);
  assert.equal(isKnownPresetNote('I have my previous passport, but it is damaged.'),false);
});
test('Edited note remains available for an explicit manual review when first passport selected',()=>{
  const input='I have a damaged passport and need advice.';
  const result=reconcileNoteWithChoices({scenario:{...S('lost'),procedure:'first'},currentNote:input,noteOrigin:'custom'});
  assert.equal(result.note,input);
  assert.equal(result.preserved,true);
});
test('UI shows a review warning instead of claiming a preserved note is automatically aligned',()=>{
  const ui=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
  assert.match(ui,/noteReviewPending = draft.preserved/);
  assert.match(ui,/Your custom note was kept. Check that it matches the new selection/);
  assert.match(ui,/Use selected options as text/);
  assert.match(ui,/noteReviewPending = false/);
});

test('UI wires scenario changes to draft synchronization without touching Firebase',()=>{
  const ui=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
  assert.match(ui,/function changeScenario\(patch/);
  assert.match(ui,/reconcileNoteWithChoices\(/);
  assert.match(ui,/id="use-choices"/);
  assert.match(ui,/id="review-draft"/);
  assert.match(ui,/noteOrigin = note.trim\(\) \? 'custom' : 'preset'/);
  assert.match(ui,/canAnalyzePreviousPassport\(scenario\)/);
  assert.match(ui,/classifyNoteOnDevice/);
  assert.match(ui,/explainInCloud/);
});
