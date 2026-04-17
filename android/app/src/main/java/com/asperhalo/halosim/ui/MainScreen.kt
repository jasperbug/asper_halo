package com.asperhalo.halosim.ui

import android.Manifest
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.rememberAsyncImagePainter
import com.asperhalo.halosim.engine.GemmaEngine
import com.asperhalo.halosim.model.InferenceInput
import com.asperhalo.halosim.model.InferenceResult
import kotlinx.coroutines.launch

@Composable
fun MainScreen(engine: GemmaEngine) {
    var imageUri by remember { mutableStateOf<Uri?>(null) }
    var sceneHint by remember { mutableStateOf("clear_path") }
    var qualityHint by remember { mutableStateOf("good") }
    var result by remember { mutableStateOf<InferenceResult?>(null) }
    var isAnalyzing by remember { mutableStateOf(false) }
    var showCamera by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("Mock engine ready") }
    val scope = rememberCoroutineScope()

    val pickImage = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        imageUri = uri
        showCamera = false
        status = if (uri == null) "No image selected" else "Image selected"
    }

    val requestCamera = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        showCamera = granted
        status = if (granted) "Camera ready" else "Camera permission denied"
    }

    fun analyze() {
        scope.launch {
            isAnalyzing = true
            result = engine.analyze(
                InferenceInput(
                    imageUri = imageUri?.toString(),
                    sceneHint = sceneHint,
                    qualityHint = qualityHint
                )
            )
            isAnalyzing = false
            status = engine.engineId
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("ASPER HALO", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
        Text(
            "本機地雷風險訓練模擬器",
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold
        )
        Text(status, color = MaterialTheme.colorScheme.secondary)

        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(8.dp),
            tonalElevation = 1.dp
        ) {
            Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (showCamera) {
                    CameraCaptureHost(
                        onCaptured = {
                            imageUri = it
                            showCamera = false
                            status = "Captured"
                        },
                        onError = { status = it },
                        modifier = Modifier.fillMaxWidth()
                    )
                } else if (imageUri != null) {
                    Image(
                        painter = rememberAsyncImagePainter(imageUri),
                        contentDescription = "待分析影像",
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(280.dp)
                            .clip(RoundedCornerShape(8.dp)),
                        contentScale = ContentScale.Crop
                    )
                } else {
                    Text("選擇圖片或開啟相機以開始 mock flow。")
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { pickImage.launch("image/*") }) {
                        Text("上傳圖片")
                    }
                    OutlinedButton(onClick = { requestCamera.launch(Manifest.permission.CAMERA) }) {
                        Text("開啟相機")
                    }
                }
            }
        }

        ChipRow(
            title = "場景",
            options = listOf("clear_path" to "清楚地表", "butterfly_like" to "翼狀", "polymer_disc" to "盤狀"),
            selected = sceneHint,
            onSelected = { sceneHint = it }
        )
        ChipRow(
            title = "影像品質",
            options = listOf("good" to "清楚", "poor" to "模糊/遮蔽"),
            selected = qualityHint,
            onSelected = { qualityHint = it }
        )

        Button(
            onClick = { analyze() },
            enabled = !isAnalyzing,
            modifier = Modifier.fillMaxWidth()
        ) {
            Text(if (isAnalyzing) "分析中" else "分析照片")
        }

        if (isAnalyzing) {
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
        }

        ResultPanel(result)
    }
}

@Composable
private fun ChipRow(
    title: String,
    options: List<Pair<String, String>>,
    selected: String,
    onSelected: (String) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, color = MaterialTheme.colorScheme.secondary, fontWeight = FontWeight.Bold)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            options.forEach { (value, label) ->
                FilterChip(
                    selected = selected == value,
                    onClick = { onSelected(value) },
                    label = { Text(label) }
                )
            }
        }
    }
}

@Composable
private fun ResultPanel(result: InferenceResult?) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(8.dp),
        tonalElevation = 1.dp
    ) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (result == null) {
                Text("等待分析", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                Text("輸出會符合 ASPER HALO inference v2 schema。")
                return@Column
            }

            Text(riskLabel(result.riskLevel), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("信心 ${(result.confidence * 100).toInt()}% · ${result.modelId} · ${result.latencyMs}ms")
            Spacer(Modifier.height(4.dp))
            Field("疑似樣態", patternLabel(result.suspectedPattern))
            Field("可見依據", result.visibleEvidence.joinToString("、"))
            Field("輸出語言", result.outputLocale)
            Field("說明", result.explanation)
            Field("安全行動", result.recommendedAction)
            Field("限制", result.limitations)
        }
    }
}

@Composable
private fun Field(label: String, value: String) {
    Column {
        Text(label, color = MaterialTheme.colorScheme.secondary, fontWeight = FontWeight.Bold)
        Text(value)
    }
}

private fun riskLabel(value: String) = when (value) {
    "CLEAR" -> "低風險"
    "UNCERTAIN" -> "不確定"
    "SUSPECT" -> "疑似風險"
    "HIGH_RISK" -> "高風險"
    else -> value
}

private fun patternLabel(value: String) = when (value) {
    "none" -> "未見明顯樣態"
    "butterfly_like" -> "翼狀可疑樣態"
    "star_like" -> "星狀可疑樣態"
    "polymer_disc_like" -> "聚合物盤狀樣態"
    "unknown" -> "無法判定"
    else -> value
}
