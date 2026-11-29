/** Reject unverified inference; normalize only documented/observed SDK spellings. */
const sources = Object.freeze({
  ON_DEVICE: new Set(['ON_DEVICE', 'on_device']),
  IN_CLOUD: new Set(['IN_CLOUD', 'in_cloud'])
});

export function requireInferenceSource(raw, expected) {
  if (!(expected in sources)) {
    throw new Error(`Invalid expected inference source: ${String(expected)}`);
  }
  if (typeof raw !== 'string' || !sources[expected].has(raw)) {
    throw new Error(`${expected === 'ON_DEVICE' ? 'Local' : 'Cloud'} proof rejected: inferenceSource=${String(raw)}. No fallback allowed.`);
  }
  return { raw, canonical: expected };
}
