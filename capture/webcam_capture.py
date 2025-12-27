# ===============================================
# webcam_capture.py (for FOOTFOOTAI project)
# 위치: FOOTFOOTAI/capture/webcam_capture.py
# 요구: opencv-python, numpy, pandas, tensorflow
# 키: [C] 보정 없음(모델 추론 전용) / [SPACE] 캡처 저장 / [Q] 종료
# ===============================================

import os
import cv2
import json
import numpy as np
import pandas as pd
from datetime import datetime
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

# -------------------------------
# 경로 (capture/에서 한 단계 위가 프로젝트 루트)
# -------------------------------
BASE_DIR   = os.path.dirname(os.path.dirname(__file__))  # .../FOOTFOOTAI
MODEL_PATH = os.path.join(BASE_DIR, "model", "foot_model_v2.h5")     # ✅ v2 모델
SCALER_PATH= os.path.join(BASE_DIR, "model", "labels_scaler.json")   # ✅ 라벨 스케일러
CAP_DIR    = os.path.join(BASE_DIR, "capture")
IMG_FOLDER = os.path.join(CAP_DIR, "captured_images")
CSV_PATH   = os.path.join(CAP_DIR, "captured_foot_data.csv")
IMG_SIZE   = (224, 224)

os.makedirs(IMG_FOLDER, exist_ok=True)

# -------------------------------
# CSV 준비
# -------------------------------
COLUMNS = ["timestamp", "image_name", "pred_length_mm", "pred_width_mm"]
if (not os.path.exists(CSV_PATH)) or os.path.getsize(CSV_PATH) == 0:
    pd.DataFrame(columns=COLUMNS).to_csv(CSV_PATH, index=False)

df = pd.read_csv(CSV_PATH)
img_counter = len(df)

# -------------------------------
# 모델 & 스케일러 로드
# -------------------------------
if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(f"모델이 없습니다: {MODEL_PATH}")

model = load_model(MODEL_PATH, compile=False)

if not os.path.exists(SCALER_PATH):
    raise FileNotFoundError(f"라벨 스케일러가 없습니다: {SCALER_PATH}")
with open(SCALER_PATH, "r", encoding="utf-8") as f:
    scaler = json.load(f)

LEN_MIN = float(scaler["length_min"]); LEN_MAX = float(scaler["length_max"])
WID_MIN = float(scaler["width_min"]);  WID_MAX = float(scaler["width_max"])

def descale(length_scaled: float, width_scaled: float):
    """모델 출력(0~1)을 mm로 역스케일링"""
    length_mm = length_scaled * (LEN_MAX - LEN_MIN) + LEN_MIN
    width_mm  = width_scaled  * (WID_MAX - WID_MIN) + WID_MIN
    return float(length_mm), float(width_mm)

# -------------------------------
# 웹캠 열기
# -------------------------------
def open_webcam():
    cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)  # Windows 안정화
    if not cap.isOpened():
        cap.release()
        cap = cv2.VideoCapture(0)
    return cap

cap = open_webcam()
if not cap.isOpened():
    print("❌ 웹캠을 열 수 없습니다. 다른 프로그램이 점유 중일 수 있어요.")
    raise SystemExit(1)

print("✅ 웹캠 ON")
print("👉 [SPACE] 캡처/저장 | [Q] 종료")

# -------------------------------
# 루프
# -------------------------------
while True:
    ret, frame = cap.read()
    if not ret:
        print("⚠️ 프레임 읽기 실패")
        break

    # 전처리: MobileNetV2와 동일하게
    img_resized = cv2.resize(frame, IMG_SIZE)
    x = np.expand_dims(img_resized.astype(np.float32), axis=0)
    x = preprocess_input(x)  # ✅ 중요: 학습과 동일 전처리

    # 추론 (모델 출력은 [length_scaled, width_scaled])
    pred_scaled = model.predict(x, verbose=0)[0]
    length_mm, width_mm = descale(pred_scaled[0], pred_scaled[1])

    # 오버레이
    cv2.putText(frame, f"Length: {length_mm:.1f} mm", (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0,255,0), 2)
    cv2.putText(frame, f"Width : {width_mm:.1f} mm", (10, 70),
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0,255,0), 2)
    cv2.putText(frame, "SPACE: save  |  Q: quit", (10, 110),
                cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255,255,255), 2)

    cv2.imshow("Foot Capture & Prediction", frame)
    key = cv2.waitKey(1) & 0xFF

    if key in (ord('q'), ord('Q')):
        break
    if key == 32:  # SPACE
        img_counter += 1
        fname = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{img_counter}.jpg"
        save_path = os.path.join(IMG_FOLDER, fname)
        cv2.imwrite(save_path, frame)

        new_row = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "image_name": fname,
            "pred_length_mm": round(length_mm, 1),
            "pred_width_mm": round(width_mm, 1),
        }
        # CSV append
        pd.concat([pd.read_csv(CSV_PATH), pd.DataFrame([new_row])], ignore_index=True)\
          .to_csv(CSV_PATH, index=False)

        print(f"📸 저장: {save_path} | length={length_mm:.1f}mm, width={width_mm:.1f}mm")

cap.release()
cv2.destroyAllWindows()
print("👋 종료")
