import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

type Vec2 = { x: number; y: number };

type FighterState = {
  x: number;
  y: number;
  facing: 1 | -1;
  torsoLean: number;
  headTilt: number;
  // shoulder/hip relative angles (radians, 0 = down, negative = forward)
  fArm: number;
  fElbow: number;
  bArm: number;
  bElbow: number;
  fLeg: number;
  fKnee: number;
  bLeg: number;
  bKnee: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const mixState = (a: FighterState, b: FighterState, t: number): FighterState => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  facing: t < 0.5 ? a.facing : b.facing,
  torsoLean: lerp(a.torsoLean, b.torsoLean, t),
  headTilt: lerp(a.headTilt, b.headTilt, t),
  fArm: lerp(a.fArm, b.fArm, t),
  fElbow: lerp(a.fElbow, b.fElbow, t),
  bArm: lerp(a.bArm, b.bArm, t),
  bElbow: lerp(a.bElbow, b.bElbow, t),
  fLeg: lerp(a.fLeg, b.fLeg, t),
  fKnee: lerp(a.fKnee, b.fKnee, t),
  bLeg: lerp(a.bLeg, b.bLeg, t),
  bKnee: lerp(a.bKnee, b.bKnee, t),
});

const drawLimb = (
  ctx: CanvasRenderingContext2D,
  root: Vec2,
  a1: number,
  len1: number,
  a2: number,
  len2: number,
  width1: number,
  width2: number,
  color: string,
  facing: 1 | -1
) => {
  const joint: Vec2 = {
    x: root.x + Math.sin(a1) * len1 * facing,
    y: root.y + Math.cos(a1) * len1,
  };
  const tip: Vec2 = {
    x: joint.x + Math.sin(a1 + a2) * len2 * facing,
    y: joint.y + Math.cos(a1 + a2) * len2,
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;

  ctx.lineWidth = width1;
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(joint.x, joint.y);
  ctx.stroke();

  ctx.lineWidth = width2;
  ctx.beginPath();
  ctx.moveTo(joint.x, joint.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
};

const drawFighter = (
  ctx: CanvasRenderingContext2D,
  s: FighterState,
  groundY: number,
  scale: number,
  color: string,
  alpha = 1,
  drawShadow = true
) => {
  const heightAboveGround = Math.max(0, groundY - s.y);
  const shadowScale = interpolate(heightAboveGround, [0, 260], [1, 0.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (drawShadow) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${0.22 * shadowScale * alpha})`;
    ctx.beginPath();
    ctx.ellipse(
      s.x + 28 * scale,
      groundY + 14 * scale,
      62 * scale * shadowScale,
      14 * scale * shadowScale,
      0.08,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(s.x, s.y);
  ctx.rotate(s.torsoLean);

  const hip: Vec2 = { x: 0, y: 0 };
  const shoulder: Vec2 = { x: 0, y: -76 * scale };
  const head: Vec2 = {
    x: Math.sin(s.headTilt) * 10 * scale * s.facing,
    y: -112 * scale,
  };

  // Back leg & arm
  drawLimb(ctx, hip, s.bLeg, 46 * scale, s.bKnee, 46 * scale, 17 * scale, 13 * scale, color, s.facing);
  drawLimb(ctx, shoulder, s.bArm, 36 * scale, s.bElbow, 34 * scale, 14 * scale, 11 * scale, color, s.facing);

  // Torso
  ctx.strokeStyle = color;
  ctx.lineWidth = 21 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(shoulder.x, shoulder.y);
  ctx.stroke();

  // Head
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 24 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Front leg & arm
  drawLimb(ctx, hip, s.fLeg, 48 * scale, s.fKnee, 48 * scale, 18 * scale, 14 * scale, color, s.facing);
  drawLimb(ctx, shoulder, s.fArm, 38 * scale, s.fElbow, 36 * scale, 15 * scale, 12 * scale, color, s.facing);

  ctx.restore();
};

const drawSmokeBurst = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  scale: number,
  heavy = false
) => {
  const p = clamp01(progress);
  if (p <= 0 || p >= 1) return;
  const alpha = (1 - p) * (heavy ? 0.92 : 0.72);
  const count = heavy ? 12 : 7;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + i * 0.4;
    const dist = (18 + p * (heavy ? 135 : 70)) * scale;
    const r = ((heavy ? 36 : 22) * (1 - p * 0.55) + 6) * scale;
    const px = x + Math.cos(angle) * dist;
    const py = y + Math.sin(angle) * dist * 0.65;

    const grad = ctx.createRadialGradient(px, py, r * 0.1, px, py, r);
    grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(0.55, `rgba(220,224,228,${alpha * 0.65})`);
    grad.addColorStop(1, 'rgba(180,180,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
};

export const Stickman2D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const groundY = height * 0.66;
    const scale = Math.min(width / 720, height / 1280) * 1.65;
    const cx = width * 0.5;

    const grayIdle: FighterState = {
      x: cx - 190, y: groundY - 96 * scale, facing: 1,
      torsoLean: 0.12, headTilt: 0.08,
      fArm: -0.9, fElbow: -1.35, bArm: -0.4, bElbow: -1.1,
      fLeg: -0.45, fKnee: 0.55, bLeg: 0.45, bKnee: 0.4,
    };
    const blackIdle: FighterState = {
      x: cx + 190, y: groundY - 96 * scale, facing: 1,
      torsoLean: -0.05, headTilt: 0.25,
      fArm: 0.2, fElbow: 0.3, bArm: 0.1, bElbow: 0.2,
      fLeg: 0.05, fKnee: 0.08, bLeg: -0.05, bKnee: 0.05,
    };

    const getChoreo = (f: number) => {
      const beat = f % 240; // 10s cycle repeating smoothly across 30s
      if (beat < 36) {
        const t = easeInOut(beat / 36);
        return {
          gray: mixState(grayIdle, { ...grayIdle, x: cx - 130, fArm: -1.25, fElbow: -0.5 }, t),
          black: mixState(blackIdle, { ...blackIdle, fArm: -0.95, fElbow: -1.4, bArm: -0.5, bElbow: -1.2 }, t),
          hit: null as null | { x: number; y: number; p: number; heavy?: boolean },
          cracks: beat > 26 ? 0.25 : 0,
          blood: 0,
        };
      }
      if (beat < 72) {
        const t = (beat - 36) / 36;
        const strike = Math.sin(easeOut(t) * Math.PI);
        return {
          gray: mixState(grayIdle, { ...grayIdle, x: cx - 170, torsoLean: -0.25, fArm: 0.5, fElbow: -0.8 }, strike),
          black: mixState(
            blackIdle,
            { ...blackIdle, x: cx - 35, torsoLean: 0.42, fArm: -1.65, fElbow: -0.1, fLeg: -1.35, fKnee: 0.2 },
            easeOut(t)
          ),
          hit: t > 0.25 && t < 0.85 ? { x: cx - 25, y: groundY - 115 * scale, p: (t - 0.25) / 0.6 } : null,
          cracks: 0.5,
          blood: 0,
        };
      }
      if (beat < 120) {
        const t = (beat - 72) / 48;
        const slam = easeOut(clamp01(t * 1.4));
        return {
          gray: mixState(
            grayIdle,
            { ...grayIdle, x: cx + 70, torsoLean: 0.55, fArm: -1.7, fElbow: -0.15, fLeg: -0.9, fKnee: 0.8 },
            slam
          ),
          black: mixState(
            blackIdle,
            { ...blackIdle, x: cx - 115, y: groundY - 22 * scale, torsoLean: -1.25, fLeg: -1.1, fKnee: 1.2 },
            slam
          ),
          hit: { x: cx - 80, y: groundY - 24 * scale, p: t, heavy: true },
          cracks: 1,
          blood: 0,
        };
      }
      if (beat < 175) {
        const t = (beat - 120) / 55;
        const kick = Math.sin(t * Math.PI * 2);
        return {
          gray: mixState(
            grayIdle,
            { ...grayIdle, x: cx + 40, torsoLean: -0.35, fLeg: -1.55, fKnee: 0.15 },
            Math.max(0, kick)
          ),
          black: mixState(
            blackIdle,
            { ...blackIdle, x: cx - 95, torsoLean: 0.35, fLeg: -1.35, fKnee: 0.25 },
            Math.max(0, -kick)
          ),
          hit: Math.abs(kick) > 0.6 ? { x: cx - 20, y: groundY - 105 * scale, p: 0.45 } : null,
          cracks: 1,
          blood: 0,
        };
      }
      const t = easeOut((beat - 175) / 65);
      return {
        gray: mixState(
          grayIdle,
          { ...grayIdle, x: cx - 20, y: groundY - 96 * scale, torsoLean: 0.16, fArm: -1.3, fElbow: -1.2 },
          t
        ),
        black: mixState(
          blackIdle,
          { ...blackIdle, x: cx - 40, y: groundY + 12 * scale, torsoLean: -1.45, fLeg: -0.8, fKnee: 1.1 },
          t
        ),
        hit: null,
        cracks: 1,
        blood: clamp01((t - 0.35) / 0.65),
      };
    };

    const cur = getChoreo(frame);
    const hitStop = cur.hit && cur.hit.heavy && cur.hit.p < 0.22;
    const activeFrame = hitStop ? frame - 1 : frame;
    const active = getChoreo(activeFrame);

    // Clear background (matching video gray)
    ctx.fillStyle = '#b9b9b9';
    ctx.fillRect(0, 0, width, height);

    const shake = active.hit
      ? (1 - active.hit.p) * (active.hit.heavy ? 22 : 10)
      : 0;
    const sx = shake ? Math.sin(frame * 2.7) * shake : 0;
    const sy = shake ? Math.cos(frame * 3.1) * shake * 0.6 : 0;

    ctx.save();
    ctx.translate(sx, sy);

    // Ground cracks (right side like video)
    if (active.cracks > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(105,105,105,${0.75 * active.cracks})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const rx = cx + 185;
      const ry = groundY + 26;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 65, ry + 8);
      ctx.lineTo(rx + 145, ry - 4);
      ctx.moveTo(rx + 65, ry + 8);
      ctx.lineTo(rx + 115, ry + 26);
      ctx.stroke();
      ctx.restore();
    }

    // Blood splatter at end of sequence
    if (active.blood > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(135, 18, 18, ${0.92 * active.blood})`;
      const bx = active.black.x - 10;
      const by = groundY + 18;
      ctx.beginPath();
      ctx.ellipse(bx, by, 54 * active.blood, 12, 0.05, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(bx + (i - 3.5) * 18, by + ((i % 3) - 1) * 8, (4 + (i % 4)) * active.blood, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Afterimage trails (3 ghost frames)
    for (let g = 3; g >= 1; g--) {
      const prev = getChoreo(Math.max(0, activeFrame - g * 2));
      const gAlpha = 0.14 / g;
      drawFighter(ctx, prev.gray, groundY, scale, '#7c7c7c', gAlpha, false);
      drawFighter(ctx, prev.black, groundY, scale, '#1c1c1c', gAlpha, false);
    }

    // Main fighters
    drawFighter(ctx, active.gray, groundY, scale, '#737373', 1, true);
    drawFighter(ctx, active.black, groundY, scale, '#111111', 1, true);

    // Impact glow & smoke
    if (active.hit) {
      drawSmokeBurst(ctx, active.hit.x, active.hit.y, active.hit.p, scale, active.hit.heavy);
      if (active.hit.p < 0.35) {
        ctx.save();
        ctx.fillStyle = `rgba(255,255,255,${(1 - active.hit.p / 0.35) * 0.85})`;
        ctx.beginPath();
        ctx.arc(active.hit.x, active.hit.y, (active.hit.heavy ? 95 : 55) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();

    const fade = interpolate(frame, [durationInFrames - 18, durationInFrames], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    if (fade < 1) {
      ctx.fillStyle = `rgba(0,0,0,${1 - fade})`;
      ctx.fillRect(0, 0, width, height);
    }
  }, [frame, width, height, durationInFrames]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#b9b9b9' }}>
      <canvas ref={canvasRef} width={width} height={height} />
    </AbsoluteFill>
  );
};
