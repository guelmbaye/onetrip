import './style.css';
import { SOURCE, defaultScenario, DEMO_A, DEMO_B, evaluate, validateSuggestion } from './rules.mjs';
import { isCurrentRequest, makeChecklistText, requirementDelta, abaEvidence } from './flow.mjs';
import { classifyNoteOnDevice, explainInCloud } from './firebase-ai.mjs';
import { noteForChoices, reconcileNoteWithChoices, canAnalyzePreviousPassport } from './note-presets.mjs';

const root = document.getElementById('app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusTitles = {
  READY_TO_REVIEW: 'No missing items',
  NEEDS_ACTION: 'Document missing',
  NEEDS_CLARIFICATION: 'Please clarify one detail',
  UNSUPPORTED: 'See official requirements'
};
const statusDescriptions = {
  READY_TO_REVIEW: 'All listed items are marked available. This is not an official approval.',
  NEEDS_ACTION: 'Check the missing item before going.',
  NEEDS_CLARIFICATION: 'Confirm the previous passport status first.',
  UNSUPPORTED: 'This demo covers adults applying in Morocco only.'
};
const blankAI = () => ({status:'idle',text:'',source:'NOT_TESTED',raw:'',suggestion:null,elapsed:null,network:null});
const blankCloud = () => ({status:'idle',text:'',source:'NOT_TESTED',raw:'',elapsed:null});
let scenario = defaultScenario();
let note = noteForChoices(scenario);
let noteOrigin = 'preset'; // Real custom notes are preserved; obsolete presets are always resynced.
let noteReviewPending = false;
let aiState = blankAI();
let cloudState = blankCloud();
let revision = 0;
let demoSteps = [];
let lastAction = '';
let lastConfirmedByAI = null;
let audit = [];
let demoOpen = false;
let cloudOpen = false;
let cloudConsent = false;
let manualTouched = false;

