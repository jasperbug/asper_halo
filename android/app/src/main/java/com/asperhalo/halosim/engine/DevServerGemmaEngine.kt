package com.asperhalo.halosim.engine

import com.asperhalo.halosim.model.InferenceInput
import com.asperhalo.halosim.model.InferenceResult
import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

class DevServerGemmaEngine(
    private val endpoint: String = "http://10.0.2.2:5173/analyze"
) : GemmaEngine {
    override val engineId = "dev-server-gemma"

    override suspend fun analyze(input: InferenceInput): InferenceResult = withContext(Dispatchers.IO) {
        val start = System.currentTimeMillis()
        try {
            val connection = (URL(endpoint).openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"
                connectTimeout = 3000
                readTimeout = 10000
                doOutput = true
                setRequestProperty("content-type", "application/json")
            }
            val payload = JSONObject()
                .put("schema_version", "asper-halo.inference.v2")
                .put("image_uri", input.imageUri)
                .put("scene", input.sceneHint)
                .put("quality", input.qualityHint)
                .put("locale", "zh-Hant")
                .toString()

            connection.outputStream.use { it.write(payload.toByteArray(Charsets.UTF_8)) }
            if (connection.responseCode !in 200..299) {
                return@withContext InferenceResult.uncertain(
                    reason = "dev_server 回傳 HTTP ${connection.responseCode}。",
                    modelId = engineId,
                    latencyMs = System.currentTimeMillis() - start
                )
            }

            val body = connection.inputStream.bufferedReader().use { it.readText() }
            parseResult(JSONObject(body), System.currentTimeMillis() - start)
        } catch (error: Exception) {
            InferenceResult.uncertain(
                reason = "dev_server 無法使用：${error.message ?: "unknown error"}",
                modelId = engineId,
                latencyMs = System.currentTimeMillis() - start
            )
        }
    }

    private fun parseResult(json: JSONObject, latencyMs: Long): InferenceResult {
        val evidence = json.optJSONArray("visible_evidence")
        val visibleEvidence = buildList {
            if (evidence != null) {
                for (index in 0 until evidence.length()) add(evidence.optString(index))
            }
        }.ifEmpty { listOf("context") }

        return InferenceResult(
            riskLevel = json.optString("risk_level", "UNCERTAIN"),
            suspectedPattern = json.optString("suspected_pattern", "unknown"),
            confidence = json.optDouble("confidence", 0.35).coerceIn(0.0, 1.0),
            visibleEvidence = visibleEvidence,
            explanation = json.optString(
                "explanation",
                json.optString("explanation_zh", "dev_server 未提供說明。")
            ),
            recommendedAction = json.optString(
                "recommended_action",
                json.optString("recommended_action_zh", "停止、不要觸碰、通知受訓人員。")
            ),
            limitations = json.optString(
                "limitations",
                json.optString("limitations_zh", "這是開發環境輸出。")
            ),
            outputLocale = json.optString("output_locale", "zh-Hant"),
            modelId = json.optString("model_id", engineId),
            latencyMs = json.optLong("latency_ms", latencyMs)
        )
    }
}
