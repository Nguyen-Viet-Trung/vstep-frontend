import { useState, useRef, useEffect } from "react";

// Helper: Autocorrelation to detect Pitch (Hz)
const autoCorrelate = (buffer, sampleRate) => {
  const SIZE = buffer.length;
  let sumOfSquares = 0;
  for (let i = 0; i < SIZE; i++) {
    const val = buffer[i];
    sumOfSquares += val * val;
  }
  const rootMeanSquare = Math.sqrt(sumOfSquares / SIZE);

  // Noise gate: if signal is too quiet, return -1 to ignore noise
  if (rootMeanSquare < 0.02) return -1;

  let r1 = 0, r2 = SIZE - 1, thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buffer[i]) < thres) { r1 = i; break; }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buffer[SIZE - i]) < thres) { r2 = SIZE - i; break; }
  }

  const buf2 = buffer.slice(r1, r2);
  const c = new Array(buf2.length).fill(0);
  
  for (let i = 0; i < buf2.length; i++) {
    for (let j = 0; j < buf2.length - i; j++) {
      c[i] = c[i] + buf2[j] * buf2[j + i];
    }
  }

  let d = 0; while (c[d] > c[d + 1]) d++;
  let maxval = -1, maxpos = -1;
  for (let i = d; i < buf2.length; i++) {
    if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
  }
  
  let T0 = maxpos;
  
  // Filter out unrealistic human pitch (approx 50Hz to 500Hz covers most speech)
  const pitch = sampleRate / T0;
  if (pitch < 50 || pitch > 600) return -1;
  
  return pitch;
};

