package com.onetrip.hybrid

import org.junit.Assert.*
import org.junit.Test

class PassportRulesTest {
    @Test fun baselineReadyAndPriorPassportRequired() {
        val result = PassportRules.evaluate(PassportRules.Scenario())
        assertEquals(PassportRules.Status.READY_TO_REVIEW, result.status)
        assertTrue(PassportRules.Doc.OLD in result.required)
        assertFalse(PassportRules.Doc.DECLARATION in result.required)
    }
    @Test fun lostRequiresDeclarationNotOldPassport() {
        val result = PassportRules.evaluate(PassportRules.Scenario(previous = PassportRules.Previous.LOST))
        assertTrue(PassportRules.Doc.DECLARATION in result.missing)
        assertFalse(PassportRules.Doc.OLD in result.required)
    }
    @Test fun stolenRequiresDeclaration() {
        val result = PassportRules.evaluate(PassportRules.Scenario(previous = PassportRules.Previous.STOLEN))
        assertTrue(PassportRules.Doc.DECLARATION in result.missing)
    }
    @Test fun uncertainNeverLooksReady() {
        val result = PassportRules.evaluate(PassportRules.Scenario(previous = PassportRules.Previous.UNCERTAIN))
        assertEquals(PassportRules.Status.NEEDS_CLARIFICATION, result.status)
    }
    @Test fun firstApplicationDoesNotNeedOldPassport() {
        val result = PassportRules.evaluate(PassportRules.Scenario(procedure = PassportRules.Procedure.FIRST))
        assertEquals(3, result.required.size)
        assertFalse(PassportRules.Doc.DECLARATION in result.required)
    }
    @Test fun independentAba() { assertTrue(PassportRules.abaProof()) }
    @Test fun missingCommonDocumentIsStillCaught() {
        val result = PassportRules.evaluate(PassportRules.Scenario(present = setOf(PassportRules.Doc.ID, PassportRules.Doc.PHOTO, PassportRules.Doc.OLD)))
        assertTrue(PassportRules.Doc.FORM in result.missing)
    }
    @Test fun fixedPresets() {
        val input = PassportRules.Scenario(procedure = PassportRules.Procedure.FIRST)
        assertEquals("I am applying for my first passport.", PassportRules.preset(input))
    }
}
