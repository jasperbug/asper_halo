package com.asperhalo.halosim.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val HaloColors = lightColorScheme(
    primary = Color(0xFF157A6E),
    secondary = Color(0xFF53616C),
    background = Color(0xFFF7F8F5),
    surface = Color(0xFFFFFFFF),
    error = Color(0xFFB2292E),
    onPrimary = Color.White,
    onSecondary = Color.White,
    onBackground = Color(0xFF202421),
    onSurface = Color(0xFF202421)
)

@Composable
fun AsperHaloTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HaloColors,
        content = content
    )
}
