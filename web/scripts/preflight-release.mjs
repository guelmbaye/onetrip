import { readFileSync, existsSync } from 'node:fs';

const checks = [];
const test = (name, fn) => {
  let ok = false;
  let reason = '';
  try { ok = Boolean(fn()); } catch (e) { reason = e.message; }
  checks.push({ name, ok, reason });
};
const read = (f) => readFileSync(f, 'utf8');

test('README + license + source present', () => ['README.md','LICENSE','src/main.mjs','src/firebase-ai.mjs','src/rules.mjs','index.html'].every(existsSync));
test('Repo is MIT-licensed', () => /MIT License/i.test(read('LICENSE')));
test('Ignore .env.local and build artifacts', () => /\.env\.local/.test(read('.gitignore')) && /dist\//.test(read('.gitignore')));
test('Hosting points to built SPA dist/', () => { const v = JSON.parse(read('firebase.json')); return v.hosting.public === 'dist' && v.hosting.rewrites?.some(x=>x.source==='**'&&x.destination==='/index.html'); });
test('Strict on-device and cloud inference modes present', () => /InferenceMode\.ONLY_ON_DEVICE/.test(read('src/firebase-ai.mjs')) && /InferenceMode\.ONLY_IN_CLOUD/.test(read('src/firebase-ai.mjs')));
test('Inference source is explicitly checked', () => /requireInferenceSource/.test(read('src/firebase-ai.mjs')));
test('App Check Enterprise, development-only debug enabled', () => /ReCaptchaEnterpriseProvider/.test(read('src/firebase-ai.mjs')) && /import\.meta\.env\.DEV/.test(read('src/firebase-ai.mjs')));
test('Official source linked by rules', () => /https:\/\/www\.passeport\.ma\//.test(read('src/rules.mjs')));
test('Evidence and Judge notes present', () => ['docs/DEVPOST_COPY.md','docs/VIDEO_STORYBOARD.md','docs/JUDGE_TESTING.md'].every(existsSync));
test('No debug token embedded in source', () => !/FIREBASE_APPCHECK_DEBUG_TOKEN\s*=\s*['"][^'"]{8,}['"]/.test(read('src/firebase-ai.mjs')));
const failures = checks.filter(c=>!c.ok);
for (const c of checks) console.log(`${c.ok?'PASS':'FAIL'} ${c.name}${c.reason?` (${c.reason})`:''}`);
console.log(`RELEASE CHECK: ${checks.length-failures.length}/${checks.length} checks passed`);
if (failures.length) process.exitCode = 1;
