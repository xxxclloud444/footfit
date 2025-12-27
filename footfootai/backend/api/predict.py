# ===============================================
# predict.py  (CLI), infer_core 재사용
# ===============================================
import os
import sys
import glob
import json
import shutil
import argparse
from datetime import datetime

import pandas as pd

from infer_core import InferenceArtifacts

BASE_DIR    = os.path.dirname(os.path.dirname(__file__))          # .../FOOTFOOTAI
MODEL_DIR   = os.path.join(BASE_DIR, "model")
CAPTURE_DIR = os.path.join(BASE_DIR, "capture")
MODEL_PATH  = os.path.join(MODEL_DIR, "foot_model_v2.h5")
SCALER_PATH = os.path.join(MODEL_DIR, "labels_scaler.json")
CSV_PATH    = os.path.join(CAPTURE_DIR, "captured_foot_data.csv")
IMG_SAVE_DIR= os.path.join(CAPTURE_DIR, "captured_images")

os.makedirs(CAPTURE_DIR, exist_ok=True)
os.makedirs(IMG_SAVE_DIR, exist_ok=True)

art = InferenceArtifacts(MODEL_PATH, SCALER_PATH)

def valid_image_paths(folder: str):
    exts = ("*.jpg","*.jpeg","*.png","*.bmp","*.gif","*.webp")
    paths = []
    for pat in exts: paths.extend(glob.glob(os.path.join(folder, pat)))
    return sorted(paths)

def copy_to_capture(src_path: str) -> str:
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    base = os.path.basename(src_path)
    name, ext = os.path.splitext(base)
    dst_name = f"{ts}_{name}{ext or '.jpg'}"
    dst_path = os.path.join(IMG_SAVE_DIR, dst_name)
    shutil.copy2(src_path, dst_path)
    return dst_name, dst_path

def save_csv_row(image_name: str, length_mm: float, width_mm: float):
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

def main():
    parser = argparse.ArgumentParser(description="FOOTFOOTAI: 이미지 예측 CLI")
    g = parser.add_mutually_exclusive_group(required=True)
    g.add_argument("--image",  type=str, help="단일 이미지 경로")
    g.add_argument("--folder", type=str, help="이미지 폴더 경로 (일괄)")
    parser.add_argument("--csv",  action="store_true", help="CSV에 결과 기록")
    parser.add_argument("--save", action="store_true", help="이미지를 capture/captured_images/에 복사 저장")
    args = parser.parse_args()

    outputs = []

    try:
        if args.image:
            if not os.path.exists(args.image):
                print(json.dumps({"error":"file_not_found","path":args.image}, ensure_ascii=False))
                sys.exit(1)
            length_mm, width_mm = art.predict_from_path(args.image)
            if args.save:
                img_name, _ = copy_to_capture(args.image)
            else:
                img_name = os.path.basename(args.image)
            if args.csv:
                save_csv_row(img_name, length_mm, width_mm)
            outputs.append({"image": args.image, "length_mm": round(length_mm,2), "width_mm": round(width_mm,2)})

        else:  # folder
            if not os.path.isdir(args.folder):
                print(json.dumps({"error":"not_a_folder","path":args.folder}, ensure_ascii=False))
                sys.exit(1)
            paths = valid_image_paths(args.folder)
            if not paths:
                print(json.dumps({"error":"empty_folder","path":args.folder}, ensure_ascii=False))
                sys.exit(1)

            for p in paths:
                try:
                    length_mm, width_mm = art.predict_from_path(p)
                    if args.save:
                        img_name, _ = copy_to_capture(p)
                    else:
                        img_name = os.path.basename(p)
                    if args.csv:
                        save_csv_row(img_name, length_mm, width_mm)
                    outputs.append({"image": p, "length_mm": round(length_mm,2), "width_mm": round(width_mm,2)})
                except Exception as e:
                    outputs.append({"image": p, "error": str(e)})

        print(json.dumps(outputs[0] if len(outputs)==1 else outputs, ensure_ascii=False, indent=2))

    except KeyboardInterrupt:
        print("\n⛔ 중단됨"); sys.exit(130)
    except Exception as e:
        print(json.dumps({"error": str(e)}, ensure_ascii=False)); sys.exit(1)

if __name__ == "__main__":
    main()
