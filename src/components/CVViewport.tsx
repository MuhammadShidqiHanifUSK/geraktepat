import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Play,
  Pause,
  Box,
  UserCheck,
  RefreshCw,
  Scan,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { ExerciseItem, PostureSeverity } from '../data/exercises';
import {
  POSE_CONNECTIONS,
  analyzeRealPoseFrame,
  createInitialRepTracker,
  getSemanticColor,
  smoothLandmarks,
} from '../utils/poseAnalysis';
import type { Landmark2D, RealTimePoseResult, RepTrackerState } from '../utils/poseAnalysis';
import { drawExerciseStickman } from '../utils/stickmanRenderer';
import { AnatomyDiagram } from './ExerciseIllustrations';

export type ViewportTab = 'live' | 'guide2d' | 'anatomy';
export type CameraStatus = 'idle' | 'loading' | 'active' | 'error';

export interface LiveCVTelemetry {
  cameraStatus: CameraStatus;
  bodyVisible: boolean;
  frameAccuracy: number | null;
  sessionAvgAccuracy: number | null;
  severity: PostureSeverity;
  feedbackTitle: string;
  feedbackMessage: string;
  shortBadge: string;
  phaseLabel: string;
  primaryAngle: number | null;
  secondaryAngle: number | null;
  primaryMetricName: string;
  secondaryMetricName: string;
  fps: number;
  validFrames: number;
  correctFrames: number;
  warningFrames: number;
  dangerFrames: number;
}

interface CVViewportProps {
  exercise: ExerciseItem;
  isRunning: boolean;
  isPaused: boolean;
  cameraActive: boolean;
  onRequestStartCamera: () => void;
  onStopCamera: () => void;
  skeletalTrackingEnabled: boolean;
  onToggleSkeletalTracking: () => void;
  targetReps: number;
  currentReps: number;
  holdSec: number;
  targetDurationSec: number;
  onRepCountChange: (reps: number) => void;
  onTelemetryUpdate: (data: LiveCVTelemetry) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  resetSignal: number;
}

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const POSE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

// Module-level singleton cache so switching tabs or restarting camera does not re-download WASM/model
let cachedPoseLandmarkerPromise: Promise<any> | null = null;

async function getSharedPoseLandmarker(): Promise<any> {
  if (!cachedPoseLandmarkerPromise) {
    cachedPoseLandmarkerPromise = (async () => {
      const vision = await import('@mediapipe/tasks-vision');
      const fileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      try {
        return await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      } catch {
        return await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL_URL, delegate: 'CPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      }
    })().catch((err) => {
      cachedPoseLandmarkerPromise = null;
      throw err;
    });
  }
  return cachedPoseLandmarkerPromise;
}

function cancelSpeechSafely() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech API restrictions
    }
  }
}

