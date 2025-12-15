import { useRef, useState } from "react";

export default function useWaveformRecorder() {
  // Ref để lưu trữ đối tượng phân tích âm thanh (AnalyserNode)
  const analyserRef = useRef(null);

  // Ref để lưu trữ ID của requestAnimationFrame (dùng để cập nhật liên tục)
  const rafRef = useRef(null);

  // Ref để lưu trữ lịch sử năng lượng của waveform
  const energyHistoryRef = useRef([]);

  // State để lưu trữ dữ liệu waveform (mảng các giá trị năng lượng)
  const [waveform, setWaveform] = useState([]);

  /**
   * Hàm bắt đầu ghi âm và phân tích dữ liệu âm thanh.
   * @param {MediaStream} stream - Dữ liệu âm thanh từ microphone hoặc nguồn khác.
   */
  const start = (stream) => {
    // Tạo AudioContext để xử lý âm thanh
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();

    // Tạo nguồn âm thanh từ MediaStream
    const source = ctx.createMediaStreamSource(stream);

    // Tạo AnalyserNode để phân tích dữ liệu âm thanh
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256; // Kích thước FFT (Fast Fourier Transform)
    analyser.smoothingTimeConstant = 0.85; // Độ mượt của dữ liệu

    // Kết nối nguồn âm thanh với AnalyserNode
    source.connect(analyser);
    analyserRef.current = analyser;

    // Tạo mảng để lưu trữ dữ liệu tần số
    const data = new Uint8Array(analyser.frequencyBinCount);

    /**
     * Hàm tick để cập nhật dữ liệu waveform liên tục.
     */
    const tick = () => {
      // Lấy dữ liệu tần số từ AnalyserNode
      analyser.getByteFrequencyData(data);

      // Tính toán năng lượng từ dữ liệu tần số
      const energy =
        Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length) / 255;

      // Thêm năng lượng vào lịch sử
      energyHistoryRef.current.push(energy);

      // Giới hạn lịch sử năng lượng chỉ chứa 60 giá trị gần nhất
      if (energyHistoryRef.current.length > 60) {
        energyHistoryRef.current.shift();
      }

      // Cập nhật state waveform với lịch sử năng lượng
      setWaveform([...energyHistoryRef.current]);

      // Tiếp tục gọi tick bằng requestAnimationFrame
      rafRef.current = requestAnimationFrame(tick);
    };

    // Bắt đầu vòng lặp tick
    tick();
  };

  /**
   * Hàm dừng ghi âm và phân tích dữ liệu âm thanh.
   */
  const stop = () => {
    // Hủy requestAnimationFrame để dừng cập nhật
    cancelAnimationFrame(rafRef.current);

    // Xóa lịch sử năng lượng và dữ liệu waveform
    energyHistoryRef.current = [];
    setWaveform([]);
  };

  // Trả về dữ liệu waveform và các hàm điều khiển
  return { waveform, start, stop };
}