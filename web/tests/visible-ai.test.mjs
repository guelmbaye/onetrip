import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ui=readFileSync('src/main.mjs','utf8');
const css=readFileSync('src/style.css','utf8');
test('local AI is shown in a non-collapsible section above manual choices',()=>{
  const ai=ui.indexOf('<section class="panel ai-direct"');
  const manual=ui.indexOf('id="manual-choices"');
  assert.ok(ai>0 && manual>ai);
  assert.ok(ui.includes('id="local"'));
  assert.doesNotMatch(ui,/<details class="assist-expander"/);
});
test('the hero directly navigates to the visible note and focuses it',()=>{
  assert.match(ui,/id="start-ai"/);
  assert.match(ui,/getElementById\('ai-details'\)\?\.scrollIntoView/);
  assert.match(ui,/getElementById\('note'\)\?\.focus/);
});
test('strict source validation, human confirmation and cloud consent are unchanged',()=>{
  assert.match(ui,/classifyNoteOnDevice/);
  assert.match(ui,/validateSuggestion/);
  assert.match(ui,/id="apply"/);
  assert.match(ui,/id="consent"/);
  assert.match(ui,/explainInCloud/);
  assert.match(ui,/isCurrentRequest/);
});
test('the primary call to action and analysis remain clearly styled on mobile',()=>{
  assert.match(css,/\.ai-direct/);
  assert.match(css,/@media\(max-width:720px\)/);
  assert.match(css,/:focus-visible/);
});
