package com.onetrip.hybrid

import android.app.Application
import com.google.firebase.FirebaseApp
import com.google.firebase.appcheck.FirebaseAppCheck
import com.google.firebase.appcheck.debug.DebugAppCheckProviderFactory
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory

class OneTripApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        checkNotNull(FirebaseApp.initializeApp(this)) {
            "Firebase config missing: add app/google-services.json downloaded for com.onetrip.hybrid"
        }
        // The debug token is printed to logcat. Register it in Firebase App Check > Android app.
        // Debug and release builds MUST NOT share an attestation provider.
        FirebaseAppCheck.getInstance().installAppCheckProviderFactory(
            if (BuildConfig.DEBUG) DebugAppCheckProviderFactory.getInstance()
            else PlayIntegrityAppCheckProviderFactory.getInstance()
        )
    }
}
