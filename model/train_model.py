# ===============================================
# train_model.py (Transfer Learning / MobileNetV2)
# 경로: FOOTFOOTAI/model/train_model.py
# ===============================================
import os
import sys
import json
import math
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras import Model
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Input
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau, ModelCheckpoint, CSVLogger
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input

# ---------------------------------
# ✅ 경로 설정 (현재 model 폴더에서 프로젝트 루트까지 1단계 위)
#    FOOTFOOTAI/model/train_model.py  → BASE_DIR = FOOTFOOTAI
# ---------------------------------
BASE_DIR = os.path.dirname(os.path.dirname(__file__))   # .../FOOTFOOTAI
DATA_CSV = os.path.join(BASE_DIR, "data", "foot_dataset", "foot_labels.csv")
IMG_FOLDER = os.path.join(BASE_DIR, "data", "foot_dataset", "images")
MODEL_DIR = os.path.join(BASE_DIR, "model")
MODEL_SAVE_PATH = os.path.join(MODEL_DIR, "foot_model_v2.h5")
SCALER_SAVE_PATH = os.path.join(MODEL_DIR, "labels_scaler.json")
TRAIN_LOG_PATH = os.path.join(MODEL_DIR, "training_log.csv")
TRAIN_SUMMARY_JSON = os.path.join(MODEL_DIR, "training_summary.json")

IMG_SIZE = (224, 224)
BATCH_SIZE = 16
EPOCHS = 80
VAL_SPLIT = 0.2
SEED = 42

os.makedirs(MODEL_DIR, exist_ok=True)

# ---------------------------------
# 유틸 함수
# ---------------------------------
def log(msg): print(msg, flush=True)
def fail(msg): print(f"❌ {msg}", flush=True); sys.exit(1)

# ---------------------------------
# CSV 로드
# ---------------------------------
if not os.path.exists(DATA_CSV): fail(f"CSV를 찾을 수 없습니다: {DATA_CSV}")
if os.path.getsize(DATA_CSV) == 0: fail(f"CSV가 비어 있습니다(0 bytes): {DATA_CSV}")

try:
    df = pd.read_csv(DATA_CSV)
except Exception as e:
    fail(f"CSV 읽기 실패: {e}")

rename_map = {}
if "length_mm" in df.columns:  rename_map["length_mm"] = "foot_length"
if "width_mm"  in df.columns:  rename_map["width_mm"]  = "foot_width"
if "img_path"  in df.columns:  rename_map["img_path"]  = "image_name"
if "image_path" in df.columns: rename_map["image_path"] = "image_name"
if rename_map: df = df.rename(columns=rename_map)

required = {"image_name", "foot_length", "foot_width"}
missing = required - set(df.columns)
if missing: fail(f"CSV 컬럼 누락: {missing}")

if not os.path.exists(IMG_FOLDER):
    fail(f"이미지 폴더를 찾을 수 없습니다: {IMG_FOLDER}")

df["image_path"] = df["image_name"].apply(lambda p: os.path.join(IMG_FOLDER, str(p)))
exists_mask = df["image_path"].apply(os.path.exists)
df = df[exists_mask]
if len(df) == 0:
    fail("로드 가능한 이미지가 없습니다. 파일명/경로 확인 필요.")

# ---------------------------------
# 라벨 스케일링 (MinMax)
# ---------------------------------
lengths = df["foot_length"].astype(float).values
widths = df["foot_width"].astype(float).values
len_min, len_max = np.min(lengths), np.max(lengths)
wid_min, wid_max = np.min(widths), np.max(widths)

def scale_labels(l, w):
    l_scaled = (l - len_min) / (len_max - len_min)
    w_scaled = (w - wid_min) / (wid_max - wid_min)
    return np.array([l_scaled, w_scaled], dtype=np.float32)

df["label_scaled"] = df.apply(lambda r: scale_labels(float(r["foot_length"]), float(r["foot_width"])), axis=1)

with open(SCALER_SAVE_PATH, "w", encoding="utf-8") as f:
    json.dump({
        "length_min": float(len_min),
        "length_max": float(len_max),
        "width_min": float(wid_min),
        "width_max": float(wid_max)
    }, f, ensure_ascii=False, indent=2)
log(f"✅ 라벨 스케일러 저장: {SCALER_SAVE_PATH}")

# ---------------------------------
# 학습/검증 분리
# ---------------------------------
df = df.sample(frac=1.0, random_state=SEED)
val_size = int(len(df) * VAL_SPLIT)
df_val, df_train = df.iloc[:val_size], df.iloc[val_size:]
log(f"✅ 데이터 분리: train={len(df_train)}, val={len(df_val)}")

# ---------------------------------
# TensorFlow Dataset 생성
# ---------------------------------
AUTOTUNE = tf.data.AUTOTUNE

