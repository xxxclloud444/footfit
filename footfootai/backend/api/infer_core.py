# ===============================================
# infer_core.py  (공통 추론 로직)
# ===============================================
import os
import io
import json
from typing import Tuple

import numpy as np
from PIL import Image
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

IMG_SIZE = (224, 224)

class InferenceArtifacts:
    def __init__(self, model_path: str, scaler_path: str):
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"모델이 없습니다: {model_path}")
        if not os.path.exists(scaler_path):
            raise FileNotFoundError(f"라벨 스케일러가 없습니다: {scaler_path}")
        self.model = load_model(model_path, compile=False)

        with open(scaler_path, "r", encoding="utf-8") as f:
            sc = json.load(f)
        self.len_min = float(sc["length_min"])
        self.len_max = float(sc["length_max"])
        self.wid_min = float(sc["width_min"])
        self.wid_max = float(sc["width_max"])

    def _descale(self, length_scaled: float, width_scaled: float) -> Tuple[float, float]:
        length_mm = length_scaled * (self.len_max - self.len_min) + self.len_min
        width_mm  = width_scaled  * (self.wid_max - self.wid_min) + self.wid_min
        return float(length_mm), float(width_mm)

    def _preprocess_pil(self, pil_img: Image.Image) -> np.ndarray:
        img = pil_img.convert("RGB").resize(IMG_SIZE)
        x = np.asarray(img, dtype=np.float32)
        x = np.expand_dims(x, axis=0)
        x = preprocess_input(x)  # 학습과 동일 전처리
        return x

    def predict_from_bytes(self, file_bytes: bytes) -> Tuple[float, float]:
        pil = Image.open(io.BytesIO(file_bytes))
        x = self._preprocess_pil(pil)
        pred_scaled = self.model.predict(x, verbose=0)[0]  # [len_s, wid_s]
        return self._descale(pred_scaled[0], pred_scaled[1])

    def predict_from_path(self, file_path: str) -> Tuple[float, float]:
        with Image.open(file_path) as pil:
            x = self._preprocess_pil(pil)
        pred_scaled = self.model.predict(x, verbose=0)[0]
        return self._descale(pred_scaled[0], pred_scaled[1])
