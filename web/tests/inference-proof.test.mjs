import test from 'node:test';
import assert from 'node:assert/strict';
import { requireInferenceSource } from '../src/inference-proof.mjs';

test('accepts exactly uppercase official and lowercase observed local source', () => {
  for (const source of ['ON_DEVICE', 'on_device']) {
    assert.deepEqual(requireInferenceSource(source, 'ON_DEVICE'), { raw: source, canonical: 'ON_DEVICE' });
  }
});
test('accepts exactly uppercase official and lowercase observed cloud source', () => {
  for (const source of ['IN_CLOUD', 'in_cloud']) {
    assert.deepEqual(requireInferenceSource(source, 'IN_CLOUD'), { raw: source, canonical: 'IN_CLOUD' });
  }
});
test('never approves cloud response as a local result', () => {
  for (const source of ['IN_CLOUD', 'in_cloud']) {
    assert.throws(() => requireInferenceSource(source, 'ON_DEVICE'), /Local proof rejected/);
  }
});
test('never approves device response as a cloud result', () => {
  for (const source of ['ON_DEVICE', 'on_device']) {
    assert.throws(() => requireInferenceSource(source, 'IN_CLOUD'), /Cloud proof rejected/);
  }
});
test('rejects undefined, null, unknown values, fabricated and mixed casing', () => {
  for (const source of [undefined, null, '', 'unknown', 'on-device', 'ONdevice', 'oN_DeViCe', {}, 1]) {
    assert.throws(() => requireInferenceSource(source, 'ON_DEVICE'), /Local proof rejected/);
    assert.throws(() => requireInferenceSource(source, 'IN_CLOUD'), /Cloud proof rejected/);
  }
});
test('rejects invalid expected source', () => {
  assert.throws(() => requireInferenceSource('on_device', 'DEVICE'), /Invalid expected/);
});
