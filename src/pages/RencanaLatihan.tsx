import React, { useEffect, useState } from 'react';
import {
  Flame,
  Gauge,
  CheckCircle2,
  ArrowRight,
  SlidersHorizontal,
  Lock,
  Play,
  BarChart2,
  X,
} from 'lucide-react';
import { WORKOUT_DAYS } from '../data/exercises';
import type { SessionHistoryItem } from '../data/exercises';
import { PoseCardArt } from '../components/ExerciseIllustrations';

export interface PlanSettings {
  programLevel: 'Pemula' | 'Menengah' | 'Lanjutan';
  dailyGoalMin: number;
  targetReps: number;
  restSeconds: number;
}

interface RencanaLatihanProps {
  onStartExercise: (exerciseId: string) => void;
  onOpenReports: () => void;
  history: SessionHistoryItem[];
  settings: PlanSettings;
  onUpdateSettings: React.Dispatch<React.SetStateAction<PlanSettings>>;
}

export const RencanaLatihan: React.FC<RencanaLatihanProps> = ({
  onStartExercise,
  onOpenReports,
  history,
  settings,
  onUpdateSettings,
}) => {
  const [showTargetModal, setShowTargetModal] = useState(false);

  useEffect(() => {
    if (!showTargetModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowTargetModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showTargetModal]);

  const totalKcal = history.reduce((sum, s) => sum + s.kcalBurned, 0);
  const totalReps = history.reduce((sum, s) => sum + s.repsCompleted, 0);
  const avgAccuracy =
    history.length > 0
      ? Math.round(history.reduce((sum, s) => sum + s.accuracy, 0) / history.length)
      : null;

  // True dynamic day progression based on actual completed sessions (no hardcoded 3 when history is cleared!)
  const completedDays = Math.min(14, history.length);
  const progressPct = Math.round((completedDays / 14) * 100);
  const activeDayNumber = Math.min(WORKOUT_DAYS.length, completedDays + 1);
  const activeWorkout =
    WORKOUT_DAYS.find((d) => d.day === activeDayNumber) ?? WORKOUT_DAYS[0];
  const stageCompleted = Math.min(WORKOUT_DAYS.length, completedDays);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Compact Hero Banner */}
      <section
        className="card-muted"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h1 className="type-h1">Program Bodyweight {settings.programLevel}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, maxWidth: 460 }}>
            <div
              style={{
                flex: 1,
                height: 8,
                backgroundColor: '#E2E8F0',
                borderRadius: 'var(--radius-full)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${progressPct}%`,
                  backgroundColor: 'var(--color-primary)',
                  borderRadius: 'var(--radius-full)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
            <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-primary)' }}>
              {completedDays}/14 Hari
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13.5, fontWeight: 700 }}>
              <Flame size={15} color="#FF9500" />
              <span className="tabular-nums">{totalKcal} kkal</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13.5, fontWeight: 700, color: 'var(--color-primary)' }}>
              <Gauge size={15} color="#0D9E81" />
              <span className="tabular-nums">{avgAccuracy !== null ? `${avgAccuracy}%` : '--%'}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13.5, fontWeight: 700 }}>
              <CheckCircle2 size={15} color="#0D9E81" />
              <span className="tabular-nums">{totalReps} Reps</span>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowTargetModal(true)}
            aria-label="Pengaturan Program"
            title="Ubah Target"
            style={{ padding: '12px 14px' }}
          >
            <SlidersHorizontal size={16} />
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onStartExercise(activeWorkout.exerciseId)}
          >
            <span>Mulai Hari {activeWorkout.day}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="plan-grid">
        {/* Left: Stage Title + Dynamic Timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <h2 className="type-h2">Tahap 1: Fondasi Postur</h2>
            <span className="tabular-nums" style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-primary)' }}>
              {stageCompleted} / {WORKOUT_DAYS.length}
            </span>
          </div>

          <div style={{ position: 'relative', paddingLeft: 32, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 11,
                top: 22,
                bottom: 22,
                borderLeft: '2px dashed #0D9E81',
                opacity: 0.45,
              }}
            />

            {WORKOUT_DAYS.map((day, idx) => {
              const dynamicStatus: 'completed' | 'active' | 'locked' =
                day.day <= completedDays
                  ? 'completed'
                  : day.day === completedDays + 1
                  ? 'active'
                  : 'locked';

              // Match recorded accuracy from history if available (oldest-to-newest mapping)
              const chronologicalHistory = [...history].reverse();
              const matchedSession = chronologicalHistory[idx];
              const displayAccuracy = matchedSession?.accuracy ?? day.accuracy;

              if (dynamicStatus === 'completed') {
                return (
                  <div key={day.day} style={{ position: 'relative' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: -32,
                        top: 20,
                        width: 24,
                        height: 24,
                        borderRadius: 9999,
                        backgroundColor: 'var(--color-primary)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CheckCircle2 size={14} />
                    </div>

                    <div
                      className="card-workout-day"
                      style={{
                        padding: '16px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16.5 }}>
                          {day.title}
                        </h3>
                        <div className="type-meta" style={{ marginTop: 4, color: '#374151', fontSize: 13 }}>
                          {day.durationMin} mnt · {day.kcal} kkal
                          {displayAccuracy !== undefined && (
                            <>
                              {' '}
                              · <strong style={{ color: 'var(--color-primary)' }}>{displayAccuracy}%</strong>
                            </>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 76, flexShrink: 0 }}>
                          <PoseCardArt pose={day.illustrationType} compact />
                        </div>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => onStartExercise(day.exerciseId)}
                          aria-label={`Latih Ulang ${day.title}`}
                          title="Latih Ulang"
                          style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)' }}
                        >
                          <Play size={16} color="#0D9E81" />
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={onOpenReports}
                          aria-label="Lihat Laporan"
                          title="Lihat Laporan"
                          style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)' }}
                        >
                          <BarChart2 size={16} color="#0D9E81" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              if (dynamicStatus === 'active') {
                return (
                  <div key={day.day} style={{ position: 'relative' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: -34,
                        top: 22,
                        width: 28,
                        height: 28,
                        borderRadius: 9999,
                        backgroundColor: 'var(--color-primary-soft)',
                        border: '3px solid var(--color-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span style={{ width: 10, height: 10, borderRadius: 9999, backgroundColor: 'var(--color-primary)' }} />
                    </div>

                    <div
                      className="card-surface"
                      style={{
                        borderTop: '4px solid var(--color-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <span className="type-kicker">JADWAL AKTIF</span>
                        <h3 className="type-h2" style={{ fontSize: 19, marginTop: 4 }}>{day.title}</h3>
                        <div className="type-meta" style={{ marginTop: 4 }}>
                          {day.durationMin} mnt · {day.kcal} kkal · Target {settings.targetReps} Reps
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => onStartExercise(day.exerciseId)}
                      >
                        <span>Mulai</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={day.day} style={{ position: 'relative' }}>
                  <div
                    style={{
                      position: 'absolute',
                      left: -32,
                      top: 18,
                      width: 24,
                      height: 24,
                      borderRadius: 9999,
                      backgroundColor: 'var(--color-surface-muted)',
                      border: '1px solid var(--color-border-subtle)',
                      color: 'var(--color-text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Lock size={12} />
                  </div>

                  <div
                    className="card-muted"
                    style={{
                      padding: '14px 20px',
                      opacity: 0.72,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15.5, color: '#6B7280' }}>
                      {day.title}
                    </h3>
                    <span className="type-meta tabular-nums">{day.durationMin} mnt</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Minimal Angles + Synced Set Steppers */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="type-h2" style={{ fontSize: 17 }}>Sudut Acuan</h2>
            {[
              { label: 'Lutut', range: '80°-105°', pct: 95, color: '#0D9E81' },
              { label: 'Punggung', range: '165°-180°', pct: 92, color: '#0D9E81' },
              { label: 'Siku', range: '78°-100°', pct: 94, color: '#0D9E81' },
              { label: 'Dada', range: '< 45°', pct: 88, color: '#FF9500' },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                  <span>{item.label}</span>
                  <span style={{ color: item.color }} className="tabular-nums">{item.range}</span>
                </div>
                <div style={{ height: 5, backgroundColor: 'var(--color-surface-muted)', borderRadius: 9999, overflow: 'hidden' }}>
                  <div style={{ width: `${item.pct}%`, height: '100%', backgroundColor: item.color, borderRadius: 9999 }} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--color-border-subtle)', paddingTop: 18 }}>
            <h2 className="type-h2" style={{ fontSize: 17, marginBottom: 8 }}>Target Set</h2>

            <div className="clean-list-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Repetisi</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="stepper-control"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, targetReps: Math.max(5, prev.targetReps - 1) }))
                  }
                  aria-label="Kurangi Repetisi"
                >
                  −
                </button>
                <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, minWidth: 24, textAlign: 'center' }}>
                  {settings.targetReps}
                </span>
                <button
                  type="button"
                  className="stepper-control"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, targetReps: Math.min(30, prev.targetReps + 1) }))
                  }
                  aria-label="Tambah Repetisi"
                >
                  +
                </button>
              </div>
            </div>

            <div className="clean-list-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Jeda (dtk)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="stepper-control"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, restSeconds: Math.max(15, prev.restSeconds - 5) }))
                  }
                  aria-label="Kurangi Jeda"
                >
                  −
                </button>
                <span className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, minWidth: 24, textAlign: 'center' }}>
                  {settings.restSeconds}
                </span>
                <button
                  type="button"
                  className="stepper-control"
                  onClick={() =>
                    onUpdateSettings((prev) => ({ ...prev, restSeconds: Math.min(120, prev.restSeconds + 5) }))
                  }
                  aria-label="Tambah Jeda"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Modal: Ubah Target */}
      {showTargetModal && (
        <div className="modal-scrim" onClick={() => setShowTargetModal(false)}>
          <div className="modal-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="type-h2">Target Program</h2>
              <button type="button" onClick={() => setShowTargetModal(false)} aria-label="Tutup">
                <X size={20} color="#6B7280" />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {(['Pemula', 'Menengah', 'Lanjutan'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateSettings((prev) => ({ ...prev, programLevel: lvl }))}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      fontWeight: 700,
                      fontSize: 13.5,
                      backgroundColor: settings.programLevel === lvl ? 'var(--color-primary)' : 'var(--color-surface-muted)',
                      color: settings.programLevel === lvl ? '#FFFFFF' : 'var(--color-text-main)',
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700, marginBottom: 6 }}>
                  <span>Durasi Harian</span>
                  <span className="tabular-nums">{settings.dailyGoalMin} mnt</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={45}
                  step={5}
                  value={settings.dailyGoalMin}
                  onChange={(e) =>
                    onUpdateSettings((prev) => ({ ...prev, dailyGoalMin: Number(e.target.value) }))
                  }
                  style={{ width: '100%', accentColor: '#0D9E81' }}
                />
              </div>

              <button type="button" className="btn-primary" onClick={() => setShowTargetModal(false)} style={{ width: '100%' }}>
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
