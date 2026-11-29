package com.onetrip.hybrid

import android.os.Bundle
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private val teal = Color(0xFF008F80)
private val ink = Color(0xFF102F42)
private val page = Color(0xFFF4FAF8)
private val alertBg = Color(0xFFFFEFE6)
private val okBg = Color(0xFFDDF8ED)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MaterialTheme(colorScheme = lightColorScheme(primary = teal)) { OneTripScreen() } }
    }
}

@Composable
fun OneTripScreen() {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    var scenario by remember { mutableStateOf(PassportRules.Scenario()) }
    var note by remember { mutableStateOf(PassportRules.preset(scenario)) }
    var noteIsCustom by remember { mutableStateOf(false) }
    var consentToHybridCloud by remember { mutableStateOf(false) }
    var consentToExplanation by remember { mutableStateOf(false) }
    var isAnalyzing by remember { mutableStateOf(false) }
    var isExplaining by remember { mutableStateOf(false) }
    var suggestion by remember { mutableStateOf<ProofGuard.Suggestion?>(null) }
    var suggestedContext by remember { mutableStateOf<Pair<String, PassportRules.Scenario>?>(null) }
    var analysisSource by remember { mutableStateOf<String?>(null) }
    var explanation by remember { mutableStateOf("") }
    var explanationSource by remember { mutableStateOf<String?>(null) }
    var lastMessage by remember { mutableStateOf("") }
    val outcome = PassportRules.evaluate(scenario)

    fun changeScenario(next: PassportRules.Scenario) {
        val oldPreset = PassportRules.preset(scenario)
        if (!noteIsCustom || note == oldPreset) { note = PassportRules.preset(next); noteIsCustom = false }
        scenario = next
        suggestion = null
        suggestedContext = null
        explanation = ""
        explanationSource = null
        analysisSource = null
        lastMessage = if (noteIsCustom) "Your custom note is preserved. Review it before analyzing." else "Checklist updated."
    }

    Column(Modifier.fillMaxSize().background(page).verticalScroll(rememberScrollState()).padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("OneTrip", fontSize = 30.sp, color = ink, fontWeight = FontWeight.ExtraBold)
        Text("Go prepared. Come back happy.", fontSize = 19.sp, color = teal, fontWeight = FontWeight.Bold)
        Text("Your passport checklist, before the trip.", color = ink)
        Panel {
            Text("1 · Tell us your situation", fontWeight = FontWeight.Bold, color = ink, fontSize = 18.sp)
            Spacer(Modifier.height(8.dp))
            Text("Application", fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Choice("Renewal", scenario.procedure == PassportRules.Procedure.RENEWAL, Modifier.weight(1f)) {
                    changeScenario(scenario.copy(procedure = PassportRules.Procedure.RENEWAL))
                }
                Choice("First passport", scenario.procedure == PassportRules.Procedure.FIRST, Modifier.weight(1f)) {
                    changeScenario(scenario.copy(procedure = PassportRules.Procedure.FIRST))
                }
            }
            if (scenario.procedure == PassportRules.Procedure.RENEWAL) {
                Text("My previous passport is…", fontWeight = FontWeight.SemiBold)
                val options = listOf(
                    PassportRules.Previous.AVAILABLE to "With me", PassportRules.Previous.LOST to "Lost",
                    PassportRules.Previous.STOLEN to "Stolen", PassportRules.Previous.UNCERTAIN to "Not sure"
                )
                options.chunked(2).forEach { pair ->
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        pair.forEach { (value, label) ->
                            Choice(label, scenario.previous == value, Modifier.weight(1f)) {
                                val updated = scenario.copy(previous = value)
                                changeScenario(updated)
                            }
                        }
                    }
                }
            }
            Text("In your own words", fontWeight = FontWeight.SemiBold)
            OutlinedTextField(value = note, onValueChange = {
                note = it
                noteIsCustom = true
                suggestion = null
                suggestedContext = null
                analysisSource = null
                lastMessage = ""
            }, modifier = Modifier.fillMaxWidth(), minLines = 2, maxLines = 4)
            if (noteIsCustom) TextButton(onClick = {
                note = PassportRules.preset(scenario)
                noteIsCustom = false
                suggestion = null
            }) { Text("Use selected options as text") }
            if (scenario.procedure == PassportRules.Procedure.FIRST) {
                InfoBanner("First passport — checklist ready", "No previous passport to analyze. Your checklist is below.", okBg)
            } else {
                Text("A device without Gemini Nano will send this note to Gemini Cloud. Only continue if you agree.", color = ink, fontSize = 12.sp)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = consentToHybridCloud, onCheckedChange = { consentToHybridCloud = it })
                    Text("I consent to cloud fallback for this note", fontSize = 13.sp)
                }
                Button(
                    onClick = {
                        val submittedNote = note
                        val submittedScenario = scenario
                        isAnalyzing = true
                        suggestion = null
                        analysisSource = null
                        lastMessage = ""
                        scope.launch {
                            try {
                                val response = FirebaseHybrid.classify(submittedNote)
                                // State change guard: stale responses cannot be applied.
                                if (submittedNote == note && submittedScenario == scenario) {
                                    analysisSource = response.source
                                    suggestion = response.suggestion
                                    suggestedContext = submittedNote to submittedScenario
                                    lastMessage = if (suggestion == null) "AI response was inconclusive or not grounded. Choose manually." else "AI suggestion needs your confirmation."
                                }
                            } catch (e: Exception) {
                                analysisSource = null
                                lastMessage = if (!hasValidatedInternet(context)) {
                                    "No internet connection. AI analysis cannot finish on this device without cloud fallback. Your checklist still works offline."
                                } else {
                                    "AI analysis could not finish. Check your connection and try again."
                                }
                            }
                            finally { isAnalyzing = false }
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    enabled = !isAnalyzing && note.isNotBlank() && consentToHybridCloud
                ) { Text(if (isAnalyzing) "Analyzing…" else "Analyze with Firebase Hybrid AI") }
                analysisSource?.let { source ->
                    Text("Actual inference: $source" + if (source == "IN_CLOUD") " · Cloud fallback" else " · On-device", fontWeight = FontWeight.Bold, color = teal)
                }
                suggestion?.let { s ->
                    if (suggestedContext == (note to scenario)) {
                        InfoBanner("Suggested: ${s.claim.name.lowercase()}", "Evidence: \"${s.evidence}\"", okBg)
                        Button(onClick = {
                            val next = when (s.claim) {
                                ProofGuard.Claim.AVAILABLE -> PassportRules.Previous.AVAILABLE
                                ProofGuard.Claim.LOST -> PassportRules.Previous.LOST
                                ProofGuard.Claim.STOLEN -> PassportRules.Previous.STOLEN
                                ProofGuard.Claim.UNCERTAIN -> PassportRules.Previous.UNCERTAIN
                            }
                            changeScenario(scenario.copy(previous = next))
                            lastMessage = "Confirmed: ${next.name.lowercase()}. Checklist updated."
                        }, modifier = Modifier.fillMaxWidth()) { Text("Confirm & apply suggestion") }
                    }
                }
            }
            if (lastMessage.isNotBlank()) Text(lastMessage, color = ink, fontSize = 12.sp)
        }
        Panel {
            Text("2 · What do you already have?", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = ink)
            outcome.required.forEach { doc ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(checked = doc in scenario.present, onCheckedChange = { checked ->
                        val present = if (checked) scenario.present + doc else scenario.present - doc
                        changeScenario(scenario.copy(present = present))
                    })
                    Text(doc.title, modifier = Modifier.weight(1f), fontSize = 13.sp, color = ink)
                }
            }
            Text("Demo checkmarks are self-reported; nothing has been verified by a government office.", fontSize = 11.sp, color = ink)
        }
        Panel {
            Text("3 · Your checklist", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = ink)
            when (outcome.status) {
                PassportRules.Status.READY_TO_REVIEW -> InfoBanner("Looks good so far!", "All listed items are marked available. This is not official approval.", okBg)
                PassportRules.Status.NEEDS_ACTION -> InfoBanner("${outcome.missing.size} document(s) to check", outcome.missing.joinToString("\n") { it.title }, alertBg)
                PassportRules.Status.NEEDS_CLARIFICATION -> InfoBanner("Please clarify one detail", outcome.question.orEmpty(), alertBg)
            }
            Text("Based on official requirements (reviewed ${PassportRules.SOURCE_REVIEWED}). Rules can change.", fontSize = 11.sp, color = ink)
            Text("${PassportRules.SOURCE}", fontSize = 11.sp, color = teal, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
        Panel {
            Text("Optional cloud explanation", fontSize = 17.sp, color = ink, fontWeight = FontWeight.Bold)
            Text("Only your selected categories and missing-item labels are sent. Never your note.", fontSize = 12.sp)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Checkbox(checked = consentToExplanation, onCheckedChange = { consentToExplanation = it })
                Text("I agree to send this checklist summary", fontSize = 13.sp)
            }
            Button(enabled = consentToExplanation && !isExplaining, modifier = Modifier.fillMaxWidth(), onClick = {
                val startScenario = scenario
                isExplaining = true
                explanation = ""
                explanationSource = null
                scope.launch {
                    try {
                        val response = FirebaseHybrid.explain(startScenario, PassportRules.evaluate(startScenario))
                        if (scenario == startScenario) { explanation = response.text; explanationSource = response.source }
                    } catch (e: Exception) {
                        explanationSource = null
                        explanation = if (!hasValidatedInternet(context)) {
                            "You're offline. Cloud explanation requires an internet connection. Your checklist still works."
                        } else {
                            "Cloud explanation is temporarily unavailable. Please try again."
                        }
                    }
                    finally { isExplaining = false }
                }
            }) { Text(if (isExplaining) "Explaining…" else "Explain with Cloud AI") }
            explanationSource?.let { Text("Actual inference: $it", color = teal, fontWeight = FontWeight.Bold) }
            if (explanation.isNotBlank()) Text(explanation, color = ink)
        }
        Text("Independent A/B/A rules: ${if (PassportRules.abaProof()) "PASS" else "FAIL"} · Web + Android parity target", fontSize = 11.sp, color = ink)
        Text("Prototype · Adults in Morocco · Not a government service · No guarantee of approval", fontSize = 11.sp, color = ink)
    }
}

