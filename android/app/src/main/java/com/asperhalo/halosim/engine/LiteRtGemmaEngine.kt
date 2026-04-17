package com.asperhalo.halosim.engine

import com.asperhalo.halosim.model.InferenceInput
import com.asperhalo.halosim.model.InferenceResult

class LiteRtGemmaEngine : GemmaEngine {
    override val engineId = "litert-gemma4-e4b-placeholder"

    override suspend fun analyze(input: InferenceInput): InferenceResult {
        return InferenceResult.uncertain(
            reason = "LiteRT-LM 尚未接入。此 placeholder 保留 Gemma 4 E4B on-device 推論介面。",
            modelId = engineId,
            latencyMs = 0L
        )
    }
}
