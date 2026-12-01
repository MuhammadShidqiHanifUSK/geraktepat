import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import type { NavTab } from './components/Layout';
import { RencanaLatihan } from './pages/RencanaLatihan';
import type { PlanSettings } from './pages/RencanaLatihan';
import { EksplorasiGerakan } from './pages/EksplorasiGerakan';
import { AnalisisKameraCV } from './pages/AnalisisKameraCV';
import { LaporanRiwayat } from './pages/LaporanRiwayat';
import { INITIAL_HISTORY } from './data/exercises';
import type { SessionHistoryItem } from './data/exercises';

const STORAGE_KEY = 'geraktepat_session_history_v2';
const SETTINGS_KEY = 'geraktepat_plan_settings_v1';

const DEFAULT_SETTINGS: PlanSettings = {
  programLevel: 'Pemula',
  dailyGoalMin: 15,
  targetReps: 12,
  restSeconds: 45,
};

function loadInitialHistory(): SessionHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to initial seed data if localStorage unavailable
  }
  return INITIAL_HISTORY;
}

function loadPlanSettings(): PlanSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_SETTINGS;
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('rencana');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('deep-squat');
  const [skeletalTrackingEnabled, setSkeletalTrackingEnabled] = useState<boolean>(true);
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryItem[]>(loadInitialHistory);
  const [planSettings, setPlanSettings] = useState<PlanSettings>(loadPlanSettings);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [sessionHistory]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(planSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [planSettings]);

  const handleStartExercise = (exerciseId: string) => {
    setSelectedExerciseId(exerciseId);
    setActiveTab('kamera');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSession = (newSession: SessionHistoryItem) => {
    setSessionHistory((prev) => [newSession, ...prev]);
  };

  const handleClearHistory = () => {
    setSessionHistory([]);
  };

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      skeletalTrackingEnabled={skeletalTrackingEnabled}
      onToggleSkeletalTracking={() => setSkeletalTrackingEnabled((prev) => !prev)}
      totalSessions={sessionHistory.length}
      cameraStatusText={skeletalTrackingEnabled ? 'Buka Kamera CV' : 'Overlay Off'}
    >
      {activeTab === 'rencana' && (
        <RencanaLatihan
          onStartExercise={handleStartExercise}
          onOpenReports={() => setActiveTab('laporan')}
          history={sessionHistory}
          settings={planSettings}
          onUpdateSettings={setPlanSettings}
        />
      )}

      {activeTab === 'eksplorasi' && (
        <EksplorasiGerakan onStartExercise={handleStartExercise} />
      )}

      {activeTab === 'kamera' && (
        <AnalisisKameraCV
          selectedExerciseId={selectedExerciseId}
          onSelectExerciseId={setSelectedExerciseId}
          skeletalTrackingEnabled={skeletalTrackingEnabled}
          onToggleSkeletalTracking={() => setSkeletalTrackingEnabled((prev) => !prev)}
          preferredTargetReps={planSettings.targetReps}
          onSaveSession={handleSaveSession}
          onExitToPlan={() => setActiveTab('laporan')}
        />
      )}

      {activeTab === 'laporan' && (
        <LaporanRiwayat
          history={sessionHistory}
          onStartNewSession={() => setActiveTab('kamera')}
          onClearHistory={handleClearHistory}
        />
      )}
    </Layout>
  );
}

export default App;
