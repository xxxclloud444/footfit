"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { useCart } from "@/contexts/CartContext";
import { getProductById } from "@/lib/products";
import { ShoppingCart, Heart, Camera } from "lucide-react";
import CameraCapture from "@/components/ui/CameraCapture"; // 모달 컴포넌트

// JS 버전: 타입 표기 제거
function recommendSizeFromLength(lengthMm, sizes) {
  const nums = sizes
    .map((s) => parseInt(String(s), 10))
    .filter((n) => !Number.isNaN(n))
    .sort((a, b) => a - b);

  const target = Math.round(lengthMm + 7); // 여유 7mm
  let pick = nums.find((n) => n >= target);
  if (!pick) pick = nums[nums.length - 1];
  return String(pick);
}

export default function ProductDetailPage() {
  const { id } = useParams(); // Next의 동적 파라미터
  const router = useRouter();
  const { addToCart } = useCart();

  const [selectedSize, setSelectedSize] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const [showCam, setShowCam] = useState(false);

  const product = getProductById(id);

  if (!product) {
    return <div className="py-20 text-center">상품을 찾을 수 없습니다.</div>;
  }

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert("사이즈를 선택해주세요.");
      return;
    }
    addToCart(product, selectedSize);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  };

  // 파일 업로드로 예측
  const handlePredictFootSize = async () => {
    try {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.click();

      input.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setAiLoading(true);
        setAiResult(null);

        const formData = new FormData();
        formData.append("image", file);
        formData.append("save", "true");

        const res = await fetch("/api/predict", { method: "POST", body: formData });
        const data = await res.json();

        if (typeof data.length_mm === "number") {
          const rec = recommendSizeFromLength(data.length_mm, product.sizes);
          setSelectedSize(rec);
          setAiResult({
            length: data.length_mm?.toFixed(1),
            width: data.width_mm?.toFixed(1),
            recommend: rec,
          });
        } else {
          setAiResult({ error: "예측 실패. 다시 시도해주세요." });
        }
        setAiLoading(false);
      };
    } catch (err) {
      console.error(err);
      setAiResult({ error: "요청 중 오류가 발생했습니다." });
      setAiLoading(false);
    }
  };

  return (
    <div className="py-8 px-4 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* 이미지 */}
        <div className="space-y-4">
          <div className="aspect-square relative rounded-lg overflow-hidden bg-gray-50 border">
            <Image
              src={product.image || "/placeholder.svg"}
              alt={product.name}
              fill
              className="object-cover"
            />
          </div>
        </div>

        {/* 우측 정보 */}
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold mb-2">{product.name}</h1>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold">
                {product.price.toLocaleString()}원
              </span>
            </div>
          </div>

          {/* 사이즈 */}
          <div className="border-t pt-6">
            <h3 className="font-semibold mb-3">사이즈</h3>
            <div className="grid grid-cols-5 gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`py-3 border rounded text-sm font-medium transition-all ${
                    selectedSize === size
                      ? "border-black bg-black text-white"
                      : "border-gray-300 hover:border-gray-400 bg-white"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
            {selectedSize && (
              <p className="mt-2 text-sm text-gray-600">
                선택된 사이즈: <b>{selectedSize}</b>
              </p>
            )}
          </div>

          {/* AI 예측 */}
          <div className="pt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handlePredictFootSize}
                disabled={aiLoading}
                className="w-full bg-black text-white py-3 rounded font-medium hover:bg-gray-800 transition-colors"
              >
                {aiLoading ? "AI 분석 중..." : "🤖 사진 업로드로 예측"}
              </button>

              <button
                onClick={() => setShowCam(true)}
                disabled={aiLoading}
                className="w-full border border-gray-300 py-3 rounded font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <Camera className="h-5 w-5" />
                카메라로 촬영
              </button>
            </div>

            {aiResult && (
              <div className="mt-2 text-sm text-gray-700 bg-gray-50 p-3 rounded">
                {aiResult.error ? (
                  <p className="text-red-500">{aiResult.error}</p>
                ) : (
                  <>
                    <p>📏 발 길이: {aiResult.length} mm</p>
                    <p>📐 발볼 너비: {aiResult.width} mm</p>
                    <p>👟 추천 사이즈: <b>{aiResult.recommend}</b> (자동 선택됨)</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* 장바구니/관심상품 */}
          <div className="border-t pt-6 space-y-3">
            <button
              onClick={handleAddToCart}
              className="w-full bg-black text-white py-4 rounded font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingCart className="h-5 w-5" />
              장바구니 담기
            </button>

            <button className="w-full border border-gray-300 py-4 rounded font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2">
              <Heart className="h-5 w-5" />
              관심상품
            </button>

            {showSuccess && (
              <div className="text-center text-green-600 font-medium py-2 bg-green-50 rounded">
                장바구니에 추가되었습니다!
              </div>
            )}
          </div>

          {/* 배송정보 */}
          <div className="border-t pt-6">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b"><span className="text-gray-600">배송</span><span className="font-medium">무료배송</span></div>
              <div className="flex justify-between py-2 border-b"><span className="text-gray-600">배송기간</span><span className="font-medium">3-5일 소요</span></div>
              <div className="flex justify-between py-2"><span className="text-gray-600">재고</span><span className="font-medium">{product.inStock ? "있음" : "품절"}</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* 카메라 모달 */}
      <CameraCapture
        open={showCam}
        onClose={() => setShowCam(false)}
        onPredicted={(data) => {
          if (typeof data?.length_mm === "number") {
            const rec = recommendSizeFromLength(data.length_mm, product.sizes);
            setSelectedSize(rec);
            setAiResult({
              length: data.length_mm?.toFixed(1),
              width: data.width_mm?.toFixed(1),
              recommend: rec,
            });
          } else {
            setAiResult({ error: "예측 실패. 다시 시도해주세요." });
          }
        }}
      />
    </div>
  );
}
