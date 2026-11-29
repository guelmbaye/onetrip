import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultScenario, DEMO_A, DEMO_B, SOURCE } from '../src/rules.mjs';
import { requirementDelta, isCurrentRequest, makeChecklistText, abaEvidence } from '../src/flow.mjs';

test('A→B adds declaration and removes old passport', () => {
  assert.deepEqual(requirementDelta(DEMO_A,DEMO_B),{added:['declaration'],removed:['old']});
});
test('B→A perfectly reverts requirement delta',()=>{
  assert.deepEqual(requirementDelta(DEMO_B,DEMO_A),{added:['old'],removed:['declaration']});
});
test('A/B/A oracle is independently reproducible',()=>{
  assert.deepEqual(abaEvidence().foundMissing,['declaration']);
  assert.equal(abaEvidence().identicalRestore,true);
});
test('stale model response after state change cannot apply',()=>{
  assert.equal(isCurrentRequest(5,6,'I have my passport','I have my passport'),false);
});
test('stale model response after note edit cannot apply',()=>{
  assert.equal(isCurrentRequest(5,5,'I lost my passport','I found my passport'),false);
});
test('model response for unchanged note + state can apply after human confirmation',()=>{
  assert.equal(isCurrentRequest(5,5,'I lost my passport','I lost my passport'),true);
});
test('checklist export contains dated official source and no note/identifiers',()=>{
  const text=makeChecklistText(DEMO_B);
  assert.match(text,/Loss or theft declaration/);
  assert.ok(text.includes(SOURCE.url));
  assert.ok(!text.includes('I lost my passport'));
  assert.ok(!text.includes('CNIE No.'));
});
test('uncertain passport export does not imply ready',()=>{
  assert.match(makeChecklistText({...defaultScenario(),oldPassport:'uncertain'}),/NEEDS_CLARIFICATION/);
});
