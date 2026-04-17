package com.asperhalo.halosim.safety

object SafetyCards {
    const val CLEAR =
        "此結果只代表訓練展示中的低風險判讀。仍請保持觀察，不要把模型輸出當成專業排雷結論。"
    const val UNCERTAIN =
        "影像不足以做可靠判讀。停止前進、不要觸碰可疑物，從安全距離重新拍攝或交由受訓人員評估。"
    const val SUSPECT =
        "偵測到可疑特徵。停止、不要觸碰、保持距離，標記位置並通知受訓人員。"
    const val HIGH_RISK =
        "偵測到高風險視覺樣態。立即停止、不要靠近或觸碰，從安全距離標記位置並通知受訓人員。"
}
