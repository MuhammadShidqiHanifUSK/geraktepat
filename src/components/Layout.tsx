import React from 'react';
import {
  CalendarCheck2,
  Compass,
  Video,
  BarChart3,
  Flame,
  Camera,
  Activity,
} from 'lucide-react';

export type NavTab = 'rencana' | 'eksplorasi' | 'kamera' | 'laporan';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  skeletalTrackingEnabled: boolean;
  onToggleSkeletalTracking: () => void;
  totalSessions: number;
  cameraStatusText: string;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: React.ReactNode; showLiveDot?: boolean }[] = [
  { id: 'rencana', label: 'Rencana', shortLabel: 'Rencana', icon: <CalendarCheck2 size={18} /> },
  { id: 'eksplorasi', label: 'Eksplorasi', shortLabel: 'Eksplorasi', icon: <Compass size={18} /> },
  { id: 'kamera', label: 'Kamera CV', shortLabel: 'Kamera', icon: <Video size={18} />, showLiveDot: true },
  { id: 'laporan', label: 'Laporan', shortLabel: 'Laporan', icon: <BarChart3 size={18} /> },
];

const TITLES: Record<NavTab, string> = {
  rencana: 'Rencana Latihan',
  eksplorasi: 'Eksplorasi Gerakan',
  kamera: 'Analisis Kamera CV',
  laporan: 'Laporan & Riwayat',
};

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  skeletalTrackingEnabled,
  onToggleSkeletalTracking,
  totalSessions,
  children,
}) => {
  return (
    <div className="app-shell">
      {/* Desktop Left Sidebar */}
      <aside className="app-sidebar" aria-label="Navigasi Utama">
        <div>
          <button
            type="button"
            onClick={() => onTabChange('rencana')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '4px 8px 24px',
              width: '100%',
              textAlign: 'left',
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-text-on-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Activity size={19} strokeWidth={2.5} />
            </div>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 19,
                letterSpacing: '-0.02em',
                color: 'var(--color-text-main)',
              }}
            >
              GerakTepat
            </span>
          </button>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: isActive ? 'var(--color-primary)' : 'transparent',
                    color: isActive ? 'var(--color-text-on-primary)' : 'var(--color-text-main)',
                    fontWeight: isActive ? 700 : 600,
                    fontSize: 14,
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.showLiveDot && !isActive && <span className="live-pulse-dot" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Minimal Skeletal Overlay Switch */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 12px',
            backgroundColor: 'var(--color-surface-muted)',
            borderRadius: 'var(--radius-md)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13, fontWeight: 600 }}>
            <Camera size={15} color="#0D9E81" />
            Skeletal
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={skeletalTrackingEnabled}
            aria-label="Toggle Garis Skeletal"
            onClick={onToggleSkeletalTracking}
            style={{
              width: 36,
              height: 20,
              borderRadius: 9999,
              backgroundColor: skeletalTrackingEnabled ? 'var(--color-primary)' : '#CBD5E1',
              padding: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: skeletalTrackingEnabled ? 'flex-end' : 'flex-start',
            }}
          >
            <span style={{ width: 16, height: 16, borderRadius: 9999, backgroundColor: '#FFFFFF' }} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="app-main">
        <header className="app-topbar">
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: 18,
              color: 'var(--color-text-main)',
            }}
          >
            {TITLES[activeTab]}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="hide-on-mobile tabular-nums"
              title="Total Sesi"
              style={{
                alignItems: 'center',
                gap: 5,
                backgroundColor: 'var(--color-secondary-soft)',
                color: '#B45309',
                padding: '6px 11px',
                borderRadius: 'var(--radius-full)',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <Flame size={14} color="#FF9500" fill="#FF9500" />
              <span>{totalSessions}</span>
            </div>

            <button
              type="button"
              onClick={() => onTabChange('kamera')}
              aria-label="Buka Kamera CV"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                backgroundColor: 'var(--color-primary-soft)',
                color: 'var(--color-primary)',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              <Video size={14} />
              <span>CV</span>
            </button>

            <div
              title="Raka Pratama"
              style={{
                width: 34,
                height: 34,
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--color-primary)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 12.5,
              }}
            >
              RP
            </div>
          </div>
        </header>

        <main className="app-canvas">{children}</main>
      </div>

      {/* Mobile 4-Tab Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Navigasi Mobile">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
                fontWeight: isActive ? 700 : 600,
                fontSize: 11,
              }}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
