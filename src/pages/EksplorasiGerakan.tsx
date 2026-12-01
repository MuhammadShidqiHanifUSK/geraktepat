import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Clock,
  Play,
  ArrowRight,
  Camera,
  CameraOff,
  X,
} from 'lucide-react';
import { EXPLORATION_PROGRAMS, WARMUP_ROUTINES } from '../data/exercises';
import { PoseCardArt } from '../components/ExerciseIllustrations';

interface EksplorasiGerakanProps {
  onStartExercise: (exerciseId: string) => void;
}

type FocusKey = 'all' | 'full-body' | 'core' | 'arms' | 'chest-back' | 'legs';

const FOCUS_AREAS: { key: FocusKey; label: string }[] = [
  { key: 'full-body', label: 'Full Body' },
  { key: 'core', label: 'Core' },
  { key: 'arms', label: 'Lengan' },
  { key: 'chest-back', label: 'Dada' },
  { key: 'legs', label: 'Kaki' },
];

export const EksplorasiGerakan: React.FC<EksplorasiGerakanProps> = ({ onStartExercise }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFocus, setSelectedFocus] = useState<FocusKey>('all');
  const [selectedLevel, setSelectedLevel] = useState<'Semua' | 'Pemula' | 'Menengah' | 'Lanjutan'>('Semua');
  const [shortDurationOnly, setShortDurationOnly] = useState(false);
  const [showCalibModal, setShowCalibModal] = useState(false);

  const [calibState, setCalibState] = useState<'checking' | 'ready' | 'error'>('checking');
  const [calibResolution, setCalibResolution] = useState<string>('');
  const [calibError, setCalibError] = useState<string>('');
  const calibVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!showCalibModal) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    setCalibState('checking');
    setCalibError('');
    setCalibResolution('');

    const verifyRealCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Browser tidak mendukung kamera WebRTC.');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 960 }, height: { ideal: 540 }, facingMode: 'user' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const track = stream.getVideoTracks()[0];
        const settings = track.getSettings();
        setCalibResolution(
          settings.width && settings.height ? `${settings.width} × ${settings.height}` : 'Aktif'
        );

        if (calibVideoRef.current) {
          calibVideoRef.current.srcObject = stream;
          await calibVideoRef.current.play();
        }
        setCalibState('ready');
      } catch (err: any) {
        if (!cancelled) {
          setCalibState('error');
          setCalibError(
            err?.name === 'NotAllowedError'
              ? 'Izin kamera ditolak oleh browser.'
              : err?.message || 'Kamera tidak ditemukan.'
          );
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCalibModal(false);
    };
    window.addEventListener('keydown', onKeyDown);

    verifyRealCamera();

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
      if (calibVideoRef.current) {
        calibVideoRef.current.srcObject = null;
      }
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [showCalibModal]);

  const filteredPrograms = useMemo(() => {
    return EXPLORATION_PROGRAMS.filter((prog) => {
      if (selectedFocus !== 'all' && prog.focusAreaKey !== selectedFocus) return false;
      if (selectedLevel !== 'Semua' && prog.level !== selectedLevel && prog.level !== 'Semua Level') return false;
      if (shortDurationOnly && prog.durationMin >= 15) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${prog.title} ${prog.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, selectedFocus, selectedLevel, shortDurationOnly]);

  const cycleLevel = () => {
    const order: ('Semua' | 'Pemula' | 'Menengah' | 'Lanjutan')[] = ['Semua', 'Pemula', 'Menengah', 'Lanjutan'];
    setSelectedLevel(order[(order.indexOf(selectedLevel) + 1) % order.length]);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedFocus('all');
    setSelectedLevel('Semua');
    setShortDurationOnly(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      {/* Minimal Header */}
      <section style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="type-h1">Eksplorasi Gerakan</h1>
        <button type="button" className="btn-secondary" onClick={() => setShowCalibModal(true)}>
          <Camera size={16} color="#0D9E81" />
          <span>Uji Kamera</span>
        </button>
      </section>

      {/* Search & Filters */}
      <section style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div
          style={{
            flex: '1 1 260px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            backgroundColor: 'var(--color-surface-muted)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 14px',
            border: '1px solid var(--color-border-subtle)',
          }}
        >
          <Search size={17} color="#8E95A2" />
          <input
            type="text"
            aria-label="Cari gerakan"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari gerakan..."
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: 14,
              color: 'var(--color-text-main)',
            }}
          />
        </div>

        <button
          type="button"
          onClick={cycleLevel}
          className="btn-primary"
          style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', fontSize: 13.5 }}
        >
          <SlidersHorizontal size={15} />
          <span>{selectedLevel}</span>
        </button>

        <button
          type="button"
          onClick={() => setShortDurationOnly((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: 13.5,
            fontWeight: 600,
            backgroundColor: shortDurationOnly ? 'var(--color-primary-soft)' : 'var(--color-surface)',
            color: shortDurationOnly ? 'var(--color-primary)' : 'var(--color-text-main)',
            border: '1px solid var(--color-border-subtle)',
          }}
        >
          <Clock size={15} />
          <span>&lt; 15 mnt</span>
        </button>
      </section>

      {/* Focus Area Chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {FOCUS_AREAS.map((area) => {
          const isSelected = selectedFocus === area.key;
          return (
            <button
              key={area.key}
              type="button"
              onClick={() => setSelectedFocus(selectedFocus === area.key ? 'all' : area.key)}
              className={`chip-focus-area ${isSelected ? 'chip-focus-area--primary' : ''}`}
              style={{
                border: isSelected ? '1px solid var(--color-primary)' : '1px solid transparent',
                padding: '8px 16px',
              }}
            >
              {area.label}
            </button>
          );
        })}
        {(selectedFocus !== 'all' || searchQuery || selectedLevel !== 'Semua' || shortDurationOnly) && (
          <button
            type="button"
            onClick={resetFilters}
            style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-primary)', marginLeft: 6 }}
          >
            Reset
          </button>
        )}
      </div>

      {/* Exercise Cards */}
      {filteredPrograms.length === 0 ? (
        <div style={{ padding: '24px 0' }}>
          <button type="button" className="btn-soft" onClick={resetFilters}>
            Tampilkan Semua
          </button>
        </div>
      ) : (
        <div className="explore-rec-grid">
          {filteredPrograms.map((item) => (
            <article
              key={item.id}
              className="card-surface"
              style={{
                padding: 0,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <PoseCardArt pose={item.poseVisual} />
              <div
                style={{
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15.5, lineHeight: 1.3 }}>
                    {item.title}
                  </h3>
                  <div className="type-meta" style={{ fontSize: 12, marginTop: 3 }}>
                    {item.level} · {item.durationMin} mnt
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onStartExercise(item.exerciseId)}
                  aria-label={`Mulai ${item.title}`}
                  style={{ padding: '9px 11px', borderRadius: 'var(--radius-md)', flexShrink: 0 }}
                >
                  <Play size={14} fill="#FFFFFF" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pemanasan */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 className="type-h2">Pemanasan</h2>
        <div style={{ borderTop: '1px solid var(--color-border-subtle)' }}>
          {WARMUP_ROUTINES.map((item) => (
            <div
              key={item.id}
              className="clean-list-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '14px 0',
              }}
            >
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16 }}>{item.title}</h3>
                <span className="type-meta" style={{ fontSize: 12.5 }}>{item.durationMin} mnt</span>
              </div>
              <button
                type="button"
                className="btn-soft"
                onClick={() => onStartExercise(item.exerciseId)}
                aria-label={`Mulai ${item.title}`}
                style={{ padding: '8px 12px', borderRadius: 'var(--radius-md)' }}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Modal: Real WebRTC Camera Check */}
      {showCalibModal && (
        <div className="modal-scrim" onClick={() => setShowCalibModal(false)}>
          <div className="modal-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 className="type-h2">Uji Kamera {calibResolution && `(${calibResolution})`}</h2>
              <button type="button" onClick={() => setShowCalibModal(false)} aria-label="Tutup">
                <X size={20} color="#6B7280" />
              </button>
            </div>

            <div
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                backgroundColor: '#111827',
                aspectRatio: '16 / 9',
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <video
                ref={calibVideoRef}
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: 'scaleX(-1)',
                  display: calibState === 'ready' ? 'block' : 'none',
                }}
              />
              {calibState === 'checking' && (
                <div style={{ color: '#FFFFFF', fontSize: 14, fontWeight: 600 }}>Menghubungkan...</div>
              )}
              {calibState === 'error' && (
                <div style={{ color: '#FCA5A5', padding: 20, textAlign: 'center', fontSize: 13.5 }}>
                  <CameraOff size={24} style={{ margin: '0 auto 8px', display: 'block' }} />
                  {calibError}
                </div>
              )}
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setShowCalibModal(false);
                onStartExercise('deep-squat');
              }}
            >
              Mulai Analisis CV
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
