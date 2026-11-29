# OneTrip — Judge reproduction guide (Web and Android)

> Live Web demo: https://onetrip-f93af.web.app/ · Prototype only — Moroccan adults, application inside Morocco, source checked 2026-11-25. No actual identity documents required.

## Fast test — no setup required for manual checklist

1. Open OneTrip on the public Web URL.
2. Choose **A passport renewal → With me**. The ordinary renewal checklist includes the previous passport.
3. Choose **Lost**. The previous-passport requirement is replaced by the loss/theft declaration; note changes automatically.
4. Choose **With me** again. The original requirement reappears and the extra declaration is removed.
5. Try **Not sure**: it requires clarification, not a false all-clear.
6. Try **My first passport**: the previous-passport classifier is intentionally not offered; the first-application checklist remains available.

This A → B → A check does not require a generative model and shows the independent rules engine. Checked boxes are sample user declarations, not evidence of real documents.

## Web — reproduce true local inference

Requires a compatible Chrome Desktop installation with the on-device model downloaded (Chrome settings/model availability vary) and the public site to load correctly. The browser-only model may not be available on all hardware. If unavailable, use the source code and video proofs; **do not** claim a cloud inference was local.

1. On a compatible Chrome desktop, open public OneTrip and type `I lost my previous passport. I need to renew it.`
2. Click **Analyze privately with AI**; after a real call, look for `ON_DEVICE` and the quote. Approve the suggestion to update the checklist.
3. In DevTools → Network, select **Offline** after the page/model is loaded; edit the note to trigger a **new** local analysis. It can still report `ON_DEVICE`. This is **not** a demonstrated fresh-page offline cold start.
4. Re-enable network. Open the optional cloud explanation, grant consent and execute. The result should be `IN_CLOUD`.

Firebase App Check must be configured for the relevant deployment. The Web site has previously demonstrated the production cloud result; transient quota and connectivity errors remain possible.

## Android — native app, actual cloud fallback on Galaxy A07

Source location: `android/app/src/main/java/com/onetrip/hybrid/FirebaseHybrid.kt`. Package: `com.onetrip.hybrid`. The project can be built in Android Studio with Java 17+ and SDK 35 after registering your **own Firebase Android app** and adding `android/app/google-services.json` locally.

Build: `cd android; .\gradlew.bat :app:testDebugUnitTest :app:assembleDebug --no-daemon --max-workers=1`.

A debug build requires its **own private Android App Check debug token** to be authorized in Firebase Console for the corresponding registered app. Tokens cannot be supplied in a public repo. The observed Android proof came from the project developer's Galaxy A07; this README does not guarantee one-click cloud functionality for an arbitrary judge without configuration.

1. Install the Android debug APK and connect to Internet with a configured Firebase/App Check project.
2. Choose Renewal, enter `I have my previous passport. I am renewing it.`, explicitly consent to possible cloud fallback.
3. Tap **Analyze with Firebase Hybrid AI**. On Galaxy A07, an observed result was `Actual inference: IN_CLOUD · Cloud fallback`.
4. Confirm the suggestion and verify the checklist updates. Request the optional separate cloud explanation after its own consent; an actual `IN_CLOUD` source has been observed.
5. Disable Internet. The manual checklist still works, but on this A07 the AI request should explain that cloud fallback needs Internet. Do **not** interpret the failed request as local model execution.
6. With network off, select With me → Lost → With me; inspect the conditional requirement. This sequence was shown in developer screenshots.

## What has NOT been claimed

- On-device Gemini Nano inference on Galaxy A07, cold-start offline Web app, or phone-wide offline AI.
- Government integration, identity/document verification, real-world reduced trips, or approval guarantees.
- Tested public release APK with production Play Integrity. The available debug route is for developers who configure App Check securely.

## Source and evidence

Official Moroccan documentation: https://www.passeport.ma/Home/PiecesAuMaroc?typePasseport=bio

Firebase Hybrid AI documentation: https://firebase.google.com/docs/ai-logic/hybrid/

Source proof paths: Web `web/src/firebase-ai.mjs`; Android `android/app/src/main/java/com/onetrip/hybrid/FirebaseHybrid.kt`; Web rules `web/src/rules.mjs`; Android rules `android/app/src/main/java/com/onetrip/hybrid/PassportRules.kt`.
