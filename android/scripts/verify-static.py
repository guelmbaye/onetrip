#!/usr/bin/env python3
"""Check build safety without publishing or copying Firebase credentials.

    python scripts/verify-static.py
    python scripts/verify-static.py --require-firebase
"""
from pathlib import Path
import json
import sys

p = Path(__file__).resolve().parents[1]
app = p / 'app'
main = (app / 'src/main/java/com/onetrip/hybrid/MainActivity.kt').read_text(encoding='utf-8')
hybrid = (app / 'src/main/java/com/onetrip/hybrid/FirebaseHybrid.kt').read_text(encoding='utf-8')
application = (app / 'src/main/java/com/onetrip/hybrid/OneTripApplication.kt').read_text(encoding='utf-8')
rules = (app / 'src/main/java/com/onetrip/hybrid/PassportRules.kt').read_text(encoding='utf-8')
gradle = (p / 'build.gradle.kts').read_text(encoding='utf-8')
ignore = (p / '.gitignore').read_text(encoding='utf-8')
config = app / 'google-services.json'
require_firebase = '--require-firebase' in sys.argv
firebase_valid = True
firebase_message = 'not included (normal for source ZIP)'
if config.exists():
    try:
        settings = json.loads(config.read_text(encoding='utf-8'))
        clients = settings.get('client', [])
        packages = [
            c.get('client_info', {}).get('android_client_info', {}).get('package_name')
            for c in clients
        ]
        firebase_valid = ('com.onetrip.hybrid' in packages and
                          settings.get('project_info', {}).get('project_id') == 'onetrip-f93af')
        firebase_message = ('valid Android app configuration' if firebase_valid
                            else 'wrong project ID or Android package')
    except (ValueError, UnicodeError, OSError):
        firebase_valid = False
        firebase_message = 'malformed JSON'
elif require_firebase:
    firebase_valid = False
    firebase_message = 'missing app/google-services.json (download it from Firebase)'

checks = {
    'native Compose UI': 'fun OneTripScreen()' in main,
    'hybrid PREFER_ON_DEVICE': 'InferenceMode.PREFER_ON_DEVICE' in hybrid,
    'strict cloud path': 'InferenceMode.ONLY_IN_CLOUD' in hybrid,
    'source proof': 'inferenceSource' in hybrid,
    'explicit consent': 'consentToHybridCloud' in main,
    'safe confirm': 'Confirm & apply suggestion' in main,
    'independent rules': 'fun evaluate(' in rules,
    'A/B/A parity': 'fun abaProof()' in rules,
    'Kotlin compiler handles metadata 2.4': gradle.count('version "2.4.20"') == 2,
    'Kotlin JVM target DSL': (
        'kotlinOptions' not in (app / 'build.gradle.kts').read_text(encoding='utf-8')
        and 'compilerOptions' in (app / 'build.gradle.kts').read_text(encoding='utf-8')
        and 'JvmTarget.JVM_17' in (app / 'build.gradle.kts').read_text(encoding='utf-8')
    ),
    'Firebase config is gitignored': 'google-services.json' in ignore,
    'Firebase Android config': firebase_valid,
    'debug-only App Check': 'if (BuildConfig.DEBUG)' in application,
}
for name, okay in checks.items():
    extra = ' (' + firebase_message + ')' if name == 'Firebase Android config' else ''
    print(('PASS' if okay else 'FAIL') + ' ' + name + extra)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PACKAGE PASS {len(checks)}/{len(checks)} static checks')
