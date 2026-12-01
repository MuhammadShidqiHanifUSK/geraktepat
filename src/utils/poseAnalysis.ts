import type { ExerciseItem, PostureSeverity } from '../data/exercises';

export interface Landmark2D {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface JointAngleAnnotation {
  landmarkIndex: number;
  label: string;
  angle: number;
  severity: PostureSeverity;
}

export interface RepTrackerState {
  phase: 'neutral' | 'up' | 'down' | 'left' | 'right';
  stableFrames: number;
  reps: number;
  validFrames: number;
  accuracySum: number;
  correctFrames: number;
  warningFrames: number;
  dangerFrames: number;
  baselineHipY: number | null;
}

export function createInitialRepTracker(): RepTrackerState {
  return {
    phase: 'neutral',
    stableFrames: 0,
    reps: 0,
    validFrames: 0,
    accuracySum: 0,
    correctFrames: 0,
    warningFrames: 0,
    dangerFrames: 0,
    baselineHipY: null,
  };
}

export interface RealTimePoseResult {
  bodyVisible: boolean;
  missingPartMessage: string | null;
  primaryAngle: number | null;
  secondaryAngle: number | null;
  primaryMetricName: string;
  secondaryMetricName: string;
  severity: PostureSeverity;
  frameAccuracy: number | null;
  sessionAvgAccuracy: number | null;
  feedbackTitle: string;
  feedbackMessage: string;
  shortBadge: string;
  phaseLabel: string;
  repIncremented: boolean;
  annotations: JointAngleAnnotation[];
  highlightedJoints: Record<number, PostureSeverity>;
}

export const POSE_CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 13], [13, 15],
  [12, 14], [14, 16],
  [11, 23], [12, 24],
  [23, 24],
  [23, 25], [25, 27], [27, 31],
  [24, 26], [26, 28], [28, 32],
];

export function smoothLandmarks(
  prev: Landmark2D[] | null,
  current: Landmark2D[],
  alpha = 0.45
): Landmark2D[] {
  if (!prev || prev.length !== current.length) {
    return current.map((lm) => ({ ...lm }));
  }
  return current.map((lm, i) => ({
    x: prev[i].x + alpha * (lm.x - prev[i].x),
    y: prev[i].y + alpha * (lm.y - prev[i].y),
    z: lm.z !== undefined && prev[i].z !== undefined ? prev[i].z + alpha * (lm.z - prev[i].z) : lm.z,
    visibility: lm.visibility,
  }));
}

export function calculateAngle(a: Landmark2D, b: Landmark2D, c: Landmark2D): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) {
    angle = 360 - angle;
  }
  return Math.round(angle);
}

export function calculateVerticalTilt(top: Landmark2D, bottom: Landmark2D): number {
  const dx = Math.abs(top.x - bottom.x);
  const dy = Math.abs(bottom.y - top.y);
  const radians = Math.atan2(dx, Math.max(dy, 0.0001));
  return Math.round((radians * 180) / Math.PI);
}

function scoreFromRange(value: number, minIdeal: number, maxIdeal: number, maxTolerance = 45): number {
  if (value >= minIdeal && value <= maxIdeal) {
    const mid = (minIdeal + maxIdeal) / 2;
    const halfSpan = Math.max(1, (maxIdeal - minIdeal) / 2);
    const closeness = 1 - Math.abs(value - mid) / halfSpan;
    return Math.round(94 + closeness * 6);
  }
  const dist = value < minIdeal ? minIdeal - value : value - maxIdeal;
  const penalty = Math.min(60, (dist / maxTolerance) * 55);
  return Math.max(35, Math.round(93 - penalty));
}

function avgVisibility(landmarks: Landmark2D[], indices: number[]): number {
  let total = 0;
  for (const idx of indices) {
    total += landmarks[idx]?.visibility ?? 0;
  }
  return total / indices.length;
}

function pickBestSide(landmarks: Landmark2D[]) {
  const leftVis = avgVisibility(landmarks, [11, 13, 15, 23, 25, 27]);
  const rightVis = avgVisibility(landmarks, [12, 14, 16, 24, 26, 28]);
  const useLeft = leftVis >= rightVis;
  return {
    isLeft: useLeft,
    vis: Math.max(leftVis, rightVis),
    shoulderIdx: useLeft ? 11 : 12,
    elbowIdx: useLeft ? 13 : 14,
    wristIdx: useLeft ? 15 : 16,
    hipIdx: useLeft ? 23 : 24,
    kneeIdx: useLeft ? 25 : 26,
    ankleIdx: useLeft ? 27 : 28,
    footIdx: useLeft ? 31 : 32,
  };
}

export function getSemanticColor(severity: PostureSeverity): string {
  if (severity === 'danger') return '#EF4444';
  if (severity === 'warning') return '#FF9500';
  return '#0D9E81';
}