function record(type, details = {}) {
  audit.push({at:new Date().toISOString(), type, ...details});
  if (audit.length > 100) audit = audit.slice(-100);
}
function invalidate() { revision++; aiState = blankAI(); cloudState = blankCloud(); lastConfirmedByAI = null; }
function changeScenario(patch, focusSelector = null) {
  scenario = {...scenario, ...patch};
  if ('oldPassport' in patch || 'procedure' in patch) {
    manualTouched = true;
    const draft = reconcileNoteWithChoices({ scenario, currentNote: note, noteOrigin });
    note = draft.note; noteOrigin = draft.origin;
    noteReviewPending = draft.preserved;
  }
  invalidate(); render();
  if (focusSelector) document.querySelector(focusSelector)?.focus({preventScroll:true});
}
function runDemo(step) {
  scenario = structuredClone(step === 'B' ? DEMO_B : DEMO_A);
  note = noteForChoices(scenario);
  noteOrigin = 'preset';
  noteReviewPending = false;
  manualTouched = false;
  invalidate();
  if (step === 'A1') demoSteps = ['A'];
  else if (step === 'B') demoSteps = [...demoSteps.slice(0, 1), 'B'];
  else if (step === 'A2') demoSteps = [...demoSteps.slice(0, 2), 'A'];
  lastAction = step === 'B' ? 'Change detected: loss declaration is now required.' : step === 'A2' ? 'Restored: the same requirements as the first A.' : 'Baseline: the previous passport is available.';
  record('demo_step', {step});
  render();
}
function resultLabel(status) { return statusTitles[status] || 'Review needed'; }
function render() {
  const outcome = evaluate(scenario);
  const isLost = scenario.procedure === 'renewal' && ['lost','stolen'].includes(scenario.oldPassport);
  const delta = requirementDelta(DEMO_A, DEMO_B);
  const evidence = abaEvidence();
  const ready = outcome.status === 'READY_TO_REVIEW';
  const badges = [['ON_DEVICE',aiState],['IN_CLOUD',cloudState]].map(([expected,s]) => {
    const pass = s.status === 'done' && s.source === expected;
    return `<div class="proof-stat ${pass?'passed':''}"><span class="proof-dot"></span><div><strong>${expected === 'ON_DEVICE' ? 'Local AI' : 'Cloud AI'}</strong><small>${pass? `${expected} · verified${s.elapsed !== null ? ` · ${s.elapsed} ms` : ''}` : s.status==='error'? 'Error — see result' : s.status==='busy' ? 'Running…' : 'Not tested in this session'}</small></div></div>`;
  }).join('');
  root.innerHTML = `
  <div class="app-frame">
    <header class="nav"><a class="brand" href="#top" aria-label="OneTrip home"><span class="logomark">1</span><span>OneTrip</span></a><span class="nav-pill"><span class="nav-pill-dot"></span> Passport checklist</span><a class="nav-link" href="${esc(SOURCE.url)}" target="_blank" rel="noopener noreferrer">Official requirements ↗</a></header>
    <main id="top">
      <section class="intro" aria-labelledby="hero-title">
        <div class="intro-copy">
          <span class="eyebrow">LESS STRESS. MORE CERTAINTY.</span>
          <h1 id="hero-title">Go prepared.<br><span>Come back happy.</span></h1>
          <p>Don't get turned away for a missing document. Know what to bring <strong>before you go.</strong></p>
          <div class="intro-actions"><button class="button strong" id="start-ai">Describe my situation <span aria-hidden="true">→</span></button><button class="button subtle" id="start-check">Choose the details myself</button></div>
          <div class="hero-trust"><span>✓ No account needed</span><span>✓ Private by default</span><span>✓ Official sources</span></div>
        </div>
        <aside class="hero-card" aria-label="Example of a document issue"><div class="hero-card-top"><span class="hero-avatar">✓</span><span>YOUR TRIP, SIMPLIFIED</span></div><div class="hero-illustration" aria-hidden="true"><div class="hero-paper paper-back"></div><div class="hero-paper paper-front"><span class="paper-line long"></span><span class="paper-line"></span><span class="paper-line short"></span><span class="paper-check">✓</span></div><span class="hero-spark spark-one">✦</span><span class="hero-spark spark-two">✧</span></div><div class="hero-card-bottom"><strong>One less surprise</strong><span>See what needs attention</span></div></aside>
      </section>

      <section class="mobile-summary ${ready?'is-ready':'is-alert'}" aria-label="Current checklist status"><span>${ready?'✓':'!'}</span><strong>${ready?'All sample items checked':outcome.status==='NEEDS_CLARIFICATION'?'One detail to clarify':outcome.status==='UNSUPPORTED'?'Check official requirements':`${outcome.missing.length} item${outcome.missing.length===1?'':'s'} to check`}</strong><a href="#result">View result ↓</a></section>

      <section class="workbench" id="prepare" aria-label="Prepare your passport documents">
        <div class="left-pane">
          <div class="section-heading"><span class="count">1</span><h2>Tell us your situation</h2></div>
          <section class="panel ai-direct" id="ai-details" aria-labelledby="ai-heading">
            <div class="ai-direct-heading"><span class="assist-icon" aria-hidden="true">✦</span><div><h3 id="ai-heading">Describe it in your own words</h3><p>One sentence is enough.</p></div></div>
            <label class="input-label" for="note">What happened? <span class="label-note">English demo</span></label>
            <textarea id="note" rows="3" maxlength="900" placeholder="Example: I lost my previous passport…">${esc(note)}</textarea>
            <div class="draft-hint" role="status"><span>${noteReviewPending ? '⚠ Your custom note was kept. Check that it matches the new selection.' : noteOrigin === 'preset' ? '✎ Draft based on your selections — you can edit it.' : '✎ Your own wording is preserved when options change.'}</span>${noteOrigin === 'custom' ? '<button type="button" class="draft-sync" id="use-choices">Use selected options as text</button>' : ''}</div>
            ${canAnalyzePreviousPassport(scenario)
              ? `<button class="button primary full ${aiState.status==='busy'?'is-working':''}" id="local" ${aiState.status==='busy'?'disabled':''}>${aiState.status==='busy'?'Analyzing privately…':'✦ Analyze privately with AI'}</button>
                 <p class="microcopy">🔒 On-device AI · Works offline · Confirm before applying</p>`
              : `<div class="first-passport-ready" role="status"><span class="ready-icon" aria-hidden="true">✓</span><span><strong>First passport — checklist ready</strong><small>No previous passport to analyze. Check the documents below.</small></span></div>`}
            ${lastConfirmedByAI?`<div class="clarify" role="status">✓ You confirmed: <strong>${esc(lastConfirmedByAI)}</strong>. Checklist updated.</div>`:''}
            ${aiState.status==='done'?`<div class="ai-result" role="status"><span class="result-eyebrow">✓ ${esc(aiState.source)} · VERIFIED</span><p>${esc(aiState.text)}</p>${aiState.suggestion?.accepted?`<button id="apply" class="button outline">Confirm: ${esc(aiState.suggestion.oldPassport)}</button>`:''}</div>`:''}
            ${aiState.status==='error'?`<div class="error-box" role="alert">Local analysis could not be verified: ${esc(aiState.text)}</div>`:''}
          </section>
          <div class="manual-label" id="manual-choices"><span>Or choose from the options</span></div>
          <div class="panel situation-panel"><label class="input-label" for="procedure">I'm applying for…</label><select id="procedure"><option value="renewal" ${scenario.procedure==='renewal'?'selected':''}>A passport renewal</option><option value="first" ${scenario.procedure==='first'?'selected':''}>My first passport</option></select>
          ${scenario.procedure==='renewal'?`<div class="input-label">My old passport is…</div><div class="choices">${[['available','With me','✓'],['lost','Lost','?'],['stolen','Stolen','!'],['uncertain','Not sure','·']].map(([v,label,glyph])=>`<button type="button" data-status="${v}" aria-pressed="${scenario.oldPassport===v}" class="choice ${scenario.oldPassport===v?'selected':''}"><span class="choice-glyph" aria-hidden="true">${glyph}</span><span>${label}</span></button>`).join('')}</div>`:''}
          ${manualTouched ? `<div class="manual-feedback" role="status"><span>${noteReviewPending?'Your edited note was kept; review it or use the selected options as text.':!canAnalyzePreviousPassport(scenario)?'Text updated. AI text analysis is for renewals.':noteOrigin==='preset'?'Text updated to match your choice.':'Your own note is kept.'}</span><button type="button" class="draft-sync" id="review-draft">${noteReviewPending?'Review note ↑':canAnalyzePreviousPassport(scenario)?'Review text & analyze ↑':'Review new text ↑'}</button></div>` : ''}</div>

          <div class="section-heading docs-heading"><span class="count">2</span><h2>What do you already have?</h2></div>
          <div class="panel checklist"><p class="panel-note">Example documents are checked for this demo. Uncheck anything you don't have.</p>
          ${outcome.required.map(d=>`<label class="checkrow"><input type="checkbox" data-doc="${esc(d.key)}" ${d.present?'checked':''}><span>${esc(d.label)}</span><span class="checkhint">${d.present?'Have it':'Need it'}</span></label>`).join('')}
          ${outcome.questions.map(q=>`<div class="clarify">⚠ ${esc(q)}</div>`).join('')}</div>
        </div>

        <div class="right-pane" id="result">
          <div class="section-heading"><span class="count">3</span><h2>Your personal checklist</h2></div>
          <div class="result-sticky">
            <div class="verdict ${esc(outcome.status)}"><span class="verdict-sign">${ready?'✓':'!'}</span><div><small>${ready?'CHECKLIST REVIEW':outcome.status==='NEEDS_CLARIFICATION'?'ONE DETAIL TO CLARIFY':outcome.status==='UNSUPPORTED'?'CHECK OFFICIAL REQUIREMENTS':`${outcome.missing.length} ITEM${outcome.missing.length===1?'':'S'} TO CHECK`}</small><h3>${ready?'Looks good so far!':esc(resultLabel(outcome.status))}</h3><p>${esc(statusDescriptions[outcome.status])}</p></div></div>
            <div class="panel docs-result"><div class="panel-bar"><strong>${outcome.missing.length?'Before you go':'Your checklist'}</strong><span>${outcome.missing.length} to check</span></div>
              ${outcome.missing.length?outcome.missing.map(d=>`<div class="req-row"><span class="req-sign no">!</span><div><strong>${esc(d.label)}</strong><small>Not confirmed yet</small></div></div>`).join(''):`<p class="all-accounted">✓ All required items in this limited demo are marked available.</p>`}
              ${outcome.questions.map(q=>`<div class="clarify">⚠ ${esc(q)}</div>`).join('')}
              <details class="complete-list"><summary>All ${outcome.required.length} required items</summary>${outcome.required.map(d=>`<div class="req-row"><span class="req-sign ${d.present?'yes':'no'}">${d.present?'✓':'!'}</span><div><strong>${esc(d.label)}</strong><small>${d.present?'Marked available':'Not confirmed'}</small></div></div>`).join('')}</details>
              <button class="button print-button" id="copy">Copy my checklist ↗</button>
            </div>
            <div class="source-note"><div><strong>Based on official requirements</strong><p>Checked ${esc(SOURCE.checkedOn)} · Rules may change</p></div><a href="${esc(SOURCE.url)}" target="_blank" rel="noopener noreferrer">Check source ↗</a></div>
            <p class="safety-line">Not an official service or guarantee of acceptance.</p>
          </div>
          <details class="cloud-expander" id="cloud-details" ${cloudOpen?'open':''}><summary><span class="assist-icon cloud-icon" aria-hidden="true">✦</span><span><strong>Want a simpler explanation?</strong><small>Optional · Cloud AI with your permission</small></span><span class="chevron" aria-hidden="true">⌄</span></summary><div class="assist-content"><p>No names, IDs, scans or private notes are sent.</p><label class="consent"><input id="consent" type="checkbox" ${cloudConsent?'checked':''}> <span>I agree to send only checklist details to cloud AI.</span></label><button class="button dark full" id="cloud" ${cloudState.status==='busy'?'disabled':''}>${cloudState.status==='busy'?'Preparing explanation…':'Explain with cloud AI'}</button>
            ${cloudState.status==='done'?`<div class="ai-result" role="status"><span class="result-eyebrow">✓ ${esc(cloudState.source)} · VERIFIED</span>${cloudState.text.length>190?`<p>${esc(cloudState.text.slice(0,190).trimEnd())}…</p><details class="cloud-more"><summary>Full explanation</summary><p>${esc(cloudState.text)}</p></details>`:`<p>${esc(cloudState.text)}</p>`}</div>`:''}
            ${cloudState.status==='error'?`<div class="error-box" role="alert">Cloud result not verified: ${esc(cloudState.text)}</div>`:''}</div></details>
        </div>
      </section>

      <section class="demo-section" aria-label="Example scenario"><div class="demo-cta"><div><span class="eyebrow">SEE WHY IT MATTERS</span><h2>Just one detail changes everything.</h2><p>See how a lost passport changes the checklist.</p></div><button class="button subtle" id="show-demo">${demoOpen?'Hide example':'Try the 15-second example'} <span aria-hidden="true">→</span></button></div>
        ${demoOpen?`<div class="scenario-panel" id="demo" aria-label="A B A reproducible demonstration"><div class="scenario-heading"><div><span class="eyebrow">A → B → A</span><h2>Watch the checklist change</h2><p>Available → Lost → Available</p></div><div class="demo-controls"><button id="demo-a" class="step-button ${demoSteps.length===1?'is-last':''}">A · Available</button><button id="demo-b" class="step-button ${demoSteps.at(-1)==='B'?'is-last':''}">B · Lost</button><button id="demo-a2" class="step-button ${demoSteps.length===3?'is-last':''}">A · Restore</button></div></div><div class="scenario-outcome"><div class="state-indicator"><span class="state-circle ${isLost?'critical':'safe'}">${isLost?'!':'✓'}</span><div><small>CURRENT CONDITION</small><strong>${scenario.procedure==='first'?'First application':scenario.oldPassport==='available'?'Previous passport available':scenario.oldPassport==='lost'?'Previous passport lost':scenario.oldPassport==='stolen'?'Previous passport stolen':'Previous passport status uncertain'}</strong></div></div><div class="delta-msg"><small>CONDITIONAL REQUIREMENT</small><strong>${isLost?'Loss / theft declaration':'No loss declaration triggered'}</strong><span>${isLost?'Check this additional document.':'Check the listed documents.'}</span></div></div><div class="demo-footer"><span>${esc(lastAction||'Choose A to begin.')}</span><span class="demo-sequence">Sequence: ${esc(demoSteps.join(' → ')||'not run')} ${demoSteps.join(',')==='A,B,A'&&evidence.identicalRestore?'· A/B/A deterministic PASS':''}</span></div></div>`:''}
      </section>

      <section class="proof-panel" aria-label="Evidence and trust boundaries"><div class="proof-intro"><span class="eyebrow">POWERED BY FIREBASE HYBRID AI</span><h2>Private when you need it. Connected when you choose.</h2></div><div class="proof-badges">${badges}</div><details class="proof-details"><summary>Technical evidence</summary><div><small>A/B/A CHECK</small><strong>${delta.added.length===1&&delta.added[0]==='declaration'&&evidence.identicalRestore?'Deterministic replay available':'Needs review'}</strong></div><div><small>STRICT MODES</small><strong>ONLY_ON_DEVICE / ONLY_IN_CLOUD</strong></div><div><small>SAFETY</small><strong>Human confirmation required</strong></div><div><small>INFERENCE PROOF</small><strong>Verified only after real model calls</strong></div></details></section>
      <footer><span>© OneTrip · An experimental passport checklist</span><span>Adults in Morocco only · Not government-affiliated · No approval guarantee</span></footer>
    </main>
  </div>`;

  document.getElementById('start-ai')?.addEventListener('click',()=>{
    document.getElementById('ai-details')?.scrollIntoView({behavior:'smooth',block:'start'});
    document.getElementById('note')?.focus({preventScroll:true});
  });
  document.getElementById('start-check')?.addEventListener('click',()=>document.getElementById('manual-choices')?.scrollIntoView({behavior:'smooth',block:'start'}));
  document.getElementById('review-draft')?.addEventListener('click',()=>{document.getElementById('ai-details')?.scrollIntoView({behavior:'smooth',block:'start'});document.getElementById('note')?.focus({preventScroll:true});});
  document.getElementById('show-demo')?.addEventListener('click',()=>{demoOpen=!demoOpen;render();if(demoOpen)document.getElementById('demo')?.scrollIntoView({behavior:'smooth'});});
  document.getElementById('cloud-details')?.addEventListener('toggle',e=>{cloudOpen=e.target.open;});
  document.getElementById('consent')?.addEventListener('change',e=>{cloudConsent=e.target.checked;});
  document.getElementById('demo-a')?.addEventListener('click',()=>runDemo('A1'));
  document.getElementById('demo-b')?.addEventListener('click',()=>runDemo('B'));
  document.getElementById('demo-a2')?.addEventListener('click',()=>runDemo('A2'));
  document.getElementById('procedure')?.addEventListener('change',e=>{lastAction='Procedure changed. Readiness recomputed.';changeScenario({procedure:e.target.value}, '#procedure');});
  document.querySelectorAll('[data-status]').forEach(b=>b.addEventListener('click',()=>{lastAction='Passport status changed. Readiness recomputed.';changeScenario({oldPassport:b.dataset.status}, `[data-status=\"${b.dataset.status}\"]`);}));
  document.querySelectorAll('[data-doc]').forEach(c=>c.addEventListener('change',()=>{changeScenario({documents:{...scenario.documents,[c.dataset.doc]:c.checked}}, `[data-doc=\"${c.dataset.doc}\"]`);record('document_toggle',{key:c.dataset.doc,present:c.checked});}));
  document.getElementById('note')?.addEventListener('input',e=>{
    note = e.target.value; noteOrigin = note.trim() ? 'custom' : 'preset'; noteReviewPending = false; revision++;
    aiState = blankAI(); cloudState = blankCloud(); lastConfirmedByAI = null;
    root.querySelectorAll('.ai-result').forEach(node => node.remove());
    root.querySelector('#apply')?.remove();
    // Keep the cursor and textarea untouched while reflecting note provenance.
    const hint = root.querySelector('.draft-hint');
    if (hint) hint.innerHTML = noteOrigin === 'custom'
      ? '<span>✎ Your own wording is preserved when options change.</span><button type="button" class="draft-sync" id="use-choices">Use selected options as text</button>'
      : '<span>✎ Choose an option below to create a draft.</span>';
    root.querySelector('#use-choices')?.addEventListener('click',useSelectedChoices);
  });
  function useSelectedChoices() {
    note = noteForChoices(scenario);
    noteOrigin = 'preset';
    noteReviewPending = false;
    invalidate();
    render();
    document.getElementById('note')?.focus({preventScroll:true});
  }
  document.getElementById('use-choices')?.addEventListener('click',useSelectedChoices);
  document.getElementById('copy')?.addEventListener('click',async()=>{
    try {await navigator.clipboard.writeText(makeChecklistText(scenario));const b=document.getElementById('copy');if(b)b.textContent='Checklist copied';}
    catch (error) {const b=document.getElementById('copy');if(b)b.textContent='Copy unavailable — check browser permissions';}
  });
  document.getElementById('local')?.addEventListener('click',async()=>{
    if (!canAnalyzePreviousPassport(scenario)) return;
    const input = document.getElementById('note')?.value?.trim() || '';
    note = input;
    if(!input){aiState={...blankAI(),status:'error',text:'Enter a short note first.'};render();return;}
    const startedRevision = revision;
    const startedNote = note;
    const networkStart = navigator.onLine ? 'browser-online' : 'browser-offline';
    const t0 = performance.now();
    aiState = {...blankAI(),status:'busy'};render();
    try {
      const response = await classifyNoteOnDevice(startedNote,p=>console.info(`OneTrip local model download: ${p}%`));
      if(!isCurrentRequest(startedRevision,revision,startedNote,note)) {record('discard_stale_local');return;}
      const suggestion=validateSuggestion(response.text,startedNote);
      aiState={status:'done',source:response.inferenceSource,raw:response.rawInferenceSource,elapsed:Math.round(performance.now()-t0),network:networkStart,suggestion,
        text:suggestion.accepted?`Suggested: ${suggestion.oldPassport} · “${suggestion.evidence}”. Confirm to apply.`:`Needs review: ${suggestion.reason}. No changes made.`};
      record('local_success',{source:response.inferenceSource,network:networkStart,validated:suggestion.accepted});
    } catch(error) {
      if(!isCurrentRequest(startedRevision,revision,startedNote,note))return;
      aiState={...blankAI(),status:'error',text:error.message||String(error)};
      record('local_error');
    } finally { if(isCurrentRequest(startedRevision,revision,startedNote,note))render(); }
  });
  document.getElementById('apply')?.addEventListener('click',()=>{
    if(aiState.status!=='done'||aiState.source!=='ON_DEVICE'||!aiState.suggestion?.accepted)return;
    scenario={...scenario,oldPassport:aiState.suggestion.oldPassport};
    record('human_confirmation',{status:scenario.oldPassport});
    invalidate();lastConfirmedByAI=scenario.oldPassport;lastAction='AI suggestion confirmed by the user. Document rules re-evaluated.';render();
  });
  document.getElementById('cloud')?.addEventListener('click',async()=>{
    if(!document.getElementById('consent')?.checked){alert('Please provide explicit consent for the minimal cloud summary.');return;}
    const startedRevision=revision;
    const startedNote=note;
    const structuredScenario=structuredClone(scenario);
    const outcomeAtStart=evaluate(structuredScenario);
    const t0=performance.now();
    cloudState={...blankCloud(),status:'busy'};render();
    try {
      const response=await explainInCloud(structuredScenario,outcomeAtStart);
      if(!isCurrentRequest(startedRevision,revision,startedNote,note)){record('discard_stale_cloud');return;}
      cloudState={status:'done',source:response.inferenceSource,raw:response.rawInferenceSource,elapsed:Math.round(performance.now()-t0),text:response.text};
      record('cloud_success',{source:response.inferenceSource});
    }catch(error){
      if(!isCurrentRequest(startedRevision,revision,startedNote,note))return;
      const message=error.message||String(error);
      const disconnected=!navigator.onLine || /ERR_INTERNET_DISCONNECTED/i.test(message);
      cloudState={...blankCloud(),status:'error',text:disconnected
        ? 'Cloud AI requires an internet connection. Restore Network → Online to verify IN_CLOUD. The local model remains available offline.'
        : message};
      record('cloud_error',{reason:disconnected?'offline':'request_failed'});
    }finally{if(isCurrentRequest(startedRevision,revision,startedNote,note))render();}
  });
}
render();
