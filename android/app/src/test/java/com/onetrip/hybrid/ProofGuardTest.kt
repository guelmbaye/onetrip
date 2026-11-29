package com.onetrip.hybrid

import org.junit.Assert.*
import org.junit.Test

class ProofGuardTest {
    @Test fun exactQuoteRequired() {
        assertNull(ProofGuard.validate("lost", "clear", "invented quote", "I lost my previous passport."))
    }
    @Test fun directLostAccepted() {
        assertNotNull(ProofGuard.validate("lost", "clear", "I lost my previous passport", "I lost my previous passport."))
    }
    @Test fun contradictoryRejected() {
        assertNull(ProofGuard.validate("available", "clear", "I lost my previous passport", "I lost my previous passport"))
    }
    @Test fun unsureNeverPromoted() {
        val note = "I am not sure whether my previous passport is lost."
        assertNull(ProofGuard.validate("lost", "clear", "my previous passport is lost", note))
    }
}
