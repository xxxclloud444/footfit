"use client";
import { useEffect, useRef, useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  onPredicted?: (result: any) => void; // 예측 결과 콜백
};

export default function CameraCapture({ open, onClose, onPredicted }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [busy, setBusy] = useState(false);
  const AI_BASE = process.env.NEXT_PUBLIC_AI_BASE || "http://127.0.0.1:5000";

  useEffect(() => {
    const start = async () => {
      if (!open) return;
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          await videoRef.current.play();
        }
      } catch (e) {
        alert("카메라 접근 권한을 허용해 주세요. (모바일은 HTTPS/localhost 필요)");
        onClose();
      }
    };
    start();
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop());
      setStream(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const captureAndSend = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setBusy(true);

    const vw = videoRef.current.videoWidth;
    const vh = videoRef.current.videoHeight;
    const cw = 720; // 업로드 크기 표준화
    const ch = Math.round((vh / vw) * cw);

    canvasRef.current.width = cw;
    canvasRef.current.height = ch;
    const ctx = canvasRef.current.getContext("2d")!;
    ctx.drawImage(videoRef.current, 0, 0, cw, ch);

    const blob: Blob = await new Promise(resolve => canvasRef.current!.toBlob(b => resolve(b!), "image/jpeg", 0.9)!);

    const form = new FormData();
    form.append("image", blob, "capture.jpg");

    try {
      const res = await fetch(`${AI_BASE}/predict`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "예측 실패");
      onPredicted?.(data);
      alert(`예측 완료: ${JSON.stringify(data)}`);
      onClose();
    } catch (e: any) {
      alert(e.message || "업로드/예측 중 오류");
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-lg">
        <div className="relative bg-black">
          <video ref={videoRef} className="w-full h-auto" playsInline muted />
          {/* 간단한 가이드 박스 */}
          <div className="absolute inset-0 border-4 border-white/40 pointer-events-none m-6 rounded-xl" />
        </div>

        <div className="p-4 flex gap-3">
          <button
            onClick={onClose}
            disabled={busy}
            className="flex-1 border rounded-lg py-2"
          >
            닫기
          </button>
          <button
            onClick={captureAndSend}
            disabled={busy}
            className="flex-1 bg-blue-600 text-white rounded-lg py-2"
          >
            {busy ? "예측 중..." : "촬영 후 예측"}
          </button>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}
