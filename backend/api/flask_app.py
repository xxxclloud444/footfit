# ===============================================
# flask_app.py  (Flask API, infer_core 재사용)
# 위치: FOOTFOOTAI/backend/api/flask_app.py
# ===============================================
import os
import time
from datetime import datetime

import pandas as pd
from PIL import Image
from flask import Flask, request, jsonify
from flask_cors import CORS

from infer_core import InferenceArtifacts

# -----------------------------------------------
# 경로 설정
#   __file__ = FOOTFOOTAI/backend/api/flask_app.py
#   PROJECT_ROOT = FOOTFOOTAI
# -----------------------------------------------
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))  # .../FOOTFOOTAI
MODEL_DIR    = os.path.join(PROJECT_ROOT, "model")
CAPTURE_DIR  = os.path.join(PROJECT_ROOT, "capture")

MODEL_PATH   = os.path.join(MODEL_DIR, "foot_model_v2.h5")
SCALER_PATH  = os.path.join(MODEL_DIR, "labels_scaler.json")
CSV_PATH     = os.path.join(CAPTURE_DIR, "captured_foot_data.csv")
IMG_DIR      = os.path.join(CAPTURE_DIR, "captured_images")

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(CAPTURE_DIR, exist_ok=True)
os.makedirs(IMG_DIR, exist_ok=True)

# 존재 확인(명확한 에러 메시지)
if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(f"모델이 없습니다: {MODEL_PATH}")
if not os.path.exists(SCALER_PATH):
    raise FileNotFoundError(f"라벨 스케일러가 없습니다: {SCALER_PATH}")

# 공통 추론 아티팩트 로드
art = InferenceArtifacts(MODEL_PATH, SCALER_PATH)

app = Flask(__name__)
CORS(app)

@app.get("/")
def index():
    return jsonify({
        "ok": True,
        "message": "FOOTFOOTAI inference server",
        "routes": {
            "GET /health": "서버/모델 상태",
            "POST /predict": "이미지 업로드 후 예측"
        }
    })

@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "model": os.path.basename(MODEL_PATH),
        "scaler": os.path.basename(SCALER_PATH),
        "paths": {
            "project_root": PROJECT_ROOT,
            "model_dir": MODEL_DIR,
            "capture_dir": CAPTURE_DIR
        }
    })

@app.post("/predict")
def predict():
    if "image" not in request.files:
        return jsonify({"error": "image 파일이 필요합니다 (form field name = 'image')"}), 400

    file = request.files["image"]
    if file.filename.strip() == "":
        return jsonify({"error": "파일명이 비어 있습니다."}), 400

    save_flag = str(request.form.get("save", "true")).lower() != "false"

    try:
        t0 = time.time()
        file_bytes = file.read()
        length_mm, width_mm = art.predict_from_bytes(file_bytes)
        elapsed = int((time.time() - t0) * 1000)

        image_name = None
        if save_flag:
            file.stream.seek(0)
            ts = datetime.now().strftime("%Y%m%d_%H%M%S")
            image_name = f"{ts}.jpg"
            Image.open(file.stream).convert("RGB").save(
                os.path.join(IMG_DIR, image_name), quality=92
            )
            row = {
                "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                "image_name": image_name,
                "pred_length_mm": round(float(length_mm), 1),
                "pred_width_mm":  round(float(width_mm),  1),
            }
            if (not os.path.exists(CSV_PATH)) or os.path.getsize(CSV_PATH) == 0:
                pd.DataFrame([row]).to_csv(CSV_PATH, index=False)
            else:
                pd.concat([pd.read_csv(CSV_PATH), pd.DataFrame([row])], ignore_index=True)\
                  .to_csv(CSV_PATH, index=False)

        return jsonify({
            "length_mm": round(float(length_mm), 2),
            "width_mm":  round(float(width_mm),  2),
            "time_ms":   elapsed,
            **({"image_name": image_name} if image_name else {})
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    # 개발 기본 포트 5000
    app.run(host="0.0.0.0", port=5000, debug=True)
