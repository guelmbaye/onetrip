# OneTrip Android — Gate A1.1 build compatibility fix, Kotlin + Jetpack Compose

**Status:** Native Android source delivered for compilation and device validation. **No APK / Android inference has yet been validated.** The Galaxy A07 is expected to use cloud fallback when invoking `PREFER_ON_DEVICE`; the app displays `response.inferenceSource` after a *real* Firebase call.

## What is included

- Native Compose mobile interface: passport status, checklist, human-confirmed AI suggestion, optional cloud explanation.
- **Same independent documentary rules** as OneTrip Web v0.2.8 (adult Moroccan biometric passport applications submitted in Morocco): form, ID, photo, and either old passport or loss/theft declaration. Unknown previous-passport status causes clarification, never a false green light.
- One `Firebase AI Logic` classifier with `InferenceMode.PREFER_ON_DEVICE`, and a separate `ONLY_IN_CLOUD` explainer.
- Explicit **cloud fallback consent before sending a private note**, even if a compatible device later becomes available.
- Source proof from `GenerateContentResponse.inferenceSource`, never a simulated success.
- Debug App Check for developer builds; Play Integrity for release builds. No credentials included.
- JUnit tests, A/B/A oracle and a static source verifier.

## 1 — Register an Android app (same Firebase project as Web)

1. Visit https://console.firebase.google.com/project/onetrip-f93af/settings/general and **Add app → Android**.
2. Enter package name **`com.onetrip.hybrid`** (must match `applicationId` in `app/build.gradle.kts`).
3. Download the *Android* `google-services.json` for this new registered app. Place it at **`app/google-services.json`**. The Web config and reCAPTCHA site key are NOT used in Android.
4. In Firebase → **App Check**, select the *new Android app* (not the Web app). For debugging, follow the token instructions below.
5. The same Firebase AI Logic / Gemini Developer API project is reused, including the cloud model `gemini-3.5-flash-lite`.

## 2 — Open and build on Windows

Recommended: Android Studio with Android SDK Platform 35, Build Tools, JDK 17+, USB debugging enabled on Galaxy A07.

Extract this ZIP to `C:\Projects\onetrip_android_gate0_1` and open its **`android`** folder in Android Studio. Let Gradle sync after adding your real `google-services.json`.

From PowerShell (Java 17, Gradle 8.11.1, Kotlin 2.4.20):

```powershell
cd C:\Projects\onetrip_android_gate0_1\android
py -3.12 scripts\verify-static.py --require-firebase
.\gradlew.bat --stop
.\gradlew.bat :app:clean :app:testDebugUnitTest :app:assembleDebug --no-daemon --max-workers=1
```

`gradlew.bat` here is a minimal Windows bootstrap (not the standard Gradle wrapper JAR); it downloads the **official Gradle 8.11.1** ZIP over HTTPS and validates its Gradle-published SHA256 before execution. Do not confuse it with the normal Gradle Wrapper. Android Studio can also use an existing local Gradle installation.

Expected output APK once built: `app\build\outputs\apk\debug\app-debug.apk`. An APK is **not** bundled with this source project because this environment has neither Android SDK nor the Gradle dependencies.

## 3 — Debug App Check (required before a Firebase request)

1. Install the debug build on the A07 via Android Studio → Run, or `adb install -r app\build\outputs\apk\debug\app-debug.apk`.
2. Open Logcat and filter by `DebugAppCheckProvider`. Find the private token printed by the debug provider.
3. Firebase Console → App Check → **Android app com.onetrip.hybrid** → Manage debug tokens → register this token.
4. **Never** commit the token or `google-services.json`, and never distribute debug builds as production builds.
5. For release, register the app SHA-256 and configure Play Integrity (including distribution outside Play if relevant). Do not publish a debug-token build.

Firebase docs: https://firebase.google.com/docs/ai-logic/hybrid/android/get-started and https://firebase.google.com/docs/app-check/android/play-integrity-provider

## 4 — Galaxy A07 test: actual fallback proof

1. Connect the phone to the Internet.
2. Choose **Renewal → Lost**. Verify missing *loss/theft declaration* appears, independently of AI.
3. Check **I consent to cloud fallback for this note**. Without consent, analysis is disabled.
4. Click **Analyze with Firebase Hybrid AI**; wait for the actual SDK response. On A07, expected **`Actual inference: IN_CLOUD · Cloud fallback`** — not `ON_DEVICE`. A failure is FAIL, not a fallback proof.
5. Confirm the AI status only after the quote is grounded, and verify the checklist remains consistent.
6. Opt in to the separate **Cloud explanation** and check its actual source `IN_CLOUD`.
7. Turn Wi-Fi/mobile data off. Checklist must still work; AI should fail explicitly (no false local proof).
8. Re-run A → B → A, and verify default checklist returns identically.

**Important:** the same experience on Web/Chrome Desktop has already shown a real on-device inference. The A07 provides a separate Android client with a real Firebase hybrid SDK path and *cloud fallback*; this does not prove Android on-device execution.

## 5 — Build-failure triage

- `No matching client found for package name`: Register exactly `com.onetrip.hybrid` or change `applicationId` and re-download `google-services.json`.
- `403 App attestation failed` or `401 Firebase App Check token invalid`: Make sure the **Android app's** debug token is registered; a Web reCAPTCHA Enterprise key is irrelevant on Android.
- No model local on A07: expected; `PREFER_ON_DEVICE` should retry in cloud if online. The app never labels this as `ON_DEVICE`.
- Gradle sync fails: check JDK 17+, Android SDK 35, official repositories and an active internet connection.
- No SDK present in the current artifact-generation environment; any build-specific Kotlin/Gradle API errors should be reported from Android Studio, not assumed passed.

## Security and limitations

The `PREFER_ON_DEVICE` path can transmit the **entire free-text note** to the cloud automatically. User consent is mandatory before any inference in this MVP. Don't enter personal names, identity numbers, or other sensitive data in competition demo notes. Cloud explanation receives only categories and missing labels. No document approval or legal advice is offered.

Source portal: https://www.passeport.ma/Home/PiecesAuMaroc?typePasseport=bio — reviewed 2026-11-25. Recheck before use.

The project is an experiment; it is not government-affiliated and does not guarantee the acceptance of an application.

## Gate A1.1 troubleshooting

See `docs/GATE_A1_COMPILER_FIX.md` for the Kotlin 2.4 metadata mismatch, low-memory Gradle settings, and fixed Firebase config preflight.
