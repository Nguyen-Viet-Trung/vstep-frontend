import { useCallback } from "react";

export default function useSkipPreparation({
  phase,
  timerRef,
  startRecording,
  setPhase,
  setCurrentTime,
}) {
  const skipPreparation = useCallback(() => {
    if (phase !== "preparing") return;

    // Dừng countdown 60s
    if (timerRef.current) clearInterval(timerRef.current);

    // Cập nhật UI ngay tức thì
    setCurrentTime(0);
    setPhase("recording");

    // Gọi startRecording sau 150ms để đảm bảo state đã cập nhật
    setTimeout(() => {
      startRecording();
    }, 150);
  }, [phase, timerRef, startRecording, setPhase, setCurrentTime]);

  return { skipPreparation };
}
