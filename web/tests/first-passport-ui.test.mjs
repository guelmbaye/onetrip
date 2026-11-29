import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canAnalyzePreviousPassport} from '../src/note-presets.mjs';
const ui = readFileSync(new URL('../src/main.mjs', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const scenario = {procedure:'first',oldPassport:'available'};
test('first-passport path is outside the previous-passport classifier', () => {
  assert.equal(canAnalyzePreviousPassport(scenario),false);
  assert.equal(canAnalyzePreviousPassport({...scenario,procedure:'renewal'}),true);
});
test('first-passport UI shows a noninteractive next-step status, not a disabled action', () => {
  assert.match(ui,/first-passport-ready/);
  assert.match(ui,/First passport — checklist ready/);
  assert.match(ui,/No previous passport to analyze/);
  assert.doesNotMatch(ui,/AI text analysis available for renewals/);
});
test('renewal retains a proper on-device analysis button with a busy state', () => {
  assert.match(ui,/id=\"local\"/);
  assert.match(ui,/Analyzing privately…/);
  assert.match(ui,/✦ Analyze privately with AI/);
  assert.match(ui,/if \(!canAnalyzePreviousPassport\(scenario\)\) return/);
});
test('disabled means unavailable rather than endlessly spinning', () => {
  assert.match(css,/button:disabled\{opacity:\s*\.65;cursor:not-allowed\}/);
  assert.match(css,/button\.is-working:disabled\{cursor:progress\}/);
  assert.doesNotMatch(css,/cursor:wait/);
});
