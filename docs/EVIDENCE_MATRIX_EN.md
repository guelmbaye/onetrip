# OneTrip — Evidence matrix, as of 29 Nov 2026

| Claim | Evidence available | Status / limitation |
|---|---|---|
| Web Vite build and automated rule/inference tests | Windows terminal screenshots/logs from project development | Observed PASS on earlier revisions; re-run `npm run verify` and `npm run build` on the **exact public repo snapshot**. |
| Public Web site opens | https://onetrip-f93af.web.app/ and user screenshots | Confirmed during development; requires public recheck at submission. |
| Chrome on-device AI inference | User screenshots showing actual `ON_DEVICE` and console proof | Observed. |
| Chrome inference with network set to Offline | User screenshot/video evidence of fresh request on a previously loaded page | Observed; cold-start offline not demonstrated. |
| Chrome cloud explanation | User screenshots showing `IN_CLOUD · VERIFIED` on public Firebase Hosting app | Observed. |
| Firebase Web App Check production | Re-deploy with corrected reCAPTCHA key followed by successful cloud call | Observed working. |
| Android native APK installed and running | Real Galaxy A07 screenshots | Observed. |
| Android Firebase AI Logic hybrid fallback | Real-device screenshot: `Actual inference: IN_CLOUD · Cloud fallback` after `PREFER_ON_DEVICE` | Observed. Not `ON_DEVICE` on this handset. |
| Android optional cloud explanation | Real-device screenshot showing actual `IN_CLOUD` and explanation | Observed. |
| Android A/B/A | Three real-device screenshots: With me → Lost → With me; declaration appears only in Lost | Observed. |
| Android offline error UX | Two real-device screenshots; clear text after disabling connection | Observed; manual checklist remains visible. |
| Production-grade Android App Check / public signed APK | No production Play Integrity attestation demonstrated | **Not yet established**. Debug App Check was used for tests. |
| Real applicants saved time / fewer rejections | No field/user study supplied | **Not claimed**. |
| Official acceptance of paperwork | No government approval or linkage | **Not claimed**. |

## One-sentence technically honest description

"OneTrip combines proven on-device Firebase AI Logic inference in Chrome Desktop with a native Android client that uses the same hybrid API and transparently falls back to cloud on a Galaxy A07; an independent source-backed checklist and user confirmation govern every administrative decision."

## Selected screenshots bundled with this submission pack

Images under `screenshots/` are original user-provided device screenshots. They document demo states only. They are not reconstructed results and do not contain App Check debug secrets. Inspect each before publishing to confirm no personal notification or identifier is visible.
