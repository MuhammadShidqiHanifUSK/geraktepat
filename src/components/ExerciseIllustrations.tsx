import React from 'react';
import type { ExerciseItem, PoseVisualType } from '../data/exercises';

interface PoseCardArtProps {
  pose: PoseVisualType;
  compact?: boolean;
}

/**
 * Clean VitalTeal flat-minimalist biomechanical vector artwork for workout cards
 * and exercise discovery banners (replaces broken external image placeholders).
 */
export const PoseCardArt: React.FC<PoseCardArtProps> = ({ pose, compact = false }) => {
  return (
    <svg
      viewBox="0 0 260 150"
      width="100%"
      height={compact ? 72 : 138}
      style={{ display: 'block', borderRadius: compact ? 10 : 0 }}
      aria-hidden="true"
    >
      <rect width="260" height="150" fill="#EFF7F6" />
      {/* Mat line */}
      <line x1="28" y1="126" x2="232" y2="126" stroke="#CBD5E1" strokeWidth="4" strokeLinecap="round" />

      {pose === 'mountain-climber' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 78 122 L 88 76 L 146 84 L 204 120" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 146 84 L 118 104 L 136 122" stroke="#111827" strokeWidth="5" fill="none" />
          <circle cx="72" cy="64" r="10" fill="#111827" />
          {/* Angle Arc */}
          <path d="M 128 82 A 18 18 0 0 1 136 96" stroke="#FF9500" strokeWidth="2.5" fill="none" />
          {[
            [88, 76], [78, 122], [146, 84], [118, 104], [204, 120],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {(pose === 'pushup' || pose === 'plank') && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path
            d={pose === 'plank' ? 'M 80 122 L 88 100 L 96 76 L 154 88 L 210 120' : 'M 86 122 L 88 96 L 96 70 L 154 86 L 210 120'}
            stroke="#0D9E81"
            strokeWidth="5"
            fill="none"
          />
          <circle cx="74" cy="64" r="10" fill="#111827" />
          <line x1="96" y1="70" x2="210" y2="120" stroke="#0D9E81" strokeDasharray="4 4" strokeWidth="1.5" />
          {[
            [96, 74], [88, 98], [154, 87], [210, 120],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'squat' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 136 52 L 116 90 L 152 94 L 142 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 136 56 L 166 72" stroke="#111827" strokeWidth="4.5" fill="none" />
          <circle cx="144" cy="36" r="10" fill="#111827" />
          <path d="M 134 92 A 16 16 0 0 1 146 106" stroke="#FF9500" strokeWidth="2.5" fill="none" />
          {[
            [136, 52], [116, 90], [152, 94], [142, 122],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {(pose === 'lunge' || pose === 'stretch') && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 126 48 L 126 86 L 164 88 L 164 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 126 86 L 94 114 L 78 122" stroke="#111827" strokeWidth="5" fill="none" />
          <path d="M 126 54 L 152 40" stroke="#0D9E81" strokeWidth="4.5" fill="none" />
          <circle cx="126" cy="32" r="10" fill="#111827" />
          {[
            [126, 48], [126, 86], [164, 88], [164, 122], [94, 114],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'glute-bridge' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 74 120 L 132 82 L 172 86 L 188 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <circle cx="58" cy="116" r="10" fill="#111827" />
          {[
            [74, 120], [132, 82], [172, 86], [188, 122],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4.5" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'jumping-jack' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 130 46 L 130 86" stroke="#0D9E81" strokeWidth="5" />
          <path d="M 130 52 L 94 26 M 130 52 L 166 26" stroke="#0D9E81" strokeWidth="4.5" />
          <path d="M 130 86 L 102 122 M 130 86 L 158 122" stroke="#111827" strokeWidth="5" />
          <circle cx="130" cy="30" r="10" fill="#111827" />
          {[
            [130, 52], [94, 26], [166, 26], [130, 86], [102, 122], [158, 122],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'wall-sit' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="86" y="24" width="10" height="102" fill="#CBD5E1" />
          <path d="M 104 54 L 104 92 L 152 92 L 152 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 104 62 L 130 78" stroke="#111827" strokeWidth="4.5" fill="none" />
          <circle cx="108" cy="38" r="10" fill="#111827" />
          {[
            [104, 54], [104, 92], [152, 92], [152, 122],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'side-plank' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 88 122 L 96 76 L 152 94 L 204 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 96 76 L 96 34" stroke="#111827" strokeWidth="4.5" fill="none" />
          <circle cx="76" cy="68" r="10" fill="#111827" />
          {[
            [96, 76], [152, 94], [204, 122],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'tricep-dips' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="64" y="84" width="44" height="42" rx="4" fill="#CBD5E1" />
          <path d="M 104 84 L 100 68 L 122 58 L 126 96 L 166 102 L 172 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <circle cx="124" cy="40" r="10" fill="#111827" />
          {[
            [122, 58], [100, 68], [126, 96], [166, 102],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'superman' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 58 92 L 98 104 L 136 116 L 176 106 L 206 88" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <circle cx="84" cy="92" r="9.5" fill="#111827" />
          {[
            [98, 104], [136, 116], [176, 106],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'calf-raises' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 130 44 L 130 82 L 130 112 L 144 122" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <circle cx="130" cy="28" r="10" fill="#111827" />
          {[
            [130, 44], [130, 82], [130, 112],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'russian-twist' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 102 68 L 128 118 L 166 96 L 194 114" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 102 76 L 144 84" stroke="#111827" strokeWidth="4.5" fill="none" />
          <circle cx="92" cy="52" r="9.5" fill="#111827" />
          {[
            [102, 68], [128, 118], [166, 96],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'bicycle-crunch' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 94 102 L 134 118 L 144 86 L 168 96" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 134 118 L 178 104 L 204 108" stroke="#111827" strokeWidth="4.5" fill="none" />
          <circle cx="78" cy="90" r="9.5" fill="#111827" />
          {[
            [94, 102], [134, 118], [144, 86],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'high-knees' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 128 46 L 128 84 L 128 122" stroke="#111827" strokeWidth="5" fill="none" />
          <path d="M 128 84 L 162 84 L 162 112" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 128 54 L 148 70" stroke="#0D9E81" strokeWidth="4.5" fill="none" />
          <circle cx="128" cy="30" r="10" fill="#111827" />
          {[
            [128, 54], [128, 84], [162, 84],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}

      {pose === 'burpee' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M 130 42 L 130 82 L 130 112" stroke="#0D9E81" strokeWidth="5" fill="none" />
          <path d="M 130 48 L 108 20 M 130 48 L 152 20" stroke="#111827" strokeWidth="4.5" fill="none" />
          <circle cx="130" cy="26" r="9.5" fill="#111827" />
          {[
            [130, 48], [130, 82], [130, 112],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="4" fill="#FFFFFF" stroke="#0D9E81" strokeWidth="2.5" />
          ))}
        </g>
      )}
    </svg>
  );
};

interface AnatomyDiagramProps {
  activeGroups: ExerciseItem['anatomyGroups'];
  exerciseName: string;
}

/**
 * Interactive Front & Back Human Muscle Anatomy SVG for the "Otot Target (Anatomi)" tab.
 */
export const AnatomyDiagram: React.FC<AnatomyDiagramProps> = ({ activeGroups, exerciseName }) => {
  const isActive = (g: ExerciseItem['anatomyGroups'][number]) => activeGroups.includes(g);
  const fillFor = (g: ExerciseItem['anatomyGroups'][number], primaryCheck = false) => {
    if (!isActive(g)) return '#E2E8F0';
    return primaryCheck ? '#0D9E81' : '#5FD3BE';
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 20px',
        minHeight: 380,
        backgroundColor: 'var(--color-surface-muted)',
      }}
    >
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span className="badge-posture-correct">
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: '#0D9E81' }} />
          Otot Penggerak Utama
        </span>
        <span className="floating-cv-pill" style={{ padding: '6px 12px', fontSize: 12 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: '#5FD3BE' }} />
          Otot Stabilizer
        </span>
      </div>

      <div style={{ display: 'flex', gap: 36, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
        {/* Front View */}
        <div style={{ textAlign: 'center' }}>
          <svg viewBox="0 0 180 280" width="156" height="242" role="img" aria-label={`Anatomi Depan ${exerciseName}`}>
            {/* Head */}
            <circle cx="90" cy="28" r="17" fill="#CBD5E1" />
            {/* Neck */}
            <rect x="83" y="45" width="14" height="10" rx="4" fill="#CBD5E1" />
            {/* Shoulders */}
            <ellipse cx="56" cy="68" rx="14" ry="12" fill={fillFor('shoulders', activeGroups[0] === 'shoulders')} />
            <ellipse cx="124" cy="68" rx="14" ry="12" fill={fillFor('shoulders', activeGroups[0] === 'shoulders')} />
            {/* Chest */}
            <path d="M 64 58 Q 90 54 116 58 L 114 88 Q 90 94 66 88 Z" fill={fillFor('chest', activeGroups[0] === 'chest')} />
            {/* Arms */}
            <rect x="42" y="78" width="16" height="58" rx="8" fill={fillFor('arms', activeGroups[0] === 'arms')} />
            <rect x="122" y="78" width="16" height="58" rx="8" fill={fillFor('arms', activeGroups[0] === 'arms')} />
            {/* Abs / Core */}
            <rect x="70" y="92" width="40" height="48" rx="10" fill={fillFor('abs', activeGroups[0] === 'abs')} />
            {/* Core grid lines */}
            <line x1="90" y1="96" x2="90" y2="136" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.6" />
            <line x1="74" y1="108" x2="106" y2="108" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.6" />
            <line x1="74" y1="122" x2="106" y2="122" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.6" />
            {/* Pelvis */}
            <path d="M 68 142 L 112 142 L 106 162 L 74 162 Z" fill="#CBD5E1" />
            {/* Quadriceps */}
            <rect x="66" y="164" width="21" height="52" rx="10" fill={fillFor('quads', activeGroups[0] === 'quads')} />
            <rect x="93" y="164" width="21" height="52" rx="10" fill={fillFor('quads', activeGroups[0] === 'quads')} />
            {/* Calves / Shins */}
            <rect x="69" y="220" width="16" height="44" rx="8" fill={fillFor('calves', activeGroups[0] === 'calves')} />
            <rect x="95" y="220" width="16" height="44" rx="8" fill={fillFor('calves', activeGroups[0] === 'calves')} />
          </svg>
          <div className="type-meta" style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>Tampak Depan</div>
        </div>

        {/* Back View */}
        <div style={{ textAlign: 'center' }}>
          <svg viewBox="0 0 180 280" width="156" height="242" role="img" aria-label={`Anatomi Belakang ${exerciseName}`}>
            <circle cx="90" cy="28" r="17" fill="#CBD5E1" />
            <rect x="83" y="45" width="14" height="10" rx="4" fill="#CBD5E1" />
            <ellipse cx="56" cy="68" rx="14" ry="12" fill={fillFor('shoulders')} />
            <ellipse cx="124" cy="68" rx="14" ry="12" fill={fillFor('shoulders')} />
            {/* Upper & Lower Back */}
            <path d="M 64 58 L 116 58 L 110 134 L 70 134 Z" fill={fillFor('back', activeGroups[0] === 'back')} />
            <line x1="90" y1="62" x2="90" y2="130" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.8" />
            {/* Arms */}
            <rect x="42" y="78" width="16" height="58" rx="8" fill={fillFor('arms')} />
            <rect x="122" y="78" width="16" height="58" rx="8" fill={fillFor('arms')} />
            {/* Glutes */}
            <rect x="66" y="138" width="23" height="28" rx="11" fill={fillFor('glutes', activeGroups[0] === 'glutes')} />
            <rect x="91" y="138" width="23" height="28" rx="11" fill={fillFor('glutes', activeGroups[0] === 'glutes')} />
            {/* Hamstrings */}
            <rect x="67" y="170" width="20" height="46" rx="10" fill={fillFor('quads')} />
            <rect x="93" y="170" width="20" height="46" rx="10" fill={fillFor('quads')} />
            {/* Calves */}
            <rect x="69" y="220" width="16" height="44" rx="8" fill={fillFor('calves', activeGroups[0] === 'calves')} />
            <rect x="95" y="220" width="16" height="44" rx="8" fill={fillFor('calves', activeGroups[0] === 'calves')} />
          </svg>
          <div className="type-meta" style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>Tampak Belakang</div>
        </div>
      </div>
    </div>
  );
};
