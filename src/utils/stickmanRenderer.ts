import type { PoseVisualType } from '../data/exercises';

interface Pt {
  x: number;
  y: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawLimb(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, color: string, width = 7) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function drawJoint(ctx: CanvasRenderingContext2D, p: Pt, color = '#0D9E81', radius = 5.5) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawHead(ctx: CanvasRenderingContext2D, p: Pt, radius = 17) {
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#111827';
  ctx.fill();
}

/**
 * Renders an exercise-specific animated 2D biomechanical stickman on a 760x420 canvas.
 * Each of the 16 exercises has its own accurate kinematics, limbs, props (wall/bench/mat),
 * and joint markers.
 */
export function drawExerciseStickman(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  poseType: PoseVisualType,
  phase: number,
  idealAngleLabel: string
) {
  // Flat clean backdrop
  ctx.fillStyle = '#F3F5F8';
  ctx.fillRect(0, 0, w, h);

  const floorY = 342;
  const t = Math.sin(phase) * 0.5 + 0.5; // Smooth 0..1 oscillation
  const tAlt = Math.sin(phase); // -1..1 for alternating left/right

  // Floor / Mat line
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(110, floorY);
  ctx.lineTo(w - 110, floorY);
  ctx.stroke();

  const teal = '#0D9E81';
  const dark = '#111827';
  const backLimb = '#64748B';

  switch (poseType) {
    case 'squat': {
      // Standing -> Deep 90-deg Squat with arms forward for balance
      const head: Pt = { x: lerp(382, 396, t), y: lerp(102, 166, t) };
      const sh: Pt = { x: lerp(378, 384, t), y: lerp(144, 204, t) };
      const hip: Pt = { x: lerp(376, 316, t), y: lerp(224, 272, t) };
      const knee: Pt = { x: lerp(380, 404, t), y: lerp(284, 276, t) };
      const ankle: Pt = { x: 376, y: floorY - 4 };
      const elbow: Pt = { x: lerp(388, 434, t), y: lerp(194, 208, t) };
      const wrist: Pt = { x: lerp(396, 480, t), y: lerp(234, 202, t) };

      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawLimb(ctx, sh, elbow, dark, 6.5);
      drawLimb(ctx, elbow, wrist, dark, 6.5);
      drawHead(ctx, head);
      [sh, hip, knee, ankle].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'pushup': {
      // High plank -> Lower chest to 90-deg elbow -> Push up
      const dip = t * 62;
      const wrist: Pt = { x: 256, y: floorY - 4 };
      const ankle: Pt = { x: 586, y: floorY - 4 };
      const sh: Pt = { x: 266 + t * 10, y: 216 + dip };
      const elbow: Pt = { x: 252 - t * 24, y: lerp(276, 286, t) };
      const hip: Pt = { x: 422, y: lerp(274, 306, t) };
      const knee: Pt = { x: 506, y: lerp(306, 322, t) };
      const head: Pt = { x: sh.x - 42, y: sh.y - 16 };

      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawLimb(ctx, sh, elbow, dark, 7);
      drawLimb(ctx, elbow, wrist, dark, 7);
      drawHead(ctx, head);
      [sh, elbow, hip, knee].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'plank': {
      // Forearm plank hold with subtle breathing motion
      const breath = Math.sin(phase * 0.7) * 3;
      const wrist: Pt = { x: 222, y: floorY - 5 };
      const elbow: Pt = { x: 274, y: floorY - 5 };
      const sh: Pt = { x: 276, y: 262 + breath };
      const hip: Pt = { x: 424, y: 278 + breath * 0.7 };
      const knee: Pt = { x: 512, y: 308 };
      const ankle: Pt = { x: 590, y: floorY - 5 };
      const head: Pt = { x: 232, y: 254 + breath };

      // Reference straight line
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(13, 158, 129, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(ankle.x, ankle.y);
      ctx.stroke();
      ctx.restore();

      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawLimb(ctx, sh, elbow, dark, 7);
      drawLimb(ctx, elbow, wrist, dark, 7);
      drawHead(ctx, head);
      [sh, elbow, hip, ankle].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'mountain-climber': {
      // High plank with alternating knee drive to chest
      const wrist: Pt = { x: 254, y: floorY - 4 };
      const sh: Pt = { x: 268, y: 214 };
      const hip: Pt = { x: 416, y: 242 };
      const head: Pt = { x: 226, y: 196 };

      const leftDrive = Math.max(0, tAlt);
      const rightDrive = Math.max(0, -tAlt);

      const backKnee: Pt = { x: lerp(512, 344, rightDrive), y: lerp(292, 286, rightDrive) };
      const backFoot: Pt = { x: lerp(590, 398, rightDrive), y: floorY - 4 - rightDrive * 12 };

      const frontKnee: Pt = { x: lerp(512, 340, leftDrive), y: lerp(292, 284, leftDrive) };
      const frontFoot: Pt = { x: lerp(590, 394, leftDrive), y: floorY - 4 - leftDrive * 12 };

      drawLimb(ctx, hip, backKnee, backLimb, 7);
      drawLimb(ctx, backKnee, backFoot, backLimb, 7);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, sh, wrist, dark, 7);
      drawLimb(ctx, hip, frontKnee, teal, 8);
      drawLimb(ctx, frontKnee, frontFoot, teal, 8);
      drawHead(ctx, head);
      [sh, hip, frontKnee].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'lunge':
    case 'stretch': {
      // Split stance dropping vertically to 90/90 knee angles
      const drop = t * 54;
      const head: Pt = { x: 374, y: 108 + drop };
      const sh: Pt = { x: 374, y: 150 + drop };
      const hip: Pt = { x: 374, y: 224 + drop };
      const frontKnee: Pt = { x: lerp(420, 444, t), y: lerp(282, 276, t) };
      const frontAnkle: Pt = { x: 444, y: floorY - 4 };
      const backKnee: Pt = { x: lerp(332, 356, t), y: lerp(286, 332, t) };
      const backAnkle: Pt = { x: 290, y: floorY - 4 };
      const hand: Pt = { x: 382, y: 214 + drop };

      drawLimb(ctx, hip, backKnee, backLimb, 7.5);
      drawLimb(ctx, backKnee, backAnkle, backLimb, 7.5);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, frontKnee, teal, 8);
      drawLimb(ctx, frontKnee, frontAnkle, teal, 8);
      drawLimb(ctx, sh, hand, dark, 6);
      drawHead(ctx, head);
      [sh, hip, frontKnee, backKnee].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'glute-bridge': {
      // Supine on mat, hips lifting up to form straight shoulder-hip-knee bridge
      const head: Pt = { x: 218, y: floorY - 18 };
      const sh: Pt = { x: 264, y: floorY - 8 };
      const hip: Pt = { x: 382, y: lerp(floorY - 10, 260, t) };
      const knee: Pt = { x: 472, y: 248 };
      const ankle: Pt = { x: 494, y: floorY - 4 };
      const hand: Pt = { x: 360, y: floorY - 5 };

      drawLimb(ctx, sh, hand, backLimb, 6);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawHead(ctx, head, 16);
      [sh, hip, knee, ankle].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'jumping-jack': {
      // Front view: legs jump wide & arms swing overhead simultaneously
      const jumpY = Math.sin(t * Math.PI) * 14;
      const head: Pt = { x: 380, y: 112 - jumpY };
      const shL: Pt = { x: 356, y: 152 - jumpY };
      const shR: Pt = { x: 404, y: 152 - jumpY };
      const hip: Pt = { x: 380, y: 236 - jumpY };

      const armAngle = lerp(Math.PI * 0.42, -Math.PI * 0.42, t);
      const armLen = 84;
      const wristL: Pt = { x: shL.x - Math.cos(armAngle) * armLen, y: shL.y + Math.sin(armAngle) * armLen };
      const wristR: Pt = { x: shR.x + Math.cos(armAngle) * armLen, y: shR.y + Math.sin(armAngle) * armLen };

      const legSpread = lerp(14, 72, t);
      const ankleL: Pt = { x: 380 - legSpread, y: floorY - 4 - jumpY };
      const ankleR: Pt = { x: 380 + legSpread, y: floorY - 4 - jumpY };

      drawLimb(ctx, { x: 380, y: 152 - jumpY }, hip, teal, 9);
      drawLimb(ctx, shL, shR, teal, 7);
      drawLimb(ctx, shL, wristL, dark, 6.5);
      drawLimb(ctx, shR, wristR, dark, 6.5);
      drawLimb(ctx, hip, ankleL, teal, 7.5);
      drawLimb(ctx, hip, ankleR, teal, 7.5);
      drawHead(ctx, head);
      [shL, shR, hip, ankleL, ankleR].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'bicycle-crunch': {
      // Supine crunch with alternating pedaling legs and twisting elbow
      const hip: Pt = { x: 394, y: floorY - 14 };
      const sh: Pt = { x: 294, y: floorY - 46 };
      const head: Pt = { x: 256, y: floorY - 68 };
      const elbow: Pt = { x: lerp(312, 344, Math.abs(tAlt)), y: floorY - 72 };

      const leftIn = Math.max(0, tAlt);
      const rightIn = Math.max(0, -tAlt);

      const kneeA: Pt = { x: lerp(478, 396, leftIn), y: lerp(floorY - 46, floorY - 82, leftIn) };
      const footA: Pt = { x: lerp(556, 444, leftIn), y: lerp(floorY - 36, floorY - 58, leftIn) };

      const kneeB: Pt = { x: lerp(478, 396, rightIn), y: lerp(floorY - 46, floorY - 82, rightIn) };
      const footB: Pt = { x: lerp(556, 444, rightIn), y: lerp(floorY - 36, floorY - 58, rightIn) };

      drawLimb(ctx, hip, kneeB, backLimb, 7);
      drawLimb(ctx, kneeB, footB, backLimb, 7);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, sh, elbow, dark, 6.5);
      drawLimb(ctx, hip, kneeA, teal, 8);
      drawLimb(ctx, kneeA, footA, teal, 8);
      drawHead(ctx, head, 16);
      [sh, hip, kneeA].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'burpee': {
      // 4-phase cycle: Stand -> Squat -> Plank -> Jump!
      const p4 = ((phase * 0.55) % (Math.PI * 2)) / (Math.PI * 2); // 0..1
      if (p4 < 0.25) {
        // Squatting down hands to floor
        const k = p4 / 0.25;
        const head: Pt = { x: lerp(380, 346, k), y: lerp(108, 224, k) };
        const sh: Pt = { x: lerp(380, 354, k), y: lerp(148, 256, k) };
        const hip: Pt = { x: lerp(380, 412, k), y: lerp(228, 294, k) };
        const knee: Pt = { x: lerp(380, 376, k), y: lerp(286, 296, k) };
        const ankle: Pt = { x: 394, y: floorY - 4 };
        const hand: Pt = { x: lerp(380, 330, k), y: lerp(224, floorY - 4, k) };
        drawLimb(ctx, sh, hip, teal, 8);
        drawLimb(ctx, hip, knee, teal, 8);
        drawLimb(ctx, knee, ankle, teal, 8);
        drawLimb(ctx, sh, hand, dark, 6.5);
        drawHead(ctx, head);
        [sh, hip, knee].forEach((p) => drawJoint(ctx, p));
      } else if (p4 < 0.6) {
        // Plank phase
        const sh: Pt = { x: 282, y: 230 };
        const hip: Pt = { x: 422, y: 274 };
        const ankle: Pt = { x: 564, y: floorY - 4 };
        const hand: Pt = { x: 274, y: floorY - 4 };
        drawLimb(ctx, sh, hip, teal, 8);
        drawLimb(ctx, hip, ankle, teal, 8);
        drawLimb(ctx, sh, hand, dark, 7);
        drawHead(ctx, { x: 242, y: 214 });
        [sh, hip, ankle].forEach((p) => drawJoint(ctx, p));
      } else {
        // Explosive jump up!
        const k = Math.sin(((p4 - 0.6) / 0.4) * Math.PI);
        const lift = k * 54;
        const head: Pt = { x: 380, y: 108 - lift };
        const sh: Pt = { x: 380, y: 148 - lift };
        const hip: Pt = { x: 380, y: 230 - lift };
        const ankle: Pt = { x: 380, y: floorY - 4 - lift };
        const hand: Pt = { x: 380 + 18, y: lerp(220, 62, k) - lift * 0.4 };
        drawLimb(ctx, sh, hip, teal, 8);
        drawLimb(ctx, hip, ankle, teal, 8);
        drawLimb(ctx, sh, hand, dark, 6.5);
        drawHead(ctx, head);
        [sh, hip, ankle].forEach((p) => drawJoint(ctx, p));
      }
      break;
    }

    case 'high-knees': {
      // Running in place with knees lifting to 90 deg hip height
      const bounce = Math.abs(tAlt) * 8;
      const head: Pt = { x: 380, y: 102 - bounce };
      const sh: Pt = { x: 380, y: 144 - bounce };
      const hip: Pt = { x: 380, y: 228 - bounce };

      const leftUp = Math.max(0, tAlt);
      const rightUp = Math.max(0, -tAlt);

      const kneeL: Pt = { x: lerp(380, 444, leftUp), y: lerp(286, 224, leftUp) };
      const footL: Pt = { x: lerp(380, 442, leftUp), y: lerp(floorY - 4, 286, leftUp) };

      const kneeR: Pt = { x: lerp(380, 444, rightUp), y: lerp(286, 224, rightUp) };
      const footR: Pt = { x: lerp(380, 442, rightUp), y: lerp(floorY - 4, 286, rightUp) };

      const elbow: Pt = { x: 380 - tAlt * 24, y: 194 - bounce };
      const wrist: Pt = { x: elbow.x + 34, y: elbow.y - 16 };

      drawLimb(ctx, hip, kneeR, backLimb, 7.5);
      drawLimb(ctx, kneeR, footR, backLimb, 7.5);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, kneeL, teal, 8);
      drawLimb(ctx, kneeL, footL, teal, 8);
      drawLimb(ctx, sh, elbow, dark, 6.5);
      drawLimb(ctx, elbow, wrist, dark, 6.5);
      drawHead(ctx, head);
      [sh, hip, kneeL].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'wall-sit': {
      // Wall prop on the left + 90-degree isometric seated posture
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(284, 72, 16, floorY - 72);

      const micro = Math.sin(phase * 0.6) * 2;
      const head: Pt = { x: 320, y: 146 + micro };
      const sh: Pt = { x: 314, y: 186 + micro };
      const hip: Pt = { x: 314, y: 264 + micro };
      const knee: Pt = { x: 406, y: 264 + micro };
      const ankle: Pt = { x: 406, y: floorY - 4 };
      const hand: Pt = { x: 356, y: 236 + micro };

      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawLimb(ctx, sh, hand, dark, 6.5);
      drawHead(ctx, head);
      [sh, hip, knee, ankle].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'side-plank': {
      // Side profile forearm support with top arm raised straight up
      const breath = Math.sin(phase * 0.7) * 3;
      const elbow: Pt = { x: 286, y: floorY - 5 };
      const wrist: Pt = { x: 244, y: floorY - 5 };
      const sh: Pt = { x: 292, y: 248 + breath };
      const hip: Pt = { x: 422, y: 282 + breath };
      const ankle: Pt = { x: 572, y: floorY - 5 };
      const head: Pt = { x: 248, y: 232 + breath };
      const topHand: Pt = { x: 292, y: 152 + breath };

      drawLimb(ctx, sh, elbow, dark, 7);
      drawLimb(ctx, elbow, wrist, dark, 7);
      drawLimb(ctx, sh, topHand, dark, 6.5);
      drawLimb(ctx, sh, hip, teal, 8.5);
      drawLimb(ctx, hip, ankle, teal, 8.5);
      drawHead(ctx, head);
      [sh, hip, ankle, elbow].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'tricep-dips': {
      // Bench prop on the left + elbows bending to 90 deg behind torso
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(216, 232, 92, floorY - 232, [8, 8, 0, 0]);
      ctx.fill();

      const drop = t * 48;
      const hand: Pt = { x: 304, y: 232 };
      const elbow: Pt = { x: lerp(318, 286, t), y: lerp(192, 224, t) };
      const sh: Pt = { x: 342, y: 162 + drop };
      const head: Pt = { x: 346, y: 122 + drop };
      const hip: Pt = { x: 354, y: 244 + drop };
      const knee: Pt = { x: 438, y: 262 + drop * 0.35 };
      const ankle: Pt = { x: 448, y: floorY - 4 };

      drawLimb(ctx, sh, elbow, dark, 7);
      drawLimb(ctx, elbow, hand, dark, 7);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawHead(ctx, head);
      [sh, elbow, hip, knee].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'superman': {
      // Prone on mat lifting arms and legs simultaneously
      const lift = t * 44;
      const hip: Pt = { x: 388, y: floorY - 12 };
      const sh: Pt = { x: 302, y: floorY - 16 - lift * 0.7 };
      const head: Pt = { x: 264, y: floorY - 24 - lift * 0.9 };
      const hand: Pt = { x: 212, y: floorY - 18 - lift * 1.25 };
      const knee: Pt = { x: 474, y: floorY - 14 - lift * 0.45 };
      const ankle: Pt = { x: 556, y: floorY - 14 - lift * 1.05 };

      drawLimb(ctx, sh, hand, dark, 6.5);
      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawHead(ctx, head, 16);
      [sh, hip, knee].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'calf-raises': {
      // Standing straight rising vertically onto toes
      const rise = t * 28;
      const head: Pt = { x: 380, y: 98 - rise };
      const sh: Pt = { x: 380, y: 140 - rise };
      const hip: Pt = { x: 380, y: 222 - rise };
      const knee: Pt = { x: 380, y: 282 - rise };
      const ankle: Pt = { x: 380, y: floorY - 8 - rise };
      const toe: Pt = { x: 404, y: floorY - 4 };
      const hand: Pt = { x: 380, y: 222 - rise };

      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawLimb(ctx, ankle, toe, dark, 6.5);
      drawLimb(ctx, sh, hand, backLimb, 6);
      drawHead(ctx, head);
      [sh, hip, knee, ankle].forEach((p) => drawJoint(ctx, p));
      break;
    }

    case 'russian-twist': {
      // Seated V-sit rotating hands left and right
      const hip: Pt = { x: 374, y: floorY - 12 };
      const sh: Pt = { x: 310, y: 244 };
      const head: Pt = { x: 286, y: 206 };
      const knee: Pt = { x: 452, y: 274 };
      const ankle: Pt = { x: 516, y: 314 };
      const twistX = 376 + tAlt * 52;
      const twistY = 266 + Math.abs(tAlt) * 14;
      const hands: Pt = { x: twistX, y: twistY };

      drawLimb(ctx, sh, hip, teal, 8);
      drawLimb(ctx, hip, knee, teal, 8);
      drawLimb(ctx, knee, ankle, teal, 8);
      drawLimb(ctx, sh, hands, dark, 7);
      drawHead(ctx, head, 16);
      [sh, hip, knee, hands].forEach((p) => drawJoint(ctx, p));
      break;
    }
  }

  // Clean angle target label
  ctx.fillStyle = '#0D9E81';
  ctx.font = '700 13px "Outfit", sans-serif';
  ctx.fillText(`TARGET: ${idealAngleLabel.toUpperCase()}`, 26, 34);
}
