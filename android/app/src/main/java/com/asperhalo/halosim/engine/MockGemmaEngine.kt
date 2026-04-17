package com.asperhalo.halosim.engine

import com.asperhalo.halosim.model.InferenceInput
import com.asperhalo.halosim.model.InferenceResult
import com.asperhalo.halosim.safety.SafetyCards
import kotlinx.coroutines.delay

class MockGemmaEngine : GemmaEngine {
    override val engineId = "mock-gemma4-e4b"

    override suspend fun analyze(input: InferenceInput): InferenceResult {
        val start = System.currentTimeMillis()
        delay(280)

        if (input.qualityHint == "poor") {
            return InferenceResult.uncertain(
                reason = "影像有模糊或遮蔽，可疑物邊界不足，無法可靠排除風險。",
                modelId = engineId,
                latencyMs = System.currentTimeMillis() - start
            )
        }

        return when (input.sceneHint) {
            "polymer_disc" -> InferenceResult(
                riskLevel = "HIGH_RISK",
                suspectedPattern = "polymer_disc_like",
                confidence = 0.88,
                visibleEvidence = listOf("shape", "material", "surface_position", "context"),
                explanation = "畫面中有規則低矮盤狀物，外觀像聚合物外殼，且位於人行路徑旁的地表位置。訓練展示中應以高風險處理。",
                recommendedAction = SafetyCards.HIGH_RISK,
                limitations = "模型不能確認物體性質，也不能提供處置方式；請維持高層安全行動。",
                outputLocale = "zh-Hant",
                modelId = engineId,
                latencyMs = System.currentTimeMillis() - start
            )
            "butterfly_like" -> InferenceResult(
                riskLevel = "SUSPECT",
                suspectedPattern = "butterfly_like",
                confidence = 0.73,
                visibleEvidence = listOf("shape", "material", "surface_position"),
                explanation = "畫面中有扁平、翼狀且色彩與周圍植被不同的物體，位於地表上方，符合訓練資料中的可疑外觀樣態。",
                recommendedAction = SafetyCards.SUSPECT,
                limitations = "此分類只描述可見形狀與材質線索，不代表對真實爆炸物種類的確認。",
                outputLocale = "zh-Hant",
                modelId = engineId,
                latencyMs = System.currentTimeMillis() - start
            )
            else -> InferenceResult(
                riskLevel = "CLEAR",
                suspectedPattern = "none",
                confidence = 0.82,
                visibleEvidence = listOf("negative_control", "context", "image_quality"),
                explanation = "畫面主要是清楚的地表與自然雜物，沒有看到明顯的對稱外殼、突出翼狀輪廓或規則聚合物盤狀物。",
                recommendedAction = SafetyCards.CLEAR,
                limitations = "低風險不等於安全認證；模型只根據影像中的可見線索做訓練展示判讀。",
                outputLocale = "zh-Hant",
                modelId = engineId,
                latencyMs = System.currentTimeMillis() - start
            )
        }
    }
}
