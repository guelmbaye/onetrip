import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultScenario,DEMO_A,DEMO_B,evaluate,validateSuggestion,SOURCE} from '../src/rules.mjs';
const keys = x=>x.required.map(d=>d.key);

test('A/B/A: only B requires loss declaration; no leaking state',()=>{
  const a1=evaluate(structuredClone(DEMO_A));
  const b=evaluate(structuredClone(DEMO_B));
  const a2=evaluate(structuredClone(DEMO_A));
  assert.equal(a1.status,'READY_TO_REVIEW');
  assert.equal(b.status,'NEEDS_ACTION');
  assert.deepEqual(b.missing.map(d=>d.key),['declaration']);
  assert.deepEqual(a1,a2);
  assert.ok(!keys(a1).includes('declaration'));
  assert.ok(!keys(b).includes('old'));
});
test('lost plus documented declaration: not missing but no guarantee of acceptance',()=>{
  const b={...DEMO_B,documents:{...DEMO_B.documents,declaration:true}};
  assert.equal(evaluate(b).status,'READY_TO_REVIEW');
});
test('stolen and missing declaration follows same conditional rule',()=>{
  const b={...DEMO_B,oldPassport:'stolen'};
  assert.deepEqual(evaluate(b).missing.map(d=>d.key),['declaration']);
});
test('first-time request does not require previous passport or declaration',()=>{
  const s={...defaultScenario(),procedure:'first',oldPassport:'lost'};
  assert.deepEqual(keys(evaluate(s)),['form','id','photo']);
});
test('uncertain previous passport cannot silently pass',()=>{
  const s={...defaultScenario(),oldPassport:'uncertain'};
  assert.equal(evaluate(s).status,'NEEDS_CLARIFICATION');
  assert.ok(evaluate(s).questions.length>0);
});
test('a missing common document must be caught even when previous passport available',()=>{
  const s={...defaultScenario(),documents:{...defaultScenario().documents,id:false}};
  assert.deepEqual(evaluate(s).missing.map(x=>x.key),['id']);
});
test('out-of-scope child cannot receive adult approval',()=>{
  const s={...defaultScenario(),audience:'child'};
  assert.equal(evaluate(s).status,'UNSUPPORTED');
});
test('injection into model output cannot add arbitrary document requirements',()=>{
  const out=validateSuggestion('{"old_passport":"urgent_fee","certainty":"clear","evidence":"lost"}','I lost my passport');
  assert.equal(out.accepted,false);
});
test('fabricated quote rejected',()=>{
  const out=validateSuggestion('{"old_passport":"lost","certainty":"clear","evidence":"I lost it"}','I have the passport');
  assert.equal(out.accepted,false);
});
test('explicit clear note can be suggested but never changes the scenario',()=>{
  const s=defaultScenario();
  const out=validateSuggestion('{"old_passport":"lost","certainty":"clear","evidence":"lost my passport"}','I lost my passport');
  assert.equal(out.accepted,true);
  assert.equal(s.oldPassport,'available');
});
test('ambiguous evidence cannot be accepted as lost',()=>{
  const out=validateSuggestion('{"old_passport":"lost","certainty":"ambiguous","evidence":"cannot find"}','I cannot find the passport');
  assert.equal(out.accepted,false);
});
test('source is an explicit official url and date',()=>{
  assert.equal(new URL(SOURCE.url).hostname,'www.passeport.ma');
  assert.match(SOURCE.checkedOn,/^2026-11-25$/);
});