export const CVViewport: React.FC<CVViewportProps> = ({
  exercise,
  isRunning,
  isPaused,
  cameraActive,
  onRequestStartCamera,
  onStopCamera,
  skeletalTrackingEnabled,
  onToggleSkeletalTracking,
  targetReps,
  currentReps,
  holdSec,
  targetDurationSec,
  onRepCountChange,
  onTelemetryUpdate,
  voiceEnabled,
  onToggleVoice,
  resetSignal,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<ViewportTab>('live');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  const [liveAccuracy, setLiveAccuracy] = useState<number | null>(null);
  const [bodyVisible, setBodyVisible] = useState<boolean>(false);
  const [severity, setSeverity] = useState<PostureSeverity>('correct');
  const [shortBadge, setShortBadge] = useState<string>('Kamera Siaga');
  const [phaseLabel, setPhaseLabel] = useState<string>('SIAGA');
  const [fps, setFps] = useState<number>(0);

  const [guidePlaying, setGuidePlaying] = useState(true);
  const [guideSpeed, setGuideSpeed] = useState<0.5 | 1>(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const guideCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const repTrackerRef = useRef<RepTrackerState>(createInitialRepTracker());
  const smoothedLandmarksRef = useRef<Landmark2D[] | null>(null);
  const lastSpokenRef = useRef<number>(0);
  const lastUiEmitRef = useRef<number>(0);
  const lastTimestampMsRef = useRef<number>(0);

  const activeSubTabRef = useRef<ViewportTab>(activeSubTab);
  const exerciseRef = useRef(exercise);
  const isRunningRef = useRef(isRunning);
  const isPausedRef = useRef(isPaused);
  const skeletalRef = useRef(skeletalTrackingEnabled);
  const voiceRef = useRef(voiceEnabled);
  const onRepCountChangeRef = useRef(onRepCountChange);
  const onTelemetryUpdateRef = useRef(onTelemetryUpdate);

  useEffect(() => {
    activeSubTabRef.current = activeSubTab;
  }, [activeSubTab]);
  useEffect(() => {
    exerciseRef.current = exercise;
  }, [exercise]);
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);
  useEffect(() => {
    isPausedRef.current = isPaused;
    if (isPaused) cancelSpeechSafely();
  }, [isPaused]);
  useEffect(() => {
    skeletalRef.current = skeletalTrackingEnabled;
  }, [skeletalTrackingEnabled]);
  useEffect(() => {
    voiceRef.current = voiceEnabled;
    if (!voiceEnabled) cancelSpeechSafely();
  }, [voiceEnabled]);
  useEffect(() => {
    onRepCountChangeRef.current = onRepCountChange;
  }, [onRepCountChange]);
  useEffect(() => {
    onTelemetryUpdateRef.current = onTelemetryUpdate;
  }, [onTelemetryUpdate]);

  useEffect(() => {
    return () => {
      cancelSpeechSafely();
    };
  }, []);

  // Reset tracker whenever exercise changes or user clicks Reset
  useEffect(() => {
    repTrackerRef.current = createInitialRepTracker();
    smoothedLandmarksRef.current = null;
    setLiveAccuracy(null);
    setBodyVisible(false);
    setSeverity('correct');
    setShortBadge(cameraActive ? 'Menunggu Tubuh' : 'Kamera Siaga');
    setPhaseLabel('SIAGA');
  }, [exercise.id, resetSignal, cameraActive]);

  const speakIndonesian = (text: string, priority = false) => {
    if (!voiceRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = Date.now();
    if (!priority && now - lastSpokenRef.current < 5000) return;
    lastSpokenRef.current = now;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore browser speech restrictions
    }
  };

  // REAL WEBCAM + CACHED MEDIAPIPE POSE LANDMARKER ENGINE
  // Does NOT tear down webcam when temporarily viewing Model 2D or Anatomy sub-tab!
  useEffect(() => {
    if (!cameraActive) {
      cancelSpeechSafely();
      setCameraStatus('idle');
      setFps(0);
      setLiveAccuracy(null);
      setBodyVisible(false);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;
    let lastVideoTime = -1;
    let frameCounter = 0;
    let fpsWindowStart = performance.now();
    let measuredFps = 0;

    const startRealCameraCV = async () => {
      setErrorMessage(null);
      setCameraStatus('loading');
      setStatusMessage('Meminta akses kamera...');

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Browser tidak mendukung akses kamera WebRTC.');
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: 'user' },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        setStatusMessage('Memuat Pose AI...');
        const poseLandmarker = await getSharedPoseLandmarker();

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        setCameraStatus('active');
        setStatusMessage('');

        const renderLoop = (now: number) => {
          if (cancelled) return;

          // Pause heavy inference while user peeks at 2D Guide or Anatomy tab
          if (activeSubTabRef.current !== 'live') {
            rafId = requestAnimationFrame(renderLoop);
            return;
          }

          const vid = videoRef.current;
          const canvas = canvasRef.current;

          if (vid && canvas && vid.readyState >= 2) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              const targetW = vid.videoWidth || 960;
              const targetH = vid.videoHeight || 540;
              if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
              }

              const w = canvas.width;
              const h = canvas.height;

              ctx.save();
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
              ctx.drawImage(vid, 0, 0, w, h);
              ctx.restore();

              // Fixed true FPS measurement (no stale closure reset to 0!)
              frameCounter += 1;
              if (now - fpsWindowStart >= 500) {
                measuredFps = Math.round((frameCounter * 1000) / (now - fpsWindowStart));
                frameCounter = 0;
                fpsWindowStart = now;
                setFps(measuredFps);
              }

              if (poseLandmarker && vid.currentTime !== lastVideoTime) {
                lastVideoTime = vid.currentTime;
                const safeTimestamp =
                  now > lastTimestampMsRef.current ? now : lastTimestampMsRef.current + 1;
                lastTimestampMsRef.current = safeTimestamp;

                let detectedLandmarks: Landmark2D[] | null = null;
                try {
                  const detection = poseLandmarker.detectForVideo(vid, safeTimestamp);
                  if (detection?.landmarks && detection.landmarks.length > 0) {
                    const rawLm: Landmark2D[] = detection.landmarks[0];
                    smoothedLandmarksRef.current = smoothLandmarks(smoothedLandmarksRef.current, rawLm, 0.45);
                    detectedLandmarks = smoothedLandmarksRef.current;
                  } else {
                    smoothedLandmarksRef.current = null;
                  }
                } catch {
                  // Skip transient frame inference error
                }

                const activelyTracking = isRunningRef.current && !isPausedRef.current;
                const analysis: RealTimePoseResult = analyzeRealPoseFrame(
                  detectedLandmarks,
                  exerciseRef.current,
                  repTrackerRef.current,
                  activelyTracking
                );

                if (analysis.repIncremented) {
                  onRepCountChangeRef.current(repTrackerRef.current.reps);
                  speakIndonesian(`Repetisi ${repTrackerRef.current.reps}`, true);
                } else if (activelyTracking && analysis.bodyVisible && analysis.severity !== 'correct') {
                  speakIndonesian(analysis.feedbackMessage, false);
                }

                if (detectedLandmarks && skeletalRef.current) {
                  const baseColor = analysis.bodyVisible
                    ? getSemanticColor(analysis.severity)
                    : '#8E95A2';

                  ctx.lineCap = 'round';
                  ctx.lineWidth = 4.5;
                  for (const [idxA, idxB] of POSE_CONNECTIONS) {
                    const pA = detectedLandmarks[idxA];
                    const pB = detectedLandmarks[idxB];
                    if (!pA || !pB) continue;
                    if ((pA.visibility ?? 0) < 0.3 || (pB.visibility ?? 0) < 0.3) continue;

                    const jointSeverity =
                      analysis.highlightedJoints[idxA] ?? analysis.highlightedJoints[idxB];
                    ctx.strokeStyle = jointSeverity ? getSemanticColor(jointSeverity) : baseColor;
                    ctx.beginPath();
                    ctx.moveTo((1 - pA.x) * w, pA.y * h);
                    ctx.lineTo((1 - pB.x) * w, pB.y * h);
                    ctx.stroke();
                  }

                  const keyJoints = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
                  for (const idx of keyJoints) {
                    const pt = detectedLandmarks[idx];
                    if (!pt || (pt.visibility ?? 0) < 0.3) continue;
                    const jSev = analysis.highlightedJoints[idx];
                    const jColor = jSev ? getSemanticColor(jSev) : baseColor;

                    ctx.beginPath();
                    ctx.arc((1 - pt.x) * w, pt.y * h, jSev ? 8 : 6, 0, Math.PI * 2);
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fill();
                    ctx.lineWidth = 3.5;
                    ctx.strokeStyle = jColor;
                    ctx.stroke();
                  }

                  for (const ann of analysis.annotations) {
                    const pt = detectedLandmarks[ann.landmarkIndex];
                    if (!pt || (pt.visibility ?? 0) < 0.35) continue;
                    const px = (1 - pt.x) * w;
                    const py = pt.y * h;
                    const pillColor = getSemanticColor(ann.severity);

                    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
                    const textW = ctx.measureText(ann.label).width;
                    const boxW = textW + 18;
                    const boxH = 26;
                    const bx = Math.min(w - boxW - 10, Math.max(10, px + 14));
                    const by = Math.min(h - boxH - 10, Math.max(10, py - 14));

                    ctx.fillStyle = 'rgba(17, 24, 39, 0.88)';
                    ctx.beginPath();
                    ctx.roundRect(bx, by, boxW, boxH, 13);
                    ctx.fill();

                    ctx.strokeStyle = pillColor;
                    ctx.lineWidth = 2;
                    ctx.stroke();

                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillText(ann.label, bx + 9, by + 18);
                  }
                }

                if (now - lastUiEmitRef.current > 100) {
                  lastUiEmitRef.current = now;
                  setBodyVisible(analysis.bodyVisible);
                  setLiveAccuracy(analysis.frameAccuracy);
                  setSeverity(analysis.severity);
                  setShortBadge(analysis.shortBadge);
                  setPhaseLabel(analysis.phaseLabel);

                  onTelemetryUpdateRef.current({
                    cameraStatus: 'active',
                    bodyVisible: analysis.bodyVisible,
                    frameAccuracy: analysis.frameAccuracy,
                    sessionAvgAccuracy: analysis.sessionAvgAccuracy,
                    severity: analysis.severity,
                    feedbackTitle: analysis.feedbackTitle,
                    feedbackMessage: analysis.feedbackMessage,
                    shortBadge: analysis.shortBadge,
                    phaseLabel: analysis.phaseLabel,
                    primaryAngle: analysis.primaryAngle,
                    secondaryAngle: analysis.secondaryAngle,
                    primaryMetricName: analysis.primaryMetricName,
                    secondaryMetricName: analysis.secondaryMetricName,
                    fps: measuredFps,
                    validFrames: repTrackerRef.current.validFrames,
                    correctFrames: repTrackerRef.current.correctFrames,
                    warningFrames: repTrackerRef.current.warningFrames,
                    dangerFrames: repTrackerRef.current.dangerFrames,
                  });
                }
              }
            }
          }

          rafId = requestAnimationFrame(renderLoop);
        };

        rafId = requestAnimationFrame(renderLoop);
      } catch (err: any) {
        if (!cancelled) {
          setCameraStatus('error');
          const msg =
            err?.name === 'NotAllowedError'
              ? 'Izin kamera ditolak oleh browser. Izinkan kamera di address bar lalu coba lagi.'
              : err?.name === 'NotFoundError'
              ? 'Kamera tidak ditemukan pada perangkat ini.'
              : err?.message || 'Gagal mengaktifkan kamera atau model MediaPipe.';
          setErrorMessage(msg);
          onTelemetryUpdateRef.current({
            cameraStatus: 'error',
            bodyVisible: false,
            frameAccuracy: null,
            sessionAvgAccuracy: null,
            severity: 'danger',
            feedbackTitle: 'Kamera Gagal Diakses',
            feedbackMessage: msg,
            shortBadge: 'Kamera Error',
            phaseLabel: 'ERROR',
            primaryAngle: null,
            secondaryAngle: null,
            primaryMetricName: 'Sudut',
            secondaryMetricName: 'Postur',
            fps: 0,
            validFrames: 0,
            correctFrames: 0,
            warningFrames: 0,
            dangerFrames: 0,
          });
        }
      }
    };

    startRealCameraCV();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraActive, retryToken]);

  // 2D MODEL GUIDE ANIMATION
  useEffect(() => {
    if (activeSubTab !== 'guide2d') return;
    let rafId = 0;
    let tPhase = 0;

    const draw2DGuide = () => {
      const canvas = guideCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (guidePlaying) {
        tPhase += 0.045 * guideSpeed;
      }

      drawExerciseStickman(
        ctx,
        canvas.width,
        canvas.height,
        exercise.poseType,
        tPhase,
        exercise.idealAngleLabel
      );

      rafId = requestAnimationFrame(draw2DGuide);
    };

    rafId = requestAnimationFrame(draw2DGuide);
    return () => cancelAnimationFrame(rafId);
  }, [activeSubTab, guidePlaying, guideSpeed, exercise]);

  const isTimed = Boolean(exercise.isTimedOnly);
  const progressValue = isTimed ? holdSec : currentReps;
  const progressMax = isTimed ? Math.max(1, targetDurationSec) : Math.max(1, targetReps);
  const progressPercent = Math.min(100, Math.round((progressValue / progressMax) * 100));
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference - (progressPercent / 100) * ringCircumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card-cv-viewport">
        {/* Live Camera Container stays mounted so switching to Model 2D / Anatomy never kills stream */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 10',
            backgroundColor: '#111827',
            overflow: 'hidden',
            display: activeSubTab === 'live' ? 'block' : 'none',
          }}
        >
          <video ref={videoRef} playsInline muted style={{ display: 'none' }} />
          <canvas
            ref={canvasRef}
            width={960}
            height={600}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: cameraStatus === 'active' ? 'block' : 'none',
            }}
          />

          {/* Idle State */}
          {cameraStatus === 'idle' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'var(--color-surface-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: 24,
                gap: 16,
              }}
            >
              <Camera size={40} color="#0D9E81" strokeWidth={1.8} />
              <button type="button" className="btn-primary" onClick={onRequestStartCamera}>
                <Camera size={17} />
                <span>Aktifkan Kamera</span>
              </button>
            </div>
          )}

          {/* Loading State */}
          {cameraStatus === 'loading' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'var(--color-surface-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
              }}
            >
              <Scan size={32} color="#0D9E81" />
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                {statusMessage || 'Memuat Pose AI...'}
              </div>
            </div>
          )}

          {/* Error State */}
          {cameraStatus === 'error' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: 'var(--color-surface-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: 24,
                textAlign: 'center',
              }}
            >
              <CameraOff size={32} color="#EF4444" />
              <p className="type-meta" style={{ maxWidth: 360, color: '#374151' }}>
                {errorMessage}
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onRequestStartCamera();
                  setRetryToken((n) => n + 1);
                }}
              >
                <RefreshCw size={15} />
                <span>Coba Lagi</span>
              </button>
            </div>
          )}

          {/* Top Floating Pills */}
          {cameraStatus === 'active' && (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: 14,
                  left: 14,
                  right: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    onClick={onToggleVoice}
                    className="floating-cv-pill"
                    aria-label={voiceEnabled ? 'Matikan suara panduan' : 'Aktifkan suara panduan'}
                    title={voiceEnabled ? 'Suara Aktif' : 'Suara Mati'}
                    style={{ cursor: 'pointer', padding: '7px 11px' }}
                  >
                    {voiceEnabled ? <Volume2 size={16} color="#0D9E81" /> : <VolumeX size={16} color="#8E95A2" />}
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSkeletalTracking}
                    className="floating-cv-pill"
                    aria-label={skeletalTrackingEnabled ? 'Sembunyikan garis skeletal' : 'Tampilkan garis skeletal'}
                    title={skeletalTrackingEnabled ? 'Skeletal Aktif' : 'Skeletal Mati'}
                    style={{ cursor: 'pointer', padding: '7px 11px' }}
                  >
                    {skeletalTrackingEnabled ? <Eye size={16} color="#0D9E81" /> : <EyeOff size={16} color="#8E95A2" />}
                  </button>
                </div>

                <div className="floating-cv-pill tabular-nums">
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 9999,
                      backgroundColor: bodyVisible ? getSemanticColor(severity) : '#8E95A2',
                    }}
                  />
                  <strong style={{ color: bodyVisible ? getSemanticColor(severity) : '#8E95A2' }}>
                    {liveAccuracy !== null ? `${liveAccuracy}%` : '--%'}
                  </strong>
                  <span style={{ color: 'var(--color-text-muted)' }}>· {fps} FPS</span>
                </div>
              </div>

              {/* Bottom Floating Counter + Real-Time Posture Status Badge */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 14,
                  left: 14,
                  right: 14,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: 'var(--color-overlay-pill)',
                    padding: '10px 16px',
                    borderRadius: 18,
                    border: '1px solid rgba(229, 231, 235, 0.85)',
                  }}
                >
                  <div style={{ position: 'relative', width: 52, height: 52 }}>
                    <svg width="52" height="52" viewBox="0 0 52 52">
                      <circle cx="26" cy="26" r="22" fill="none" stroke="#E5E7EB" strokeWidth="4.5" />
                      <circle
                        cx="26"
                        cy="26"
                        r="22"
                        fill="none"
                        stroke="#0D9E81"
                        strokeWidth="4.5"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        strokeLinecap="round"
                        transform="rotate(-90 26 26)"
                      />
                    </svg>
                    <span
                      className="tabular-nums"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: 16,
                        color: 'var(--color-text-main)',
                      }}
                    >
                      {progressValue}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--color-text-muted)' }}>
                      {phaseLabel}
                    </div>
                    <div
                      className="tabular-nums"
                      style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 20, lineHeight: 1.2 }}
                    >
                      {progressValue}{' '}
                      <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-muted)' }}>
                        / {progressMax} {isTimed ? 'dtk' : 'Reps'}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className={
                    !bodyVisible
                      ? 'floating-cv-pill'
                      : severity === 'danger'
                      ? 'badge-posture-danger'
                      : severity === 'warning'
                      ? 'badge-posture-warning'
                      : 'badge-posture-correct'
                  }
                  style={{ padding: '10px 16px' }}
                >
                  {!bodyVisible ? (
                    <Scan size={16} color="#8E95A2" />
                  ) : severity === 'danger' ? (
                    <AlertOctagon size={16} />
                  ) : severity === 'warning' ? (
                    <AlertTriangle size={16} />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}
                  <span>{shortBadge}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {activeSubTab === 'guide2d' && (
          <div style={{ position: 'relative' }}>
            <canvas
              ref={guideCanvasRef}
              width={760}
              height={420}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
            <div style={{ position: 'absolute', bottom: 14, right: 14, display: 'flex', gap: 8 }}>
              <button type="button" onClick={() => setGuidePlaying((p) => !p)} className="floating-cv-pill">
                {guidePlaying ? <Pause size={14} color="#0D9E81" /> : <Play size={14} color="#0D9E81" />}
                <span>{guidePlaying ? 'Jeda' : 'Putar'}</span>
              </button>
              <button
                type="button"
                onClick={() => setGuideSpeed((s) => (s === 1 ? 0.5 : 1))}
                className="floating-cv-pill tabular-nums"
              >
                {guideSpeed}x
              </button>
            </div>
          </div>
        )}

        {activeSubTab === 'anatomy' && (
          <AnatomyDiagram activeGroups={exercise.anatomyGroups} exerciseName={exercise.name} />
        )}
      </div>

      {/* Segmented View Switcher */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="segmented-track" role="tablist" aria-label="Mode Tampilan" style={{ flex: 1 }}>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'live'}
            onClick={() => setActiveSubTab('live')}
            className={`segmented-tab ${activeSubTab === 'live' ? 'segmented-tab--active' : ''}`}
          >
            <Camera size={15} />
            <span>Kamera</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'guide2d'}
            onClick={() => setActiveSubTab('guide2d')}
            className={`segmented-tab ${activeSubTab === 'guide2d' ? 'segmented-tab--active' : ''}`}
          >
            <Box size={15} />
            <span>Model 2D</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'anatomy'}
            onClick={() => setActiveSubTab('anatomy')}
            className={`segmented-tab ${activeSubTab === 'anatomy' ? 'segmented-tab--active' : ''}`}
          >
            <UserCheck size={15} />
            <span>Anatomi</span>
          </button>
        </div>

        {activeSubTab === 'live' && cameraActive && (
          <button
            type="button"
            onClick={onStopCamera}
            className="btn-secondary"
            aria-label="Matikan Kamera"
            title="Matikan Kamera"
            style={{ padding: '10px 12px', borderRadius: 'var(--radius-full)' }}
          >
            <CameraOff size={16} color="#EF4444" />
          </button>
        )}
      </div>
    </div>
  );
};
