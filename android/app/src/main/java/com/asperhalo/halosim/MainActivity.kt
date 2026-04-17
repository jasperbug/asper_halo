package com.asperhalo.halosim

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.asperhalo.halosim.engine.MockGemmaEngine
import com.asperhalo.halosim.ui.AsperHaloTheme
import com.asperhalo.halosim.ui.MainScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            AsperHaloTheme {
                MainScreen(engine = MockGemmaEngine())
            }
        }
    }
}
