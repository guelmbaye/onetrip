import test from 'node:test';
import assert from 'node:assert/strict';
import { explicitPassportClaim, validateSuggestion } from '../src/rules.mjs';

const classify = (status, certainty, evidence, note) =>
  validateSuggestion(JSON.stringify({old_passport:status,certainty,evidence}),note);

test('clear lost statement is independently recognized',()=>{
  assert.equal(explicitPassportClaim('I lost my previous passport. I need to renew it.'),'lost');
});
test('clear available statement is independently recognized',()=>{
  assert.equal(explicitPassportClaim('I have my previous passport. I am renewing it.'),'available');
});
test('clear stolen statement is independently recognized',()=>{
  assert.equal(explicitPassportClaim('My previous passport was stolen.'),'stolen');
});
test('model ambiguity can be narrowed only for explicit same-label loss statement',()=>{
  const note='I lost my previous passport. I need to renew it.';
  const result=classify('lost','ambiguous','I lost my previous passport',note);
  assert.equal(result.accepted,true);
  assert.equal(result.evidenceGuard,'DIRECT_STATEMENT_CONFIRMED');
});
test('model contradicting explicit lost statement is rejected',()=>{
  const note='I lost my previous passport. I need to renew it.';
  assert.equal(classify('available','clear','I lost my previous passport',note).accepted,false);
});
test('uncertain cannot find is not promoted to lost',()=>{
  const note='I cannot find my previous passport.';
  assert.equal(explicitPassportClaim(note),null);
  assert.equal(classify('lost','ambiguous','cannot find my previous passport',note).accepted,false);
  assert.equal(classify('lost','clear','cannot find my previous passport',note).accepted,false);
});
test('contradictory lost but found it is never auto-strengthened',()=>{
  const note='I lost my previous passport, but I found it later.';
  assert.equal(explicitPassportClaim(note),null);
  assert.equal(classify('lost','ambiguous','I lost my previous passport',note).accepted,false);
});
test('negated lost claim is not evidence of an explicit loss',()=>{
  const note='I did not lose my previous passport.';
  assert.equal(explicitPassportClaim(note),null);
  assert.equal(classify('lost','ambiguous','lose my previous passport',note).accepted,false);
});
test('fabricated model quote remains rejected',()=>{
  const note='I have my previous passport.';
  assert.equal(classify('available','clear','I found it in the drawer',note).accepted,false);
});
test('no model output can add requirements or bypass human confirmation',()=>{
  const note='I lost my previous passport.';
  assert.equal(classify('extra_payment','clear','I lost my previous passport',note).accepted,false);
});
