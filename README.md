I. Wavelength Visualization
Microphone Stream
↓
MediaStreamAudioSourceNode
↓
AnalyserNode (FFT)
↓
Frequency Data (Uint8Array)
↓
Energy Calculation (RMS)
↓
React State (waveform)
↓
Wave Bars UI
II. Stress Detection
Microphone Stream
↓
AnalyserNode (FFT & Time Domain)
↓
Dual Analysis: Volume (RMS) & Pitch (Autocorrelation)
↓
Rolling Peak Buffer (Lưu đỉnh tín hiệu liên tục)
↓
Speech Recognition Event (.onresult / isFinal)
↓
Synchronization (Gán Peak hiện tại cho từ vừa nhận diện)
↓
Normalization (So sánh từ vs. Trung bình phiên)
↓
Scoring Algorithm (60% Pitch + 40% Volume)
↓
Threshold Check (> 1.15)
↓
React State (stressedWords)
↓
UI Text Highlight
III. Recording speech
Microphone Stream
      ↓
MediaRecorder API
      ↓
.ondataavailable Event
      ↓
Audio Chunks Array (useRef push)
      ↓
.onstop Event (User action/Timer end)
      ↓
Blob Construction (Combine Chunks + MIME type)
      ↓
URL.createObjectURL
      ↓
React State (setAudioURL)
      ↓
<audio src={audioURL} /> UI