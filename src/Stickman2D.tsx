import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

type Pose = {
  x: number;
  y: number;
  lean: number;
  lArm: number;
  rArm: number;
  lLeg: number;
  rLeg: number;
  facing: 1 | -1;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  lean: lerp(a.lean, b.lean, t),
  lArm: lerp(a.lArm, b.lArm, t),
  rArm: lerp(a.rArm, b.rArm, t),
  lLeg: lerp(a.lLeg, b.lLeg, t),
  rLeg: lerp(a.rLeg, b.rLeg, t),
  facing: t < 0.5 ? a.facing : b.facing,
});

const StickmanFighter: React.FC<{
  pose: Pose;
  color: string;
  groundY: number;
  scale: number;
  smear?: boolean;
}> = ({ pose, color, groundY, scale, smear }) => {
  const shadowScaleX = interpolate(groundY - pose.y, [0, 360], [1, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <g>
      {/* မြေပြင်အရိပ် */}
      <ellipse
        cx={pose.x}
        cy={groundY + 18 * scale}
        rx={68 * scale * shadowScaleX}
        ry={16 * scale * shadowScaleX}
        fill="#000000"
        opacity={0.22}
      />

      {/* Motion smear */}
      {smear && (
        <ellipse
          cx={pose.x - pose.facing * 45 * scale}
          cy={pose.y - 110 * scale}
          rx={95 * scale}
          ry={26 * scale}
          fill={color}
          opacity={0.22}
        />
      )}

      {/* ကိုယ်ခန္ဓာ */}
      <g transform={`translate(${pose.x}, ${pose.y}) scale(${scale * pose.facing}, ${scale})`}>
        <g transform={`rotate(${pose.lean})`}>
          {/* ခေါင်း */}
          <circle cx={0} cy={-185} r={28} fill={color} />
          {/* ကိုယ် */}
          <line
            x1={0}
            y1={-162}
            x2={0}
            y2={-72}
            stroke={color}
            strokeWidth={22}
            strokeLinecap="round"
          />

          {/* နောက်လက် */}
          <g transform={`translate(0, -142) rotate(${pose.lArm})`}>
            <line x1={0} y1={0} x2={0} y2={68} stroke={color} strokeWidth={16} strokeLinecap="round" />
          </g>

          {/* ရှေ့လက် */}
          <g transform={`translate(0, -142) rotate(${pose.rArm})`}>
            <line x1={0} y1={0} x2={0} y2={74} stroke={color} strokeWidth={17} strokeLinecap="round" />
          </g>

          {/* နောက်ခြေ */}
          <g transform={`translate(0, -72) rotate(${pose.lLeg})`}>
            <line x1={0} y1={0} x2={0} y2={88} stroke={color} strokeWidth={20} strokeLinecap="round" />
          </g>

          {/* ရှေ့ခြေ */}
          <g transform={`translate(0, -72) rotate(${pose.rLeg})`}>
            <line x1={0} y1={0} x2={0} y2={92} stroke={color} strokeWidth={21} strokeLinecap="round" />
          </g>
        </g>
      </g>
    </g>
  );
};

export const Stickman2D: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const groundY = height * 0.64;
  const scale = Math.min(width / 720, height / 1280) * 1.35;
  const cx = width * 0.5;

  const stanceDark: Pose = { x: cx + 140, y: groundY, lean: -8, lArm: 35, rArm: -65, lLeg: -28, rLeg: 34, facing: -1 };
  const stanceGray: Pose = { x: cx - 140, y: groundY, lean: 10, lArm: -40, rArm: 55, lLeg: 32, rLeg: -26, facing: 1 };

  const punchGray: Pose = { x: cx - 20, y: groundY, lean: 26, lArm: 45, rArm: -92, lLeg: 46, rLeg: -38, facing: 1 };
  const hitDark: Pose = { x: cx + 185, y: groundY - 12, lean: -28, lArm: 65, rArm: 20, lLeg: -18, rLeg: 42, facing: -1 };

  const kickDark: Pose = { x: cx + 35, y: groundY - 18, lean: -34, lArm: 50, rArm: -70, lLeg: -15, rLeg: -115, facing: -1 };
  const jumpGray: Pose = { x: cx - 210, y: groundY - 210, lean: 45, lArm: -110, rArm: 70, lLeg: 65, rLeg: -55, facing: 1 };

  const downGray: Pose = { x: cx - 160, y: groundY + 62, lean: -82, lArm: -55, rArm: 25, lLeg: -68, rLeg: -32, facing: 1 };
  const finishDark: Pose = { x: cx + 60, y: groundY, lean: 8, lArm: 20, rArm: -35, lLeg: -18, rLeg: 20, facing: -1 };

  const cycle = (frame % 144) / 144;
  let darkPose = stanceDark;
  let grayPose = stanceGray;
  let impactX = cx;
  let impactY = groundY - 130;
  let impactOpacity = 0;
  let crackOpacity = 0;
  let bloodOpacity = 0;

  if (cycle < 0.22) {
    const t = interpolate(cycle, [0, 0.22], [0, 1]);
    grayPose = mixPose(stanceGray, punchGray, Math.sin(t * Math.PI));
    darkPose = mixPose(stanceDark, hitDark, Math.sin(t * Math.PI));
    impactX = cx + 75;
    impactOpacity = Math.sin(t * Math.PI);
  } else if (cycle < 0.5) {
    const t = interpolate(cycle, [0.22, 0.5], [0, 1]);
    darkPose = mixPose(stanceDark, kickDark, Math.sin(t * Math.PI));
    grayPose = mixPose(stanceGray, jumpGray, Math.sin(t * Math.PI));
    impactX = cx - 45;
    impactOpacity = Math.sin(t * Math.PI);
    crackOpacity = t > 0.5 ? 0.8 : 0.2;
  } else if (cycle < 0.78) {
    const t = interpolate(cycle, [0.5, 0.78], [0, 1]);
    grayPose = mixPose(jumpGray, downGray, t);
    darkPose = mixPose(kickDark, finishDark, t);
    crackOpacity = 0.9;
  } else {
    const t = interpolate(cycle, [0.78, 1], [0, 1]);
    grayPose = downGray;
    darkPose = mixPose(finishDark, stanceDark, t);
    crackOpacity = 1;
    bloodOpacity = Math.min(1, t * 2.2);
  }

  const shakeX = impactOpacity > 0.4 ? Math.sin(frame * 2.3) * 14 : 0;
  const shakeY = impactOpacity > 0.4 ? Math.cos(frame * 1.9) * 10 : 0;
  const fadeOut = interpolate(frame, [durationInFrames - 18, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#b8b8b8' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} opacity={fadeOut}>
        <g transform={`translate(${shakeX}, ${shakeY})`}>
          {/* မြေပြင်အက်ကြောင်း */}
          <g opacity={crackOpacity} stroke="#6e6e6e" strokeWidth={5} fill="none" strokeLinecap="round">
            <polyline points={`${cx + 40},${groundY + 26} ${cx + 120},${groundY + 34} ${cx + 210},${groundY + 28}`} />
            <polyline points={`${cx + 120},${groundY + 34} ${cx + 165},${groundY + 54}`} />
            <polyline points={`${cx + 145},${groundY + 31} ${cx + 195},${groundY + 18}`} />
          </g>

          {/* ပြီးဆုံးချိန် အနီကွက် */}
          {bloodOpacity > 0 && (
            <g opacity={bloodOpacity * 0.88} fill="#7f1d1d">
              <ellipse cx={grayPose.x + 15} cy={groundY + 34} rx={82} ry={18} />
              <circle cx={grayPose.x - 55} cy={groundY + 38} r={10} />
              <circle cx={grayPose.x + 88} cy={groundY + 29} r={12} />
            </g>
          )}

          <StickmanFighter pose={grayPose} color="#767676" groundY={groundY} scale={scale} smear={cycle >= 0.22 && cycle < 0.78} />
          <StickmanFighter pose={darkPose} color="#121212" groundY={groundY} scale={scale} smear={cycle >= 0.22 && cycle < 0.5} />

          {/* Impact smoke puff */}
          {impactOpacity > 0.05 && (
            <g opacity={impactOpacity * 0.75} fill="#e5e7eb">
              <circle cx={impactX} cy={impactY} r={42} />
              <circle cx={impactX - 28} cy={impactY + 12} r={28} />
              <circle cx={impactX + 30} cy={impactY - 8} r={30} />
            </g>
          )}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
