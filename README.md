# OneTrip — Go prepared. Come back happy.

**A hybrid-AI passport paperwork checklist for Web (Chrome) and native Android.**

**[Live Web Demo](https://onetrip-f93af.web.app/)** · **[Hackathon](https://firebasehybridaihackathon.devpost.com/)** · **[Official Moroccan source](https://www.passeport.ma/Home/PiecesAuMaroc?typePasseport=bio)**

## The problem

A routine visit to a passport counter can turn into a wasted journey when a single circumstance changes the required paperwork. In our narrowly scoped example, a Moroccan adult renewing a biometric passport may need different documentation depending on whether their previous passport is available or was lost or stolen. OneTrip highlights this before they leave.

This is a **prototype**, not a Moroccan government service. It does not verify identities, confirm document authenticity or guarantee approval. The checklist is limited to adult biometric passport applications submitted in Morocco; source requirements were reviewed on **2026-11-25** and may change.

## What you can do

- Tell OneTrip in plain English what happened to your previous passport, or choose a scenario manually.
- Receive a **model suggestion with an evidence quote**, then **confirm** before it is applied. The model cannot create documentary requirements.
- Compare **A → B → A**: ordinary renewal → previous passport lost → ordinary renewal restored. The applicable declaration appears and disappears accordingly.
- Mark required items as present and see **missing items first**, with the full checklist and official source available.
- Request an optional explanation in the cloud after a separate consent step.
- Use the manual, deterministic checklist even when AI is not available.

## Actual Firebase Hybrid AI behavior

| Platform / flow | Inference mode | Observed inference source | Important distinction |
|---|---|---|---|
| Chrome Desktop: private note analysis | `ONLY_ON_DEVICE` | `ON_DEVICE` | Observed working after turning off network in an already loaded browser session. Cold-start offline not proven. |
| Chrome Desktop: optional checklist explanation | `ONLY_IN_CLOUD` | `IN_CLOUD` | Sends only a minimal structured summary after consent, not the raw note. |
| Android native: note analysis on Samsung Galaxy A07 | `PREFER_ON_DEVICE` | `IN_CLOUD` | Galaxy A07 uses cloud fallback; the **raw note can leave the device** after explicit consent. Not an Android on-device Nano claim. |
| Android native: optional checklist explanation | `ONLY_IN_CLOUD` | `IN_CLOUD` | Sends scenario and missing-item labels after consent, not the raw note. |

**Technical trust boundary:** Firebase AI Logic handles all generative inference. Source validation checks `inferenceSource`. A separate deterministic rules engine handles the requirements; AI outputs are untrusted suggestions. An answer must be confirmed by the user, and an uncertain scenario cannot be marked fully ready solely because a model says so.

## Project structure

- `web/` — JavaScript + Vite + Firebase AI Logic Web client, tests and Firebase Hosting configuration.
- `android/` — Kotlin + Jetpack Compose + Firebase AI Logic Android client, rules parity tests.
- `docs/` — judge reproducibility instructions, evidence and submission text.
- `evidence/` — selected real-device screenshots (no private identity documents).

## Run — Web / Chrome Desktop

Prerequisites: Node.js/npm, supported Chrome Desktop with the browser on-device model available, and a Firebase project configured for AI Logic and App Check.

```powershell
cd web
npm ci
npm run verify
npm run build
Copy-Item .env.example .env.local
# Fill in your own Firebase Web client configuration and App Check site key.
npm run dev
```

Open http://127.0.0.1:5173/. The manual rules and A/B/A work without configured AI services. For Firebase inference, configure the Firebase Web app, AI Logic, App Check and local debug token per Firebase documentation. Never publish `.env.local`, App Check debug tokens or service-account keys.

Local AI may require a model download and Chrome's supported built-in AI settings. On-device inference is not promised on every browser/device. A successful cloud response requires App Check and internet.

## Run — Android native

Prerequisites: Android Studio, Android SDK Platform 35, Java 17+, connected device and a Firebase Android application registered with **`com.onetrip.hybrid`**.

1. Download your own Firebase Android config to **`android/app/google-services.json`** (excluded from version control).
2. Register the Android app in Firebase App Check. For a locally built **debug** APK, register its private Debug App Check token; never commit that token.
3. Build and install:

```powershell
cd android
py -3.12 scripts\verify-static.py --require-firebase
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug --no-daemon --max-workers=1
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

The included `gradlew.bat` in the source is a project bootstrap described in `android/README.md`, not necessarily the standard `gradle-wrapper.jar` distribution. On Galaxy A07, cloud fallback requires network access and permission to send the note to Gemini Cloud. A debug build is not a production Play Integrity release. An independently installable public APK with production App Check is **not yet claimed**.

## Evidence and reproducibility

- Web source `web/src/firebase-ai.mjs`: explicit `ONLY_ON_DEVICE` and `ONLY_IN_CLOUD` calls.
- Android source `android/app/src/main/java/com/onetrip/hybrid/FirebaseHybrid.kt`: `PREFER_ON_DEVICE` and `ONLY_IN_CLOUD` calls.
- Web automated tests: `cd web; npm run verify`.
- Android unit tests/build: `cd android; .\gradlew.bat :app:testDebugUnitTest :app:assembleDebug`.
- Manual A → B → A: changes the conditional loss/theft declaration without asking AI to generate rules.
- Evidence and screenshots: `docs/EVIDENCE_MATRIX_EN.md` and `evidence/`.

## Privacy and limitations

No personal ID numbers, names, identity scans or passport photos are needed for the demo. The Android hybrid classifier **may send the entered raw note to cloud** after opt-in; the Web private classifier is `ONLY_ON_DEVICE`. Neither platform guarantees submission acceptance. The checklist relies on self-reported item availability and an official source snapshot, not on formal document verification.

The scope is deliberately limited: no application for minors, no automatic legal advice, no OCR, no government integration, no biometric or identity processing. Existing document requirements must be rechecked before real use.

## Built during #BuildHybridAI 2026

The OneTrip prototype and the multi-platform Firebase Hybrid AI flows were developed/tested during the November 2026 competition period, as documented by the project logs and evidence. If any code/assets were imported from before Nov 11, disclose them explicitly in the Devpost submission before publishing.

## License

MIT — see [`LICENSE`](LICENSE). This is an open-source prototype, not an official government product.
