package com.asperhalo.halosim.engine

import com.asperhalo.halosim.model.InferenceInput
import com.asperhalo.halosim.model.InferenceResult

interface GemmaEngine {
    val engineId: String

    suspend fun analyze(input: InferenceInput): InferenceResult
}
