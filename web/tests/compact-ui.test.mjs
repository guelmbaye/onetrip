import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ui=readFileSync('src/main.mjs','utf8');
const css=readFileSync('src/style.css','utf8');
test('right panel defaults to missing documents only',()=>{
  assert.match(ui,/outcome\.missing\.map/);
  assert.match(ui,/All \$\{outcome\.required\.length\} required items/);
});
test('full official list remains accessible on demand',()=>{
  assert.match(ui,/<details class="complete-list">/);
  assert.match(ui,/outcome\.required\.map/);
});
test('AI, user consent, and source links remain visible',()=>{
  assert.match(ui,/ON_DEVICE/);
  assert.match(ui,/Explain with cloud AI/);
  assert.match(ui,/id="consent"/);
  assert.match(ui,/View source|Check source/);
});
test('technical evidence is expandable rather than removed',()=>{
  assert.match(ui,/<details class="proof-details">/);
  assert.match(ui,/ONLY_ON_DEVICE \/ ONLY_IN_CLOUD/);
});
test('no core inference or human confirmation behavior changed',()=>{
  assert.match(ui,/classifyNoteOnDevice/);
  assert.match(ui,/validateSuggestion/);
  assert.match(ui,/id="apply"/);
  assert.match(ui,/explainInCloud/);
  assert.match(ui,/isCurrentRequest/);
});
test('compact CSS defines legible disclosure affordances',()=>{
  assert.match(css,/\.complete-list summary/);
  assert.match(css,/\.proof-details summary/);
});
