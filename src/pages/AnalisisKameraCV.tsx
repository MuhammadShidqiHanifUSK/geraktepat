import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Clock,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  Video,
  Scan,
  RotateCcw,
  Check,
} from 'lucide-react';
import { EXERCISES } from '../data/exercises';
import type { SessionHistoryItem } from '../data/exercises';
import { CVViewport } from '../components/CVViewport';
import type { LiveCVTelemetry } from '../components/CVViewport';

interface AnalisisKameraCVProps {
  selectedExerciseId: string;
  onSelectExerciseId: (id: string) => void;
  skeletalTrackingEnabled: boolean;
  onToggleSkeletalTracking: () => void;
  preferredTargetReps: number;
  onSaveSession: (session: SessionHistoryItem) => void;
  onExitToPlan: () => void;
}

const INITIAL_TELEMETRY: LiveCVTelemetry = {
  cameraStatus: 'idle',
  bodyVisible: false,
  frameAccuracy: null,
  sessionAvgAccuracy: null,
  severity: 'correct',
  feedbackTitle: 'Kamera Siaga',
  feedbackMessage: '',
  shortBadge: 'Siaga',
  phaseLabel: 'SIAGA',
  primaryAngle: null,
  secondaryAngle: null,
  primaryMetricName: 'Sudut',
  secondaryMetricName: 'Postur',
  fps: 0,
  validFrames: 0,
  correctFrames: 0,
  warningFrames: 0,
  dangerFrames: 0,
};