export function analyzeRealPoseFrame(
  landmarks: Landmark2D[] | null,
  exercise: ExerciseItem,
  tracker: RepTrackerState,
  isSessionActive: boolean
): RealTimePoseResult {
  const sessionAvg =
    tracker.validFrames > 0 ? Math.round(tracker.accuracySum / tracker.validFrames) : null;

  if (!landmarks || landmarks.length < 29) {
    return {
      bodyVisible: false,
      missingPartMessage: 'Tubuh belum terlihat. Mundur sekitar 1.5-2 meter dari kamera.',
      primaryAngle: null,
      secondaryAngle: null,
      primaryMetricName: 'Sudut',
      secondaryMetricName: 'Postur',
      severity: 'warning',
      frameAccuracy: null,
      sessionAvgAccuracy: sessionAvg,
      feedbackTitle: 'Menunggu Tubuh',
      feedbackMessage: 'Pastikan seluruh tubuh masuk ke dalam bingkai kamera.',
      shortBadge: 'Menunggu Tubuh',
      phaseLabel: 'SIAGA',
      repIncremented: false,
      annotations: [],
      highlightedJoints: {},
    };
  }

  const side = pickBestSide(landmarks);
  const shoulder = landmarks[side.shoulderIdx];
  const elbow = landmarks[side.elbowIdx];
  const wrist = landmarks[side.wristIdx];
  const hip = landmarks[side.hipIdx];
  const knee = landmarks[side.kneeIdx];
  const ankle = landmarks[side.ankleIdx];

  const upperVis = avgVisibility(landmarks, [side.shoulderIdx, side.elbowIdx, side.wristIdx]);
  const coreVis = avgVisibility(landmarks, [side.shoulderIdx, side.hipIdx]);
  const lowerVis = avgVisibility(landmarks, [side.hipIdx, side.kneeIdx, side.ankleIdx]);

  const needsFullBody =
    exercise.id === 'deep-squat' ||
    exercise.id === 'alternating-lunges' ||
    exercise.id === 'mountain-climber' ||
    exercise.id === 'standard-pushup' ||
    exercise.id === 'forearm-plank' ||
    exercise.id === 'bodyweight-burpee' ||
    exercise.id === 'wall-sit' ||
    exercise.id === 'side-plank' ||
    exercise.id === 'glute-bridge' ||
    exercise.id === 'calf-raises' ||
    exercise.id === 'jumping-jacks';

  const needsArms =
    exercise.id === 'standard-pushup' ||
    exercise.id === 'tricep-dips' ||
    exercise.id === 'forearm-plank';

  if (coreVis < 0.45 || (needsFullBody && lowerVis < 0.35)) {
    const missing =
      lowerVis < 0.35
        ? 'Kaki belum terlihat. Mundur sedikit agar lutut dan pergelangan kaki masuk kamera.'
        : 'Posisikan tubuh di tengah bingkai kamera.';
    return {
      bodyVisible: false,
      missingPartMessage: missing,
      primaryAngle: null,
      secondaryAngle: null,
      primaryMetricName: 'Sudut',
      secondaryMetricName: 'Postur',
      severity: 'warning',
      frameAccuracy: null,
      sessionAvgAccuracy: sessionAvg,
      feedbackTitle: 'Sesuaikan Jarak Kamera',
      feedbackMessage: missing,
      shortBadge: 'Sesuaikan Jarak',
      phaseLabel: 'KALIBRASI',
      repIncremented: false,
      annotations: [],
      highlightedJoints: {},
    };
  }

  if (needsArms && upperVis < 0.4) {
    const msg = 'Lengan dan siku belum terlihat jelas. Arahkan sisi samping tubuh ke kamera.';
    return {
      bodyVisible: false,
      missingPartMessage: msg,
      primaryAngle: null,
      secondaryAngle: null,
      primaryMetricName: 'Siku',
      secondaryMetricName: 'Tubuh',
      severity: 'warning',
      frameAccuracy: null,
      sessionAvgAccuracy: sessionAvg,
      feedbackTitle: 'Siku Belum Terlihat',
      feedbackMessage: msg,
      shortBadge: 'Hadap Samping',
      phaseLabel: 'KALIBRASI',
      repIncremented: false,
      annotations: [],
      highlightedJoints: {},
    };
  }

  const kneeAngle = calculateAngle(hip, knee, ankle);
  const hipAngle = calculateAngle(shoulder, hip, knee);
  const elbowAngle = calculateAngle(shoulder, elbow, wrist);
  const bodyLineAngle = calculateAngle(shoulder, hip, ankle);
  const torsoTilt = calculateVerticalTilt(shoulder, hip);

  const leftHipAngle = calculateAngle(landmarks[11], landmarks[23], landmarks[25]);
  const rightHipAngle = calculateAngle(landmarks[12], landmarks[24], landmarks[26]);
  const leftKneeAngle = calculateAngle(landmarks[23], landmarks[25], landmarks[27]);
  const rightKneeAngle = calculateAngle(landmarks[24], landmarks[26], landmarks[28]);
  const leftShoulderAngle = calculateAngle(landmarks[23], landmarks[11], landmarks[15]);
  const rightShoulderAngle = calculateAngle(landmarks[24], landmarks[12], landmarks[16]);

  let severity: PostureSeverity = 'correct';
  let frameAccuracy = 90;
  let feedbackTitle = 'Postur Optimal';
  let feedbackMessage = exercise.correctBadge;
  let shortBadge = exercise.correctBadge;
  let phaseLabel = 'SIAP';
  let primaryAngle = kneeAngle;
  let secondaryAngle = bodyLineAngle;
  let primaryMetricName = 'Lutut';
  let secondaryMetricName = 'Tubuh';
  let repIncremented = false;
  const annotations: JointAngleAnnotation[] = [];
  const highlightedJoints: Record<number, PostureSeverity> = {};

  // Fixed state machine: resets debounce counter on mid-transition frames to prevent false rep counts
  const updateRepUpDown = (isDown: boolean, isUp: boolean) => {
    if (!isSessionActive) return;
    if (isDown) {
      if (tracker.phase !== 'down') {
        tracker.stableFrames += 1;
        if (tracker.stableFrames >= 3) {
          tracker.phase = 'down';
          tracker.stableFrames = 0;
        }
      } else {
        tracker.stableFrames = 0;
      }
    } else if (isUp) {
      if (tracker.phase === 'down') {
        tracker.stableFrames += 1;
        if (tracker.stableFrames >= 3) {
          tracker.phase = 'up';
          tracker.stableFrames = 0;
          tracker.reps += 1;
          repIncremented = true;
        }
      } else {
        tracker.phase = 'up';
        tracker.stableFrames = 0;
      }
    } else {
      tracker.stableFrames = 0;
    }
  };

  switch (exercise.id) {
    case 'deep-squat': {
      primaryAngle = kneeAngle;
      secondaryAngle = torsoTilt;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Dada';

      const isDown = kneeAngle <= 108;
      const isUp = kneeAngle >= 152;
      updateRepUpDown(isDown, isUp);

      if (isUp) {
        phaseLabel = 'BERDIRI';
        frameAccuracy = scoreFromRange(torsoTilt, 0, 22, 35);
        if (torsoTilt > 28) {
          severity = 'warning';
          feedbackTitle = 'Tegakkan Punggung';
          feedbackMessage = `Kemiringan dada ${torsoTilt}°. Pandangan lurus ke depan sebelum turun.`;
          shortBadge = 'Tegakkan Dada';
        } else {
          severity = 'correct';
          feedbackTitle = 'Siap Squat';
          feedbackMessage = 'Dorong pinggul ke belakang hingga lutut sekitar 90°.';
          shortBadge = 'Siap Turun';
        }
      } else if (isDown) {
        phaseLabel = 'FASE BAWAH';
        const depthScore = scoreFromRange(kneeAngle, 78, 102, 40);
        const torsoScore = scoreFromRange(torsoTilt, 10, 42, 35);
        frameAccuracy = Math.round(depthScore * 0.65 + torsoScore * 0.35);

        if (kneeAngle < 62) {
          severity = 'danger';
          feedbackTitle = 'Lutut Terlalu Dalam';
          feedbackMessage = `Sudut lutut ${kneeAngle}°. Jaga kontrol panggul agar sendi aman.`;
          shortBadge = `Lutut ${kneeAngle}°`;
          highlightedJoints[side.kneeIdx] = 'danger';
        } else if (torsoTilt > 48) {
          severity = 'warning';
          feedbackTitle = 'Dada Terlalu Condong';
          feedbackMessage = `Kemiringan dada ${torsoTilt}°. Angkat dada dan tumpu di tumit.`;
          shortBadge = 'Angkat Dada';
          highlightedJoints[side.shoulderIdx] = 'warning';
          highlightedJoints[side.hipIdx] = 'warning';
        } else {
          severity = 'correct';
          feedbackTitle = 'Kedalaman Squat Pas';
          feedbackMessage = `Sudut lutut ${kneeAngle}° sudah pas (80°-105°). Dorong naik lewat tumit.`;
          shortBadge = `Optimal ${kneeAngle}°`;
        }
      } else {
        phaseLabel = 'TURUN';
        const torsoScore = scoreFromRange(torsoTilt, 8, 42, 35);
        frameAccuracy = Math.round(scoreFromRange(kneeAngle, 85, 115, 55) * 0.5 + torsoScore * 0.5);
        if (torsoTilt > 48) {
          severity = 'warning';
          feedbackTitle = 'Jaga Dada Tegak';
          feedbackMessage = `Dada miring ${torsoTilt}°. Jangan membungkuk saat turun.`;
          shortBadge = 'Jangan Bungkuk';
          highlightedJoints[side.shoulderIdx] = 'warning';
        } else {
          severity = 'correct';
          feedbackTitle = 'Turunkan Pinggul';
          feedbackMessage = `Lutut ${kneeAngle}°. Turun sedikit lagi mendekati 90°.`;
          shortBadge = `Lutut ${kneeAngle}°`;
        }
      }

      annotations.push(
        { landmarkIndex: side.kneeIdx, label: `Lutut ${kneeAngle}°`, angle: kneeAngle, severity: highlightedJoints[side.kneeIdx] ?? severity },
        { landmarkIndex: side.hipIdx, label: `Pinggul ${hipAngle}°`, angle: hipAngle, severity: highlightedJoints[side.hipIdx] ?? severity }
      );
      break;
    }

    case 'standard-pushup': {
      primaryAngle = elbowAngle;
      secondaryAngle = bodyLineAngle;
      primaryMetricName = 'Siku';
      secondaryMetricName = 'Tubuh';

      const isDown = elbowAngle <= 102;
      const isUp = elbowAngle >= 148;
      updateRepUpDown(isDown, isUp);

      const lineScore = scoreFromRange(bodyLineAngle, 165, 180, 35);
      const elbowScore = isDown ? scoreFromRange(elbowAngle, 78, 98, 40) : scoreFromRange(elbowAngle, 145, 180, 45);
      frameAccuracy = Math.round(lineScore * 0.6 + elbowScore * 0.4);

      if (bodyLineAngle < 148) {
        severity = 'danger';
        feedbackTitle = 'Pinggul Melorot';
        feedbackMessage = `Garis tubuh baru ${bodyLineAngle}° (target 170°-180°). Kencangkan perut agar pinggul tidak turun.`;
        shortBadge = `Pinggul ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'danger';
      } else if (bodyLineAngle < 164) {
        severity = 'warning';
        feedbackTitle = 'Luruskan Pinggul';
        feedbackMessage = `Garis tubuh ${bodyLineAngle}°. Sejajarkan bahu, pinggul, dan kaki.`;
        shortBadge = `Koreksi ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'warning';
      } else if (isDown) {
        phaseLabel = 'FASE BAWAH';
        severity = 'correct';
        feedbackTitle = 'Sudut Siku Pas';
        feedbackMessage = `Siku ${elbowAngle}° dan tubuh lurus ${bodyLineAngle}°. Dorong naik.`;
        shortBadge = `Siku ${elbowAngle}°`;
      } else if (isUp) {
        phaseLabel = 'FASE ATAS';
        severity = 'correct';
        feedbackTitle = 'Plank Push-Up Stabil';
        feedbackMessage = `Tubuh lurus ${bodyLineAngle}°. Turunkan dada sampai siku 90°.`;
        shortBadge = 'Tubuh Lurus';
      } else {
        phaseLabel = 'TRANSISI';
        severity = 'correct';
        feedbackTitle = 'Kontrol Tempo';
        feedbackMessage = `Siku ${elbowAngle}°. Turunkan hingga sekitar 90°.`;
        shortBadge = `Siku ${elbowAngle}°`;
      }

      annotations.push(
        { landmarkIndex: side.elbowIdx, label: `Siku ${elbowAngle}°`, angle: elbowAngle, severity },
        { landmarkIndex: side.hipIdx, label: `Tubuh ${bodyLineAngle}°`, angle: bodyLineAngle, severity: highlightedJoints[side.hipIdx] ?? severity }
      );
      break;
    }

    case 'forearm-plank': {
      primaryAngle = bodyLineAngle;
      secondaryAngle = elbowAngle;
      primaryMetricName = 'Lumbal';
      secondaryMetricName = 'Siku';
      phaseLabel = 'TAHAN PLANK';

      const lineScore = scoreFromRange(bodyLineAngle, 168, 180, 35);
      const elbowScore = scoreFromRange(elbowAngle, 78, 105, 40);
      frameAccuracy = Math.round(lineScore * 0.72 + elbowScore * 0.28);

      if (bodyLineAngle < 150) {
        severity = 'danger';
        feedbackTitle = 'Punggung Melengkung';
        feedbackMessage = `Garis tubuh ${bodyLineAngle}°. Luruskan pinggul sejajar bahu dan tumit.`;
        shortBadge = `Lumbal ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'danger';
      } else if (bodyLineAngle < 166) {
        severity = 'warning';
        feedbackTitle = 'Luruskan Panggul';
        feedbackMessage = `Garis tubuh ${bodyLineAngle}°. Tarik perut ke dalam menuju 180°.`;
        shortBadge = `Panggul ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'warning';
      } else if (elbowAngle > 118 || elbowAngle < 65) {
        severity = 'warning';
        feedbackTitle = 'Atur Siku 90°';
        feedbackMessage = `Sudut siku ${elbowAngle}°. Posisikan bahu tepat di atas siku.`;
        shortBadge = `Siku ${elbowAngle}°`;
        highlightedJoints[side.elbowIdx] = 'warning';
      } else {
        severity = 'correct';
        feedbackTitle = 'Plank Stabil';
        feedbackMessage = `Tulang belakang lurus ${bodyLineAngle}° dan siku ${elbowAngle}°.`;
        shortBadge = `Lurus ${bodyLineAngle}°`;
      }

      annotations.push(
        { landmarkIndex: side.hipIdx, label: `Lumbal ${bodyLineAngle}°`, angle: bodyLineAngle, severity: highlightedJoints[side.hipIdx] ?? severity },
        { landmarkIndex: side.elbowIdx, label: `Siku ${elbowAngle}°`, angle: elbowAngle, severity: highlightedJoints[side.elbowIdx] ?? severity }
      );
      break;
    }

    case 'mountain-climber': {
      const minHipFlex = Math.min(leftHipAngle, rightHipAngle);
      const leftDriving = leftHipAngle < 112 && leftHipAngle < rightHipAngle - 8;
      const rightDriving = rightHipAngle < 112 && rightHipAngle < leftHipAngle - 8;

      primaryAngle = minHipFlex;
      secondaryAngle = bodyLineAngle;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Pinggul';

      if (isSessionActive) {
        if (leftDriving && tracker.phase !== 'left') {
          tracker.stableFrames += 1;
          if (tracker.stableFrames >= 2) {
            tracker.phase = 'left';
            tracker.stableFrames = 0;
            tracker.reps += 1;
            repIncremented = true;
          }
        } else if (rightDriving && tracker.phase !== 'right') {
          tracker.stableFrames += 1;
          if (tracker.stableFrames >= 2) {
            tracker.phase = 'right';
            tracker.stableFrames = 0;
            tracker.reps += 1;
            repIncremented = true;
          }
        } else {
          tracker.stableFrames = 0;
        }
      }

      const hipStability = scoreFromRange(bodyLineAngle, 158, 180, 40);
      const kneeDriveScore = minHipFlex < 115 ? scoreFromRange(minHipFlex, 70, 102, 35) : 88;
      frameAccuracy = Math.round(hipStability * 0.6 + kneeDriveScore * 0.4);

      if (bodyLineAngle < 142) {
        severity = 'danger';
        feedbackTitle = 'Pinggul Terlalu Tinggi';
        feedbackMessage = `Sudut tubuh ${bodyLineAngle}°. Turunkan pinggul sejajar bahu.`;
        shortBadge = `Pinggul ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'danger';
      } else if (bodyLineAngle < 156) {
        severity = 'warning';
        feedbackTitle = 'Turunkan Sedikit Pinggul';
        feedbackMessage = `Sudut panggul ${bodyLineAngle}°. Jaga punggung tetap datar.`;
        shortBadge = `Pinggul ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'warning';
      } else if (leftDriving || rightDriving) {
        phaseLabel = leftDriving ? 'KAKI KIRI' : 'KAKI KANAN';
        severity = 'correct';
        feedbackTitle = 'Tarikan Lutut Pas';
        feedbackMessage = `Fleksi ${minHipFlex}° dengan punggung stabil ${bodyLineAngle}°.`;
        shortBadge = `Lutut ${minHipFlex}°`;
      } else {
        phaseLabel = 'SIAP TARIK';
        severity = 'correct';
        feedbackTitle = 'Posisi Plank Stabil';
        feedbackMessage = 'Tarik lutut kiri dan kanan bergantian ke arah dada.';
        shortBadge = 'Punggung Lurus';
      }

      annotations.push(
        { landmarkIndex: side.hipIdx, label: `Pinggul ${bodyLineAngle}°`, angle: bodyLineAngle, severity: highlightedJoints[side.hipIdx] ?? severity },
        { landmarkIndex: side.kneeIdx, label: `Fleksi ${minHipFlex}°`, angle: minHipFlex, severity }
      );
      break;
    }

    case 'alternating-lunges': {
      const minKnee = Math.min(leftKneeAngle, rightKneeAngle);
      primaryAngle = minKnee;
      secondaryAngle = torsoTilt;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Torso';

      const isDown = minKnee <= 108;
      const isUp = leftKneeAngle >= 148 && rightKneeAngle >= 148;
      updateRepUpDown(isDown, isUp);

      const kneeScore = isDown ? scoreFromRange(minKnee, 82, 102, 35) : 92;
      const torsoScore = scoreFromRange(torsoTilt, 0, 18, 30);
      frameAccuracy = Math.round(kneeScore * 0.6 + torsoScore * 0.4);

      if (torsoTilt > 26) {
        severity = 'warning';
        feedbackTitle = 'Tegakkan Badan';
        feedbackMessage = `Kemiringan badan ${torsoTilt}°. Jaga bahu lurus di atas pinggul.`;
        shortBadge = 'Tegakkan Badan';
        highlightedJoints[side.shoulderIdx] = 'warning';
      } else if (isDown) {
        phaseLabel = 'LUNGE 90°';
        severity = 'correct';
        feedbackTitle = 'Kedalaman Lunge Pas';
        feedbackMessage = `Sudut lutut ${minKnee}° dan badan tegak. Dorong naik.`;
        shortBadge = `Lutut ${minKnee}°`;
      } else {
        phaseLabel = 'MELANGKAH';
        severity = 'correct';
        feedbackTitle = 'Posisi Seimbang';
        feedbackMessage = 'Langkahkan kaki dan turunkan lutut hingga 90°.';
        shortBadge = 'Seimbang';
      }

      annotations.push({ landmarkIndex: side.kneeIdx, label: `Lutut ${minKnee}°`, angle: minKnee, severity });
      break;
    }

    case 'glute-bridge': {
      primaryAngle = hipAngle;
      secondaryAngle = kneeAngle;
      primaryMetricName = 'Panggul';
      secondaryMetricName = 'Lutut';

      const isUp = hipAngle >= 162;
      const isDown = hipAngle <= 135;
      if (isSessionActive) {
        if (isUp) {
          if (tracker.phase !== 'up') {
            tracker.stableFrames += 1;
            if (tracker.stableFrames >= 3) {
              tracker.phase = 'up';
              tracker.stableFrames = 0;
            }
          } else {
            tracker.stableFrames = 0;
          }
        } else if (isDown) {
          if (tracker.phase === 'up') {
            tracker.stableFrames += 1;
            if (tracker.stableFrames >= 3) {
              tracker.phase = 'down';
              tracker.stableFrames = 0;
              tracker.reps += 1;
              repIncremented = true;
            }
          } else {
            tracker.phase = 'down';
            tracker.stableFrames = 0;
          }
        } else {
          tracker.stableFrames = 0;
        }
      }

      frameAccuracy = isUp ? scoreFromRange(hipAngle, 165, 180, 30) : scoreFromRange(kneeAngle, 75, 110, 40);
      if (isUp) {
        phaseLabel = 'PUNCAK';
        severity = 'correct';
        feedbackTitle = 'Ekstensi Panggul Pas';
        feedbackMessage = `Sudut panggul ${hipAngle}°. Tahan sebentar lalu turun perlahan.`;
        shortBadge = `Panggul ${hipAngle}°`;
      } else {
        phaseLabel = 'ANGKAT';
        severity = 'correct';
        feedbackTitle = 'Angkat Panggul';
        feedbackMessage = `Sudut panggul ${hipAngle}°. Tekan tumit dan angkat pinggul hingga lurus.`;
        shortBadge = `Panggul ${hipAngle}°`;
      }

      annotations.push({ landmarkIndex: side.hipIdx, label: `Panggul ${hipAngle}°`, angle: hipAngle, severity });
      break;
    }

    case 'jumping-jacks': {
      const avgArmAngle = Math.round((leftShoulderAngle + rightShoulderAngle) / 2);
      const shoulderWidth = Math.max(0.05, Math.abs(landmarks[11].x - landmarks[12].x));
      const ankleSpreadRatio = Number((Math.abs(landmarks[27].x - landmarks[28].x) / shoulderWidth).toFixed(2));

      primaryAngle = avgArmAngle;
      secondaryAngle = Math.round(ankleSpreadRatio * 100);
      primaryMetricName = 'Lengan';
      secondaryMetricName = 'Buka Kaki';

      const armsUp = avgArmAngle >= 132;
      const armsDown = avgArmAngle <= 55;
      updateRepUpDown(armsUp, armsDown);

      frameAccuracy = armsUp
        ? scoreFromRange(avgArmAngle, 145, 178, 45)
        : scoreFromRange(avgArmAngle, 10, 50, 45);

      if (ankleSpreadRatio > 1.25 && avgArmAngle < 115) {
        severity = 'warning';
        feedbackTitle = 'Angkat Lengan Penuh';
        feedbackMessage = `Lengan baru ${avgArmAngle}°. Ayunkan kedua tangan sampai atas kepala.`;
        shortBadge = `Lengan ${avgArmAngle}°`;
        highlightedJoints[11] = 'warning';
        highlightedJoints[12] = 'warning';
      } else if (armsUp) {
        phaseLabel = 'BUKA PENUH';
        severity = 'correct';
        feedbackTitle = 'Rentang Bahu Pas';
        feedbackMessage = `Elevasi lengan ${avgArmAngle}° sinkron dengan kaki.`;
        shortBadge = `Bahu ${avgArmAngle}°`;
      } else {
        phaseLabel = 'TUTUP';
        severity = 'correct';
        feedbackTitle = 'Ritme Terkontrol';
        feedbackMessage = 'Lompat buka kaki sambil ayun kedua lengan ke atas.';
        shortBadge = 'Siap Lompat';
      }

      annotations.push({ landmarkIndex: side.shoulderIdx, label: `Lengan ${avgArmAngle}°`, angle: avgArmAngle, severity });
      break;
    }

    case 'high-knees':
    case 'bicycle-crunch': {
      const minFlex = Math.min(leftHipAngle, rightHipAngle);
      const leftHigh = leftHipAngle < 105 && leftHipAngle < rightHipAngle - 8;
      const rightHigh = rightHipAngle < 105 && rightHipAngle < leftHipAngle - 8;

      primaryAngle = minFlex;
      secondaryAngle = torsoTilt;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Torso';

      if (isSessionActive) {
        if (leftHigh && tracker.phase !== 'left') {
          tracker.stableFrames += 1;
          if (tracker.stableFrames >= 2) {
            tracker.phase = 'left';
            tracker.stableFrames = 0;
            tracker.reps += 1;
            repIncremented = true;
          }
        } else if (rightHigh && tracker.phase !== 'right') {
          tracker.stableFrames += 1;
          if (tracker.stableFrames >= 2) {
            tracker.phase = 'right';
            tracker.stableFrames = 0;
            tracker.reps += 1;
            repIncremented = true;
          }
        } else {
          tracker.stableFrames = 0;
        }
      }

      frameAccuracy = minFlex < 115 ? scoreFromRange(minFlex, 72, 102, 40) : 85;
      if (exercise.id === 'high-knees' && torsoTilt > 24) {
        severity = 'warning';
        feedbackTitle = 'Tegakkan Badan';
        feedbackMessage = `Badan miring ${torsoTilt}°. Jangan condong ke belakang.`;
        shortBadge = 'Tegakkan Badan';
      } else if (leftHigh || rightHigh) {
        phaseLabel = leftHigh ? 'LUTUT KIRI' : 'LUTUT KANAN';
        severity = 'correct';
        feedbackTitle = 'Elevasi Lutut Pas';
        feedbackMessage = `Fleksi lutut ${minFlex}° setinggi pinggul.`;
        shortBadge = `Lutut ${minFlex}°`;
      } else {
        phaseLabel = 'ANGKAT LUTUT';
        severity = 'correct';
        feedbackTitle = 'Siap Gerak';
        feedbackMessage = 'Angkat lutut kiri dan kanan bergantian mendekati 90°.';
        shortBadge = `Fleksi ${minFlex}°`;
      }

      annotations.push({ landmarkIndex: side.hipIdx, label: `Fleksi ${minFlex}°`, angle: minFlex, severity });
      break;
    }

    case 'wall-sit': {
      primaryAngle = kneeAngle;
      secondaryAngle = torsoTilt;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Punggung';
      phaseLabel = 'TAHAN 90°';

      const kneeScore = scoreFromRange(kneeAngle, 82, 102, 40);
      const backScore = scoreFromRange(torsoTilt, 0, 16, 30);
      frameAccuracy = Math.round(kneeScore * 0.7 + backScore * 0.3);

      if (kneeAngle > 115) {
        severity = 'warning';
        feedbackTitle = 'Turunkan Pinggul';
        feedbackMessage = `Lutut ${kneeAngle}°. Turunkan sampai paha sejajar lantai (90°).`;
        shortBadge = `Lutut ${kneeAngle}°`;
        highlightedJoints[side.kneeIdx] = 'warning';
      } else if (kneeAngle < 70) {
        severity = 'danger';
        feedbackTitle = 'Terlalu Rendah';
        feedbackMessage = `Lutut ${kneeAngle}°. Naikkan sedikit ke 90°.`;
        shortBadge = `Lutut ${kneeAngle}°`;
        highlightedJoints[side.kneeIdx] = 'danger';
      } else {
        severity = 'correct';
        feedbackTitle = 'Wall Sit 90° Pas';
        feedbackMessage = `Sudut lutut ${kneeAngle}° stabil. Tahan posisi.`;
        shortBadge = `Lutut ${kneeAngle}° Pas`;
      }
      annotations.push({ landmarkIndex: side.kneeIdx, label: `Lutut ${kneeAngle}°`, angle: kneeAngle, severity });
      break;
    }

    case 'side-plank': {
      primaryAngle = bodyLineAngle;
      secondaryAngle = elbowAngle;
      primaryMetricName = 'Garis Tubuh';
      secondaryMetricName = 'Siku';
      phaseLabel = 'TAHAN SAMPING';

      frameAccuracy = scoreFromRange(bodyLineAngle, 166, 180, 35);
      if (bodyLineAngle < 152) {
        severity = 'danger';
        feedbackTitle = 'Pinggul Turun';
        feedbackMessage = `Garis tubuh ${bodyLineAngle}°. Angkat pinggul sejajar bahu.`;
        shortBadge = `Pinggul ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'danger';
      } else if (bodyLineAngle < 166) {
        severity = 'warning';
        feedbackTitle = 'Angkat Pinggul';
        feedbackMessage = `Garis tubuh ${bodyLineAngle}°. Dorong pinggul naik menuju 180°.`;
        shortBadge = `Pinggul ${bodyLineAngle}°`;
        highlightedJoints[side.hipIdx] = 'warning';
      } else {
        severity = 'correct';
        feedbackTitle = 'Side Plank Lurus';
        feedbackMessage = `Garis tubuh ${bodyLineAngle}° lurus dan stabil.`;
        shortBadge = `Lurus ${bodyLineAngle}°`;
      }
      annotations.push({ landmarkIndex: side.hipIdx, label: `Tubuh ${bodyLineAngle}°`, angle: bodyLineAngle, severity });
      break;
    }

    case 'tricep-dips': {
      primaryAngle = elbowAngle;
      secondaryAngle = hipAngle;
      primaryMetricName = 'Siku';
      secondaryMetricName = 'Pinggul';

      const isDown = elbowAngle <= 102;
      const isUp = elbowAngle >= 148;
      updateRepUpDown(isDown, isUp);

      frameAccuracy = isDown ? scoreFromRange(elbowAngle, 80, 100, 35) : scoreFromRange(elbowAngle, 145, 180, 45);
      if (elbowAngle < 65) {
        severity = 'danger';
        feedbackTitle = 'Terlalu Dalam';
        feedbackMessage = `Siku ${elbowAngle}°. Cukup tekuk sampai 90° agar bahu aman.`;
        shortBadge = `Siku ${elbowAngle}°`;
        highlightedJoints[side.elbowIdx] = 'danger';
      } else if (isDown) {
        phaseLabel = 'FASE BAWAH';
        severity = 'correct';
        feedbackTitle = 'Siku 90° Pas';
        feedbackMessage = `Sudut siku ${elbowAngle}°. Dorong naik kembali.`;
        shortBadge = `Siku ${elbowAngle}°`;
      } else {
        phaseLabel = 'FASE ATAS';
        severity = 'correct';
        feedbackTitle = 'Turun Perlahan';
        feedbackMessage = `Siku ${elbowAngle}°. Tekuk siku ke belakang hingga 90°.`;
        shortBadge = `Siku ${elbowAngle}°`;
      }
      annotations.push({ landmarkIndex: side.elbowIdx, label: `Siku ${elbowAngle}°`, angle: elbowAngle, severity });
      break;
    }

    case 'superman-hold': {
      primaryAngle = bodyLineAngle;
      secondaryAngle = hipAngle;
      primaryMetricName = 'Ekstensi';
      secondaryMetricName = 'Pinggul';

      const isUp = bodyLineAngle <= 165;
      const isDown = bodyLineAngle >= 174;
      if (isSessionActive) {
        if (isUp) {
          if (tracker.phase !== 'up') {
            tracker.stableFrames += 1;
            if (tracker.stableFrames >= 3) {
              tracker.phase = 'up';
              tracker.stableFrames = 0;
            }
          } else {
            tracker.stableFrames = 0;
          }
        } else if (isDown) {
          if (tracker.phase === 'up') {
            tracker.stableFrames += 1;
            if (tracker.stableFrames >= 3) {
              tracker.phase = 'down';
              tracker.stableFrames = 0;
              tracker.reps += 1;
              repIncremented = true;
            }
          } else {
            tracker.phase = 'down';
            tracker.stableFrames = 0;
          }
        } else {
          tracker.stableFrames = 0;
        }
      }

      frameAccuracy = isUp ? scoreFromRange(bodyLineAngle, 142, 166, 35) : 90;
      phaseLabel = isUp ? 'PUNCAK' : 'RILEKS';
      severity = 'correct';
      feedbackTitle = isUp ? 'Ekstensi Pas' : 'Siap Angkat';
      feedbackMessage = isUp ? `Ekstensi ${bodyLineAngle}°. Tahan sebentar lalu turun.` : 'Angkat dada dan paha perlahan.';
      shortBadge = `Ekstensi ${bodyLineAngle}°`;
      annotations.push({ landmarkIndex: side.hipIdx, label: `Punggung ${bodyLineAngle}°`, angle: bodyLineAngle, severity });
      break;
    }

    case 'calf-raises': {
      // Relative body-height calibration instead of hardcoded screen Y=0.5!
      const bodySpan = Math.max(0.15, Math.abs(ankle.y - shoulder.y));
      if (tracker.baselineHipY === null || hip.y > tracker.baselineHipY) {
        // Track natural flat-footed standing hip level smoothly
        tracker.baselineHipY =
          tracker.baselineHipY === null ? hip.y : tracker.baselineHipY * 0.92 + hip.y * 0.08;
      }

      const liftRatio = ((tracker.baselineHipY - hip.y) / bodySpan) * 100;
      const liftPct = Math.max(0, Math.round(liftRatio));

      primaryAngle = kneeAngle;
      secondaryAngle = liftPct;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Naik (%)';

      const isRaised = liftRatio >= 4.2 && kneeAngle >= 162;
      const isLowered = liftRatio <= 1.6;
      updateRepUpDown(isRaised, isLowered);

      frameAccuracy = scoreFromRange(kneeAngle, 168, 180, 30);
      if (kneeAngle < 158) {
        severity = 'warning';
        feedbackTitle = 'Luruskan Lutut';
        feedbackMessage = `Lutut ${kneeAngle}°. Jaga kaki tetap lurus saat jinjit.`;
        shortBadge = 'Luruskan Lutut';
        highlightedJoints[side.kneeIdx] = 'warning';
      } else {
        phaseLabel = isRaised ? 'JINJIT PUNCAK' : 'BERDIRI';
        severity = 'correct';
        feedbackTitle = isRaised ? 'Jinjit Optimal' : 'Siap Jinjit';
        feedbackMessage = 'Angkat kedua tumit setinggi mungkin lalu turun perlahan.';
        shortBadge = isRaised ? 'Jinjit Penuh' : `Lutut ${kneeAngle}°`;
      }
      annotations.push({ landmarkIndex: side.ankleIdx, label: `Lutut ${kneeAngle}°`, angle: kneeAngle, severity });
      break;
    }

    case 'russian-twist': {
      // Bilateral wrist center relative to hip center normalized by shoulder width
      const shoulderWidth = Math.max(0.06, Math.abs(landmarks[11].x - landmarks[12].x));
      const handsCenterX = (landmarks[15].x + landmarks[16].x) / 2;
      const hipsCenterX = (landmarks[23].x + landmarks[24].x) / 2;
      const normOffset = (handsCenterX - hipsCenterX) / shoulderWidth;

      primaryAngle = hipAngle;
      secondaryAngle = torsoTilt;
      primaryMetricName = 'V-Sit';
      secondaryMetricName = 'Condong';

      const twistedLeft = normOffset < -0.35;
      const twistedRight = normOffset > 0.35;
      if (isSessionActive) {
        if (twistedLeft && tracker.phase !== 'left') {
          tracker.stableFrames += 1;
          if (tracker.stableFrames >= 2) {
            tracker.phase = 'left';
            tracker.stableFrames = 0;
            tracker.reps += 1;
            repIncremented = true;
          }
        } else if (twistedRight && tracker.phase !== 'right') {
          tracker.stableFrames += 1;
          if (tracker.stableFrames >= 2) {
            tracker.phase = 'right';
            tracker.stableFrames = 0;
            tracker.reps += 1;
            repIncremented = true;
          }
        } else {
          tracker.stableFrames = 0;
        }
      }

      frameAccuracy = scoreFromRange(hipAngle, 85, 132, 40);
      if (hipAngle < 75) {
        severity = 'warning';
        feedbackTitle = 'Condongkan Badan';
        feedbackMessage = `Sudut pinggul ${hipAngle}°. Buka dada sekitar 45°.`;
        shortBadge = `V-Sit ${hipAngle}°`;
        highlightedJoints[side.hipIdx] = 'warning';
      } else {
        phaseLabel = twistedLeft ? 'PUTAR KIRI' : twistedRight ? 'PUTAR KANAN' : 'V-SIT';
        severity = 'correct';
        feedbackTitle = 'V-Sit Stabil';
        feedbackMessage = `Sudut V-sit ${hipAngle}°. Putar tangan ke kiri dan kanan.`;
        shortBadge = `V-Sit ${hipAngle}°`;
      }
      annotations.push({ landmarkIndex: side.hipIdx, label: `V-Sit ${hipAngle}°`, angle: hipAngle, severity });
      break;
    }

    default: {
      primaryAngle = kneeAngle;
      secondaryAngle = bodyLineAngle;
      primaryMetricName = 'Lutut';
      secondaryMetricName = 'Garis Tubuh';
      const isDown = kneeAngle <= 105 || shoulder.y > 0.55;
      const isUp = kneeAngle >= 152 && shoulder.y < 0.42;
      updateRepUpDown(isDown, isUp);
      frameAccuracy = scoreFromRange(bodyLineAngle, 155, 180, 45);
      phaseLabel = isDown ? 'FASE PLANK' : 'BERDIRI';
      severity = bodyLineAngle < 145 && isDown ? 'warning' : 'correct';
      feedbackTitle = severity === 'warning' ? 'Kunci Core Saat Plank' : 'Transisi Stabil';
      feedbackMessage =
        severity === 'warning'
          ? `Garis tubuh ${bodyLineAngle}°. Tahan pinggul saat melompat ke belakang.`
          : `Sudut lutut ${kneeAngle}°. Lanjutkan transisi burpee.`;
      shortBadge = severity === 'warning' ? 'Kunci Core' : 'Transisi Stabil';
      annotations.push({ landmarkIndex: side.kneeIdx, label: `Lutut ${kneeAngle}°`, angle: kneeAngle, severity });
      break;
    }
  }

  if (isSessionActive) {
    tracker.validFrames += 1;
    tracker.accuracySum += frameAccuracy;
    if (severity === 'correct') tracker.correctFrames += 1;
    else if (severity === 'warning') tracker.warningFrames += 1;
    else tracker.dangerFrames += 1;
  }

  const updatedSessionAvg =
    tracker.validFrames > 0 ? Math.round(tracker.accuracySum / tracker.validFrames) : frameAccuracy;

  return {
    bodyVisible: true,
    missingPartMessage: null,
    primaryAngle,
    secondaryAngle,
    primaryMetricName,
    secondaryMetricName,
    severity,
    frameAccuracy,
    sessionAvgAccuracy: updatedSessionAvg,
    feedbackTitle,
    feedbackMessage,
    shortBadge,
    phaseLabel,
    repIncremented,
    annotations,
    highlightedJoints,
  };
}