@Composable
private fun Panel(content: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier = Modifier.fillMaxWidth().border(1.dp, Color(0xFFD6E6E3), RoundedCornerShape(16.dp))
            .background(Color.White, RoundedCornerShape(16.dp)).padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp), content = content
    )
}

@Composable
private fun InfoBanner(title: String, subtitle: String, bg: Color) {
    Column(Modifier.fillMaxWidth().background(bg, RoundedCornerShape(12.dp)).padding(13.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(title, color = ink, fontWeight = FontWeight.Bold)
        Text(subtitle, color = ink, fontSize = 13.sp)
    }
}

@Composable
private fun Choice(title: String, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    Box(modifier.border(1.dp, if (selected) teal else Color(0xFFD6E6E3), RoundedCornerShape(10.dp))
        .background(if (selected) okBg else Color.White, RoundedCornerShape(10.dp))
        .clickable(onClick = onClick).padding(horizontal = 8.dp, vertical = 13.dp), contentAlignment = Alignment.Center) {
        Text(title, color = ink, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal, fontSize = 13.sp)
    }
}

/** Checks Android's last validated network state. Never used to block on-device inference;
 * only to present an understandable message when a request has already failed.
 */
private fun hasValidatedInternet(context: Context): Boolean {
    val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        ?: return false
    val network = connectivity.activeNetwork ?: return false
    val capabilities = connectivity.getNetworkCapabilities(network) ?: return false
    return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
        capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
}
