package com.asperhalo.halosim.model

data class InferenceInput(
    val imageUri: String?,
    val sceneHint: String,
    val qualityHint: String
)

data class InferenceResult(
    val riskLevel: String,
    val suspectedPattern: String,
    val confidence: Double,
    val visibleEvidence: List<String>,
    val explanation: String,
    val recommendedAction: String,
    val limitations: String,
    val outputLocale: String,
    val modelId: String,
    val latencyMs: Long
) {
    companion object {
        fun uncertain(reason: String, modelId: String = "android-fallback", latencyMs: Long = 0L) =
            InferenceResult(
                riskLevel = "UNCERTAIN",
                suspectedPattern = "unknown",
                confidence = 0.35,
                visibleEvidence = listOf("image_quality", "context"),
                explanation = reason,
                recommendedAction = "影像不足以做可靠判讀。停止前進、不要觸碰可疑物，從安全距離重新拍攝或交由受訓人員評估。",
                limitations = "這是訓練展示用的保守 fallback；不能作為真實危害判定或排雷依據。",
                outputLocale = "zh-Hant",
                modelId = modelId,
                latencyMs = latencyMs
            )
    }
}