export default function useAudioRecorder({ language }) {
  const [phase, setPhase] = useState("idle");
  const [preparationTime] = useState(60);
  const [recordingTime] = useState(120);
  const [currentTime, setCurrentTime] = useState(0);
  const [showMicError, setShowMicError] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [transcription, setTranscription] = useState("");
  const [stressedWords, setStressedWords] = useState([]);
  const [audioData, setAudioData] = useState([]);

  // Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const timerRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const recognitionRef = useRef(null);
  const animationFrameRef = useRef(null);
  
  // Stores raw metrics separated by type: { "word_clean": { pitchAcc: 0, volAcc: 0, count: 0 } }
  const wordMetricsRef = useRef({}); 
  
  // Rolling Peak buffer
  const recentPeaksRef = useRef({ pitch: 0, volume: 0 });

  // ---------------------------
  // MICROPHONE ACCESS
  // ---------------------------
  const requestMicrophoneAccess = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false, // Important: False helps detect natural volume dynamics
        },
      });
      streamRef.current = stream;
      return true;
    } catch (err) {
      console.error("Microphone access error:", err);
      setShowMicError(true);
      return false;
    }
  };

  // ---------------------------
  // AUDIO ANALYSIS LOOP
  // ---------------------------
  const setupAudioAnalysis = (stream) => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioContextRef.current = new AudioContext();

      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048; 
      analyserRef.current.smoothingTimeConstant = 0.2;
      source.connect(analyserRef.current);

      analyzeLoop();
    } catch (err) {
      console.error("Audio visualization setup error:", err);
    }
  };

  const analyzeLoop = () => {
    if (!analyserRef.current) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const timeData = new Float32Array(analyserRef.current.fftSize);
    const freqData = new Uint8Array(bufferLength);

    const update = () => {
      if (phase !== "recording") return;

      analyserRef.current.getByteFrequencyData(freqData);
      analyserRef.current.getFloatTimeDomainData(timeData);

      // 1. Calculate Volume
      const volume = freqData.reduce((s, v) => s + v, 0) / freqData.length;

      // 2. Calculate Pitch
      const pitch = autoCorrelate(timeData, audioContextRef.current.sampleRate);

      // 3. Update Peaks (Max hold logic)
      // We DO NOT decay strictly here to avoid losing the peak before the API responds.
      // We rely on 'onresult' to reset these peaks.
      if (volume > recentPeaksRef.current.volume) {
        recentPeaksRef.current.volume = volume;
      }
      
      if (pitch > 0) {
        if (pitch > recentPeaksRef.current.pitch) {
          recentPeaksRef.current.pitch = pitch;
        }
      }

      // 4. Update Visuals
      setAudioData([...freqData.slice(0, 60)]); 
      animationFrameRef.current = requestAnimationFrame(update);
    };

    update();
  };

  // ---------------------------
  // SPEECH RECOGNITION
  // ---------------------------
  const setupSpeechRecognition = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) return;

    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = language === "vi" ? "vi-VN" : "en-US";

    let fullTranscript = "";

    recognitionRef.current.onresult = (event) => {
      let interim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;

        if (result.isFinal) {
          fullTranscript += text + " ";
          
          // --- CAPTURE METRICS ---
          // Capture the peaks that occurred during this spoken segment
          const currentVol = recentPeaksRef.current.volume;
          const currentPitch = recentPeaksRef.current.pitch;

          text.split(" ").forEach((w) => {
            const clean = w.toLowerCase().replace(/[.,!?]/g, "").trim();
            if (clean.length > 0) {
              if (!wordMetricsRef.current[clean]) {
                wordMetricsRef.current[clean] = { pitchAcc: 0, volAcc: 0, count: 0 };
              }
              
              // Store raw values separately
              // If pitch detection failed (-1 or 0), don't drag the average down too much
              // (Only add pitch if valid, or handle weighting later)
              wordMetricsRef.current[clean].pitchAcc += currentPitch > 0 ? currentPitch : 0;
              wordMetricsRef.current[clean].volAcc += currentVol;
              wordMetricsRef.current[clean].count += 1;
            }
          });

          // Reset peaks for the next sentence
          recentPeaksRef.current = { pitch: 0, volume: 0 };

        } else {
          interim += text;
        }
      }

      setTranscription(fullTranscript + interim);
    };

    recognitionRef.current.onend = () => {
      calculateStress();
    };
  };

  // ---------------------------
  // NEW STRESS CALCULATION LOGIC
  // ---------------------------
  const calculateStress = () => {
    const words = Object.keys(wordMetricsRef.current);
    if (words.length === 0) return;

    // 1. Calculate Averages separately for Pitch and Volume across the whole session
    let totalPitch = 0;
    let totalVol = 0;
    let pitchCount = 0;
    let volCount = 0;

    const processedWords = {};

    words.forEach(w => {
      const data = wordMetricsRef.current[w];
      // Average for this specific word based on how many times it was said
      const wAvgPitch = data.count > 0 ? data.pitchAcc / data.count : 0;
      const wAvgVol = data.count > 0 ? data.volAcc / data.count : 0;

      processedWords[w] = { p: wAvgPitch, v: wAvgVol };

      if (wAvgPitch > 0) {
        totalPitch += wAvgPitch;
        pitchCount++;
      }
      if (wAvgVol > 0) {
        totalVol += wAvgVol;
        volCount++;
      }
    });

    // Avoid division by zero
    const globalAvgPitch = pitchCount > 0 ? totalPitch / pitchCount : 1;
    const globalAvgVol = volCount > 0 ? totalVol / volCount : 1;

    // 2. Determine Stress based on RELATIVE comparison
    // We calculate a "Stress Score" relative to the average.
    // Score = 1.0 means it's exactly average. Score > 1.2 means significant deviation.
    const stressed = [];

    Object.keys(processedWords).forEach(w => {
      const { p, v } = processedWords[w];

      // Normalize: How much louder/higher is this word compared to global average?
      const pitchRatio = p > 0 ? p / globalAvgPitch : 0;
      const volRatio = v / globalAvgVol;

      // WEIGHTING: 
      // If pitch data exists, trust it more (60%). Volume gets 40%.
      // If pitch is missing (0), rely 100% on volume.
      let combinedScore = 0;
      
      if (pitchRatio > 0) {
        combinedScore = (pitchRatio * 0.6) + (volRatio * 0.4);
      } else {
        combinedScore = volRatio;
      }

      // THRESHOLD:
      // 1.15 means the word was ~15% more "intense" (loud/high) than the session average.
      // This is a safer threshold than 1.3 or higher.
      if (combinedScore > 1.15) {
        stressed.push(w);
      }
    });

    setStressedWords(stressed);
  };

  // ---------------------------
  // RECORDING FLOW
  // ---------------------------
  const startPreparation = async () => {
    const ok = await requestMicrophoneAccess();
    if (!ok) return;

    setPhase("preparing");
    setCurrentTime(preparationTime);

    timerRef.current = setInterval(() => {
      setCurrentTime((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setTimeout(startRecording, 100);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const startRecording = async () => {
    if (!streamRef.current) {
      const ok = await requestMicrophoneAccess();
      if (!ok) return;
    }

    setPhase("recording");
    setCurrentTime(0);
    audioChunksRef.current = [];
    wordMetricsRef.current = {}; 
    recentPeaksRef.current = { pitch: 0, volume: 0 };
    setTranscription("");
    setStressedWords([]);

    let mime = "audio/webm;codecs=opus";
    if (!MediaRecorder.isTypeSupported(mime)) mime = "audio/webm";
    if (!MediaRecorder.isTypeSupported(mime)) mime = "audio/mp4";

    mediaRecorderRef.current = new MediaRecorder(streamRef.current, {
      mimeType: mime || undefined,
    });

    mediaRecorderRef.current.ondataavailable = (e) => {
      if (e.data.size > 0) audioChunksRef.current.push(e.data);
    };

    mediaRecorderRef.current.onstop = () => {
      const blob = new Blob(audioChunksRef.current, {
        type: mime || "audio/webm",
      });
      const url = URL.createObjectURL(blob);
      setAudioURL(url);
      setPhase("completed");
      calculateStress(); // Ensure calculation happens on stop
    };

    mediaRecorderRef.current.start(100);

    setupAudioAnalysis(streamRef.current);
    setupSpeechRecognition();
    recognitionRef.current?.start();

    timerRef.current = setInterval(() => {
      setCurrentTime((t) => {
        if (t >= recordingTime - 1) {
          setTimeout(stopRecording, 100);
          return recordingTime;
        }
        return t + 1;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    try {
      recognitionRef.current?.stop();
    } catch {}
    
    clearInterval(timerRef.current);
    cancelAnimationFrame(animationFrameRef.current);
    setAudioData([]);
  };

  const togglePlayback = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const reRecord = () => {
    audioURL && URL.revokeObjectURL(audioURL);
    setAudioURL(null);
    setPhase("idle");
    setCurrentTime(0);
    setTranscription("");
    setStressedWords([]);
    setAudioData([]);
    wordMetricsRef.current = {};
  };

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioURL && URL.revokeObjectURL(audioURL);
      audioContextRef.current?.close();
      cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  return {
    phase,
    preparationTime,
    recordingTime,
    currentTime,
    showMicError,
    audioURL,
    isPlaying,
    transcription,
    stressedWords,
    audioData,
    audioRef,
    startPreparation,
    startRecording,
    stopRecording,
    togglePlayback,
    reRecord,
    setShowMicError,
    setIsPlaying,
    timerRef,
    streamRef,
    setPhase,
    setCurrentTime,
  };
}