export const AnalisisKameraCV: React.FC<AnalisisKameraCVProps> = ({
  selectedExerciseId,
  onSelectExerciseId,
  skeletalTrackingEnabled,
  onToggleSkeletalTracking,
  preferredTargetReps,
  onSaveSession,
  onExitToPlan,
}) => {
  const currentIndex = Math.max(
    0,
    EXERCISES.findIndex((e) => e.id === selectedExerciseId)
  );
  const exercise = EXERCISES[currentIndex] ?? EXERCISES[0];
  const isTimed = Boolean(exercise.isTimedOnly);

  const [targetDurationSec, setTargetDurationSec] = useState(exercise.defaultDurationSec);
  const [targetReps, setTargetReps] = useState(
    exercise.isTimedOnly ? 1 : preferredTargetReps || exercise.defaultReps
  );
  const [currentReps, setCurrentReps] = useState(0);
  const [holdSec, setHoldSec] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  const [telemetry, setTelemetry] = useState<LiveCVTelemetry>(INITIAL_TELEMETRY);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const bodyVisibleRef = useRef(false);
  const completedPromptShownRef = useRef(false);

  useEffect(() => {
    bodyVisibleRef.current = telemetry.bodyVisible;
  }, [telemetry.bodyVisible]);

  useEffect(() => {
    setTargetDurationSec(exercise.defaultDurationSec);
    setTargetReps(exercise.isTimedOnly ? 1 : preferredTargetReps || exercise.defaultReps);
    setCurrentReps(0);
    setHoldSec(0);
    setElapsedSec(0);
    setIsPaused(false);
    completedPromptShownRef.current = false;
    setTelemetry((prev) => ({
      ...INITIAL_TELEMETRY,
      cameraStatus: prev.cameraStatus,
    }));
  }, [exercise.id, preferredTargetReps]);

  // Close summary modal on Escape key
  useEffect(() => {
    if (!showSummaryModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSummaryModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSummaryModal]);

  // Elapsed timer + active posture hold counter for timed exercises
  useEffect(() => {
    if (!cameraActive || !isRunning || isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (isTimed && bodyVisibleRef.current) {
        setHoldSec((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cameraActive, isRunning, isPaused, isTimed]);

  // Auto-open completion summary once target reps or target hold duration is reached
  useEffect(() => {
    if (!cameraActive || !isRunning || isPaused || completedPromptShownRef.current) return;
    const targetReached = isTimed ? holdSec >= targetDurationSec : currentReps >= targetReps;
    if (targetReached) {
      completedPromptShownRef.current = true;
      setIsPaused(true);
      setShowSummaryModal(true);
      if (voiceEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance('Target latihan tercapai');
          utter.lang = 'id-ID';
          window.speechSynthesis.speak(utter);
        } catch {
          // Ignore speech error
        }
      }
    }
  }, [currentReps, targetReps, holdSec, targetDurationSec, isTimed, cameraActive, isRunning, isPaused, voiceEnabled]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handlePrevExercise = () => {
    const prevIdx = (currentIndex - 1 + EXERCISES.length) % EXERCISES.length;
    onSelectExerciseId(EXERCISES[prevIdx].id);
  };

  const handleNextExercise = () => {
    const nextIdx = (currentIndex + 1) % EXERCISES.length;
    onSelectExerciseId(EXERCISES[nextIdx].id);
  };

  const handleRequestStartCamera = () => {
    setCameraActive(true);
    setIsRunning(true);
    setIsPaused(false);
  };

  const handleStopCamera = () => {
    setCameraActive(false);
    setIsRunning(false);
    setIsPaused(false);
    setTelemetry(INITIAL_TELEMETRY);
  };

  const handleResetSession = () => {
    setCurrentReps(0);
    setHoldSec(0);
    setElapsedSec(0);
    completedPromptShownRef.current = false;
    setTelemetry((prev) => ({
      ...INITIAL_TELEMETRY,
      cameraStatus: prev.cameraStatus,
    }));
    setResetSignal((n) => n + 1);
  };

  const handleFinishSession = () => {
    setIsPaused(true);
    setShowSummaryModal(true);
  };

  const handleConfirmSaveAndExit = () => {
    const hasRealData = telemetry.validFrames > 0 && telemetry.sessionAvgAccuracy !== null;
    if (hasRealData && telemetry.sessionAvgAccuracy !== null) {
      const activeSeconds = Math.max(elapsedSec, holdSec, 10);
      const estimatedKcal = Math.max(
        1,
        Math.round((activeSeconds / 60) * exercise.kcalPerMin)
      );
      const newSession: SessionHistoryItem = {
        id: `ses-${Date.now()}`,
        date: 'Baru saja',
        exerciseName: exercise.name,
        moduleName: exercise.level,
        durationLabel: isTimed ? `${holdSec} dtk tahan` : formatTimer(elapsedSec),
        repsCompleted: isTimed ? 1 : currentReps,
        kcalBurned: estimatedKcal,
        accuracy: telemetry.sessionAvgAccuracy,
        postureNotes: '',
        status: telemetry.sessionAvgAccuracy >= 85 ? 'Optimal' : 'Perlu Perhatian',
      };
      onSaveSession(newSession);
    }
    setCameraActive(false);
    setIsRunning(false);
    setShowSummaryModal(false);
    onExitToPlan();
  };

  const isWaiting = telemetry.cameraStatus !== 'active' || !telemetry.bodyVisible;
  const feedbackBg = isWaiting
    ? 'var(--color-surface-muted)'
    : telemetry.severity === 'danger'
    ? 'var(--color-danger-soft)'
    : telemetry.severity === 'warning'
    ? 'var(--color-secondary-soft)'
    : 'var(--color-primary-soft)';

  const feedbackTitleColor = isWaiting
    ? 'var(--color-text-muted)'
    : telemetry.severity === 'danger'
    ? '#B91C1C'
    : telemetry.severity === 'warning'
    ? '#92400E'
    : 'var(--color-primary)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Minimal Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <h1 className="type-h1" style={{ textTransform: 'uppercase' }}>
          {exercise.name}
        </h1>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 13.5, fontWeight: 600 }}>
          <span className="type-meta">{exercise.level}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#B45309' }}>
            <Flame size={15} color="#FF9500" /> {exercise.kcalPerMin} kkal/mnt
          </span>
          {telemetry.fps > 0 && (
            <span className="tabular-nums" style={{ color: 'var(--color-primary)' }}>
              {telemetry.fps} FPS
            </span>
          )}
        </div>
      </div>

      {/* Asymmetric 60/40 CV Analysis Workspace */}
      <section className="cv-split-grid">
        <CVViewport
          exercise={exercise}
          isRunning={isRunning}
          isPaused={isPaused}
          cameraActive={cameraActive}
          onRequestStartCamera={handleRequestStartCamera}
          onStopCamera={handleStopCamera}
          skeletalTrackingEnabled={skeletalTrackingEnabled}
          onToggleSkeletalTracking={onToggleSkeletalTracking}
          targetReps={targetReps}
          currentReps={currentReps}
          holdSec={holdSec}
          targetDurationSec={targetDurationSec}
          onRepCountChange={setCurrentReps}
          onTelemetryUpdate={setTelemetry}
          voiceEnabled={voiceEnabled}
          onToggleVoice={() => setVoiceEnabled((v) => !v)}
          resetSignal={resetSignal}
        />

        {/* Right 40%: Target, Live Feedback, Instructions, Focus Chips */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Target Stepper (Adapts cleanly between Timed Hold vs Repetition exercises) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              backgroundColor: 'var(--color-surface-muted)',
              borderRadius: 'var(--radius-lg)',
              padding: '12px 14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Clock size={18} color="#0D9E81" />
              <span
                className="tabular-nums"
                style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}
              >
                {isTimed
                  ? `Tahan ${holdSec} / ${targetDurationSec} dtk`
                  : `${formatTimer(elapsedSec)} · ${currentReps}/${targetReps} Reps`}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="stepper-control"
                aria-label="Kurangi Target"
                onClick={() => {
                  if (isTimed) {
                    setTargetDurationSec((d) => Math.max(15, d - 5));
                  } else {
                    setTargetReps((r) => Math.max(5, r - 1));
                  }
                }}
              >
                −
              </button>
              <button
                type="button"
                className="stepper-control"
                aria-label="Tambah Target"
                onClick={() => {
                  if (isTimed) {
                    setTargetDurationSec((d) => Math.min(180, d + 5));
                  } else {
                    setTargetReps((r) => Math.min(50, r + 1));
                  }
                }}
              >
                +
              </button>
            </div>
          </div>

          {/* Live Feedback + 3 Real-Time Angles */}
          <div
            style={{
              backgroundColor: feedbackBg,
              borderRadius: 'var(--radius-xl)',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              {isWaiting ? (
                <Scan size={18} color="#8E95A2" />
              ) : telemetry.severity === 'danger' ? (
                <AlertOctagon size={18} color="#EF4444" />
              ) : telemetry.severity === 'warning' ? (
                <AlertTriangle size={18} color="#D97706" />
              ) : (
                <CheckCircle2 size={18} color="#0D9E81" />
              )}
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 14.5,
                  color: feedbackTitleColor,
                }}
              >
                {telemetry.feedbackTitle}
              </span>
            </div>

            {!isWaiting && telemetry.feedbackMessage && (
              <p style={{ fontSize: 13.5, lineHeight: 1.45, color: '#374151' }}>
                {telemetry.feedbackMessage}
              </p>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: 10, padding: '8px 10px' }}>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{telemetry.primaryMetricName}</div>
                <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>
                  {telemetry.primaryAngle !== null ? `${telemetry.primaryAngle}°` : '--°'}
                </div>
              </div>
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: 10, padding: '8px 10px' }}>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{telemetry.secondaryMetricName}</div>
                <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>
                  {telemetry.secondaryAngle !== null
                    ? telemetry.secondaryMetricName.includes('%') || telemetry.secondaryMetricName === 'Buka Kaki'
                      ? `${telemetry.secondaryAngle}%`
                      : `${telemetry.secondaryAngle}°`
                    : '--°'}
                </div>
              </div>
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: 10, padding: '8px 10px' }}>
                <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Akurasi</div>
                <div
                  className="tabular-nums"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 18,
                    color:
                      telemetry.sessionAvgAccuracy === null
                        ? 'var(--color-text-muted)'
                        : telemetry.sessionAvgAccuracy >= 85
                        ? 'var(--color-primary)'
                        : 'var(--color-secondary)',
                  }}
                >
                  {telemetry.sessionAvgAccuracy !== null ? `${telemetry.sessionAvgAccuracy}%` : '--%'}
                </div>
              </div>
            </div>
          </div>

          {/* Concise Instructions */}
          <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
            {exercise.instructions.map((step, idx) => (
              <li
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '8px 0',
                  borderBottom:
                    idx < exercise.instructions.length - 1
                      ? '1px solid var(--color-border-subtle)'
                      : 'none',
                  fontSize: 13.5,
                  lineHeight: 1.45,
                }}
              >
                <span
                  className="tabular-nums"
                  style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12.5, color: 'var(--color-primary)' }}
                >
                  {idx + 1}.
                </span>
                <span style={{ color: '#374151' }}>{step}</span>
              </li>
            ))}
          </ol>

          {/* Muscle Focus Chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {exercise.focusMuscles.map((muscle) => (
              <span
                key={muscle.label}
                className={`chip-focus-area ${muscle.isPrimary ? 'chip-focus-area--primary' : ''}`}
              >
                <span className="chip-dot" />
                <span>{muscle.label}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Non-Duplicate Bottom Control Bar */}
      <div
        style={{
          paddingTop: 14,
          borderTop: '1px solid var(--color-border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            backgroundColor: 'var(--color-surface-muted)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '8px 12px',
          }}
        >
          <button type="button" onClick={handlePrevExercise} aria-label="Sebelumnya" style={{ display: 'flex' }}>
            <ChevronLeft size={17} color="#111827" />
          </button>
          <span className="tabular-nums" style={{ fontWeight: 700, fontSize: 13.5 }}>
            {currentIndex + 1} / {EXERCISES.length}
          </span>
          <button type="button" onClick={handleNextExercise} aria-label="Berikutnya" style={{ display: 'flex' }}>
            <ChevronRight size={17} color="#111827" />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!cameraActive ? (
            <button type="button" className="btn-primary" onClick={handleRequestStartCamera}>
              <Video size={16} />
              <span>Mulai Kamera</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetSession}
                aria-label="Reset Sesi"
                title="Reset"
                style={{ padding: '10px 12px' }}
              >
                <RotateCcw size={16} />
              </button>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsPaused((p) => !p)}
                style={{ padding: '10px 14px' }}
              >
                {isPaused ? <Play size={15} /> : <Pause size={15} />}
                <span>{isPaused ? 'Lanjut' : 'Jeda'}</span>
              </button>

              <button type="button" className="btn-primary" onClick={handleFinishSession}>
                <Check size={16} />
                <span>Selesai</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Session Summary Modal */}
      {showSummaryModal && (
        <div className="modal-scrim" onClick={() => setShowSummaryModal(false)}>
          <div className="modal-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="type-h2">{exercise.name}</h2>
              <button type="button" onClick={() => setShowSummaryModal(false)} aria-label="Tutup">
                <X size={20} color="#6B7280" />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
              <div className="card-workout-day" style={{ padding: 14, borderRadius: 14, textAlign: 'center' }}>
                <div className="type-meta" style={{ fontSize: 12 }}>Akurasi</div>
                <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22, color: 'var(--color-primary)' }}>
                  {telemetry.sessionAvgAccuracy !== null ? `${telemetry.sessionAvgAccuracy}%` : '--%'}
                </div>
              </div>
              <div className="card-muted" style={{ padding: 14, borderRadius: 14, textAlign: 'center' }}>
                <div className="type-meta" style={{ fontSize: 12 }}>{isTimed ? 'Tahan' : 'Reps'}</div>
                <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22 }}>
                  {isTimed ? `${holdSec}/${targetDurationSec}s` : `${currentReps}/${targetReps}`}
                </div>
              </div>
              <div className="card-muted" style={{ padding: 14, borderRadius: 14, textAlign: 'center' }}>
                <div className="type-meta" style={{ fontSize: 12 }}>Durasi</div>
                <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 22 }}>
                  {formatTimer(elapsedSec)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  setShowSummaryModal(false);
                  setIsPaused(false);
                }}
              >
                Lanjut Latihan
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                onClick={handleConfirmSaveAndExit}
              >
                {telemetry.validFrames > 0 ? 'Simpan' : 'Tutup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
