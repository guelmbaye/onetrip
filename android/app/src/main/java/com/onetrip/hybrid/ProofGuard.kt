package com.onetrip.hybrid

/** Pure validation of untrusted LLM output. This is intentionally independent of Firebase. */
object ProofGuard {
    enum class Claim { AVAILABLE, LOST, STOLEN, UNCERTAIN }
    data class Suggestion(val claim: Claim, val evidence: String)

    fun validate(claimText: String, certainty: String, evidence: String, note: String): Suggestion? {
        val claim = when (claimText.lowercase()) {
            "available" -> Claim.AVAILABLE
            "lost" -> Claim.LOST
            "stolen" -> Claim.STOLEN
            "uncertain" -> Claim.UNCERTAIN
            else -> return null
        }
        if (certainty !in setOf("clear", "ambiguous")) return null
        if (evidence.isBlank() || !note.contains(evidence, ignoreCase = true)) return null
        val caution = Regex("\\b(not sure|unsure|uncertain|maybe|perhaps|whether|cannot find|can't find|i think|i guess|but|however|found it|didn't|don't know)\\b", RegexOption.IGNORE_CASE)
        if (claim != Claim.UNCERTAIN && caution.containsMatchIn(note)) return null
        val explicit = when {
            Regex("\\bi (have )?lost my (old|previous) passport\\b", RegexOption.IGNORE_CASE).containsMatchIn(note) -> Claim.LOST
            Regex("\\bi (still )?have my (old|previous) passport\\b", RegexOption.IGNORE_CASE).containsMatchIn(note) -> Claim.AVAILABLE
            Regex("\\bmy (old|previous) passport (was|has been) stolen\\b", RegexOption.IGNORE_CASE).containsMatchIn(note) -> Claim.STOLEN
            else -> null
        }
        if (explicit != null && explicit != claim) return null
        if (certainty == "ambiguous" && claim != Claim.UNCERTAIN && explicit != claim) return null
        return Suggestion(claim, evidence)
    }
}