def load_img_tf(path, label):
    img = tf.io.read_file(path)
    img = tf.image.decode_image(img, channels=3, expand_animations=False)
    img = tf.image.resize(img, IMG_SIZE)
    img = preprocess_input(img)
    return img, label

augmenter = tf.keras.Sequential([
    tf.keras.layers.RandomFlip("horizontal"),
    tf.keras.layers.RandomRotation(0.05),
    tf.keras.layers.RandomZoom(0.05)
])

def make_ds(paths, labels, train=True):
    ds = tf.data.Dataset.from_tensor_slices((paths, labels))
    ds = ds.map(load_img_tf, num_parallel_calls=AUTOTUNE)
    if train:
        ds = ds.map(lambda x, y: (augmenter(x), y), num_parallel_calls=AUTOTUNE)
        ds = ds.shuffle(buffer_size=min(len(paths), 1000))
    ds = ds.batch(BATCH_SIZE).prefetch(AUTOTUNE)
    return ds

train_ds = make_ds(df_train["image_path"].tolist(), np.stack(df_train["label_scaled"].values), True)
val_ds   = make_ds(df_val["image_path"].tolist(),   np.stack(df_val["label_scaled"].values),   False)

# ---------------------------------
# 모델 정의 (MobileNetV2 Transfer Learning)
# ---------------------------------
def build_model():
    try:
        base = MobileNetV2(weights="imagenet", include_top=False, input_shape=(224,224,3))
    except Exception:
        # 오프라인/다운로드 실패 시
        log("⚠️ 사전학습 가중치 다운로드 실패 → 랜덤 초기화로 진행합니다.")
        base = MobileNetV2(weights=None, include_top=False, input_shape=(224,224,3))
    base.trainable = False

    inputs = Input(shape=(224,224,3))
    x = base(inputs, training=False)
    x = GlobalAveragePooling2D()(x)
    x = Dense(256, activation='relu')(x)
    x = Dense(128, activation='relu')(x)
    outputs = Dense(2, activation='linear')(x)
    model = Model(inputs, outputs)
    model.compile(optimizer=tf.keras.optimizers.Adam(1e-3), loss='mse', metrics=['mae'])
    return model

model = build_model()
model.summary()

# ---------------------------------
# 콜백 설정
# ---------------------------------
callbacks = [
    EarlyStopping(monitor="val_mae", patience=8, restore_best_weights=True),
    ReduceLROnPlateau(monitor="val_mae", factor=0.5, patience=4, min_lr=1e-6),
    ModelCheckpoint(MODEL_SAVE_PATH, monitor="val_mae", save_best_only=True),
    CSVLogger(TRAIN_LOG_PATH)
]

# ---------------------------------
# 1단계 학습 (Feature Extractor)
# ---------------------------------
log("🚀 1단계 학습 시작")
history_1 = model.fit(train_ds, validation_data=val_ds, epochs=EPOCHS, callbacks=callbacks, verbose=1)

# ---------------------------------
# 2단계 미세조정 (상위 20% 레이어 해제)
# ---------------------------------
for layer in model.layers:
    if isinstance(layer, tf.keras.Model):
        n = len(layer.layers)
        for i, sub in enumerate(layer.layers):
            sub.trainable = (i >= int(n * 0.8))
model.compile(optimizer=tf.keras.optimizers.Adam(5e-5), loss='mse', metrics=['mae'])
log("🔧 2단계 미세조정 시작")
history_2 = model.fit(train_ds, validation_data=val_ds, epochs=EPOCHS//3, callbacks=callbacks, verbose=1)

log(f"✅ 모델 저장 완료: {MODEL_SAVE_PATH}")

# ---------------------------------
# 결과 요약 (역스케일링 MAE 계산)
# ---------------------------------
def descale_labels(l_scaled, w_scaled):
    l = l_scaled * (len_max - len_min) + len_min
    w = w_scaled * (wid_max - wid_min) + wid_min
    return float(l), float(w)

val_pred_scaled = model.predict(val_ds, verbose=0)
val_true_scaled = np.stack(df_val["label_scaled"].values)

val_pred_mm = np.array([descale_labels(l, w) for l, w in val_pred_scaled])
val_true_mm = np.array([descale_labels(l, w) for l, w in val_true_scaled])
mae_mm = np.mean(np.abs(val_pred_mm - val_true_mm), axis=0)

summary = {
    "val_len_mae_mm": float(mae_mm[0]),
    "val_wid_mae_mm": float(mae_mm[1]),
    "val_mean_mae_mm": float(np.mean(mae_mm))
}
with open(TRAIN_SUMMARY_JSON, "w", encoding="utf-8") as f:
    json.dump(summary, f, ensure_ascii=False, indent=2)

log("📊 Validation MAE(mm)")
log(f"- Length: {summary['val_len_mae_mm']:.2f} mm")
log(f"- Width : {summary['val_wid_mae_mm']:.2f} mm")
log(f"- Mean  : {summary['val_mean_mae_mm']:.2f} mm")
