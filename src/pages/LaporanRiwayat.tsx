import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Video,
  Trash2,
} from 'lucide-react';
import type { SessionHistoryItem } from '../data/exercises';

interface LaporanRiwayatProps {
  history: SessionHistoryItem[];
  onStartNewSession: () => void;
  onClearHistory: () => void;
}

export const LaporanRiwayat: React.FC<LaporanRiwayatProps> = ({
  history,
  onStartNewSession,
  onClearHistory,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const hasHistory = history.length > 0;
  const avgAccuracy = hasHistory
    ? Math.round(history.reduce((sum, s) => sum + s.accuracy, 0) / history.length)
    : null;
  const totalKcal = history.reduce((sum, s) => sum + s.kcalBurned, 0);
  const totalReps = history.reduce((sum, s) => sum + s.repsCompleted, 0);

  const chartSessions = [...history].slice(0, 7).reverse();

  const handleTrashClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setConfirmClear(false);
    onClearHistory();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Minimal Header */}
      <section style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="type-h1">Laporan & Riwayat</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {hasHistory && (
            <button
              type="button"
              className={confirmClear ? 'btn-danger-soft' : 'btn-secondary'}
              onClick={handleTrashClick}
              aria-label="Hapus Riwayat"
              title="Hapus Riwayat"
              style={{ padding: '10px 12px' }}
            >
              <Trash2 size={16} color="#EF4444" />
              {confirmClear && <span>Konfirmasi Hapus</span>}
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onStartNewSession}>
            <Video size={16} />
            <span>Sesi Baru</span>
          </button>
        </div>
      </section>

      {/* Minimal KPI Strip */}
      <section
        className="kpi-grid"
        style={{
          padding: '18px 0',
          borderTop: '1px solid var(--color-border-subtle)',
          borderBottom: '1px solid var(--color-border-subtle)',
        }}
      >
        <div>
          <div className="type-meta">Akurasi</div>
          <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28, color: 'var(--color-primary)' }}>
            {avgAccuracy !== null ? `${avgAccuracy}%` : '--%'}
          </div>
        </div>
        <div>
          <div className="type-meta">Kalori</div>
          <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28 }}>
            {totalKcal} <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-muted)' }}>kkal</span>
          </div>
        </div>
        <div>
          <div className="type-meta">Repetisi</div>
          <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28 }}>
            {totalReps}
          </div>
        </div>
        <div>
          <div className="type-meta">Sesi</div>
          <div className="tabular-nums" style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 28 }}>
            {history.length}
          </div>
        </div>
      </section>

      {!hasHistory ? (
        <section style={{ padding: '24px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <span className="type-meta">Belum ada riwayat sesi.</span>
          <button type="button" className="btn-primary" onClick={onStartNewSession}>
            <Video size={16} />
            <span>Mulai Kamera CV</span>
          </button>
        </section>
      ) : (
        <>
          {/* Compact Accuracy Bar Chart */}
          <section className="card-muted" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="type-h2" style={{ fontSize: 17 }}>Akurasi Sesi</h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${chartSessions.length}, minmax(44px, 1fr))`,
                gap: 12,
                alignItems: 'end',
                height: 155,
              }}
            >
              {chartSessions.map((s, idx) => {
                const barHeight = Math.max(22, Math.round((s.accuracy / 100) * 115));
                const isOptimal = s.accuracy >= 85;
                return (
                  <div
                    key={s.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: isOptimal ? 'var(--color-primary)' : 'var(--color-secondary)' }}>
                      {s.accuracy}%
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 40,
                        height: barHeight,
                        borderRadius: '8px 8px 4px 4px',
                        backgroundColor: isOptimal ? 'var(--color-primary)' : 'var(--color-secondary)',
                      }}
                    />
                    <span className="type-meta" style={{ fontSize: 11.5 }}>#{idx + 1}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Minimal History List */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2 className="type-h2" style={{ fontSize: 17 }}>Riwayat</h2>
            <div style={{ borderTop: '1px solid var(--color-border-subtle)' }}>
              {history.map((item) => (
                <div
                  key={item.id}
                  className="clean-list-row"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    flexWrap: 'wrap',
                    padding: '14px 0',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>
                        {item.exerciseName}
                      </span>
                      {item.status === 'Optimal' ? (
                        <CheckCircle2 size={15} color="#0D9E81" aria-label="Optimal" />
                      ) : (
                        <AlertTriangle size={15} color="#FF9500" aria-label="Perlu Perhatian" />
                      )}
                    </div>
                    <div className="type-meta" style={{ fontSize: 12.5 }}>
                      {item.date} · {item.durationLabel}
                    </div>
                  </div>

                  <div className="tabular-nums" style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 14, fontWeight: 700 }}>
                    <span style={{ color: item.accuracy >= 85 ? 'var(--color-primary)' : 'var(--color-secondary)' }}>
                      {item.accuracy}%
                    </span>
                    <span>
                      {item.durationLabel.includes('dtk tahan') ? item.durationLabel : `${item.repsCompleted} Reps`}
                    </span>
                    <span style={{ color: 'var(--color-text-muted)' }}>{item.kcalBurned} kkal</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
