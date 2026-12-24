import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

// 1 = 0:00-0:30 | 2 = 0:30-1:00 | 3 = 1:00-1:30 | 4 = 1:30-2:00
const PART = 1;

const PARTS = {
  1: {
    title: '01 / THE SIGNAL',
    caption: 'In the quiet dark, a forgotten clock began to hum.',
    theme: '#070b14',
    accent: '#38bdf8',
  },
  2: {
    title: '02 / THE RIFT',
    caption: 'One step into the ring—and seconds stretched into centuries.',
    theme: '#09071a',
    accent: '#a855f7',
  },
  3: {
    title: '03 / THE CROSSING',
    caption: 'Carrying the lantern across a bridge that only existed in memory.',
    theme: '#060c10',
    accent: '#f59e0b',
  },
  4: {
    title: '04 / RETURN',
    caption: 'Time does not erase us. It echoes until we understand.',
    theme: '#05080d',
    accent: '#fbbf24',
  },
} as const;

export const Stickman2D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const scene = PARTS[PART];
  const p = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const t = (frame / fps) * Math.PI * 3.5;
  const swing = Math.sin(t) * 28;
  const bob = Math.abs(Math.cos(t)) * 10;
  const flicker = 1 + Math.sin(frame * 0.4) * 0.08;

  const groundY = height * 0.68;
  const isRift = PART === 2;
  const isBridge = PART === 3 || PART === 4;

  const walkerX =
    PART === 1
      ? interpolate(p, [0, 1], [width * 0.22, width * 0.56], { extrapolateRight: 'clamp' })
      : PART === 2
      ? interpolate(p, [0, 1], [width * 0.25, width * 0.72], { extrapolateRight: 'clamp' })
      : PART === 3
      ? interpolate(p, [0, 1], [width * 0.2, width * 0.66], { extrapolateRight: 'clamp' })
      : interpolate(p, [0, 0.7, 1], [width * 0.58, width * 0.68, width * 0.68], {
          extrapolateRight: 'clamp',
        });

  const walkerY = isRift ? groundY - 120 + Math.sin(frame * 0.15) * 35 : groundY - bob;

  const fadeOpacity = interpolate(
    frame,
    [0, 24, durationInFrames - 24, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill style={{ backgroundColor: scene.theme }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <radialGradient id="timeGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={scene.accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle
          cx={width * 0.5}
          cy={height * 0.48}
          r={width * 0.55 * flicker}
          fill="url(#timeGlow)"
        />

        {[0, 1, 2].map((i) => {
          const radius = 120 + i * 75 + ((frame * 2 + i * 40) % 90);
          return (
            <circle
              key={i}
              cx={width * 0.52}
              cy={height * 0.46}
              r={radius}
              fill="none"
              stroke={scene.accent}
              strokeWidth={3}
              strokeDasharray="18 14"
              opacity={0.35 - i * 0.08}
            />
          );
        })}

        {isBridge ? (
          <g>
            {Array.from({ length: 11 }).map((_, i) => {
              const bp = i / 10;
              const px = interpolate(bp, [0, 1], [width * 0.15, width * 0.85]);
              const py = groundY + Math.sin(bp * Math.PI) * 28 + Math.sin(t * 0.35) * 5;
              return (
                <rect
                  key={i}
                  x={px - 28}
                  y={py}
                  width={56}
                  height={16}
                  rx={3}
                  fill="#6b4423"
                  stroke="#1f2937"
                  strokeWidth={2}
                />
              );
            })}

            <g transform={`translate(${width * 0.78}, ${groundY})`}>
              <circle cx={0} cy={-155} r={24} fill="none" stroke="#94a3b8" strokeWidth={7} />
              <line x1={0} y1={-131} x2={0} y2={-62} stroke="#94a3b8" strokeWidth={7} strokeLinecap="round" />
              <line x1={0} y1={-115} x2={-24} y2={-72} stroke="#94a3b8" strokeWidth={6} strokeLinecap="round" />
              <line x1={0} y1={-115} x2={20} y2={-72} stroke="#94a3b8" strokeWidth={6} strokeLinecap="round" />
              <line x1={0} y1={-62} x2={-16} y2={0} stroke="#94a3b8" strokeWidth={7} strokeLinecap="round" />
              <line x1={0} y1={-62} x2={16} y2={0} stroke="#94a3b8" strokeWidth={7} strokeLinecap="round" />
            </g>
          </g>
        ) : (
          <line x1={0} y1={groundY} x2={width} y2={groundY} stroke="#334155" strokeWidth={8} />
        )}

        <g transform={`translate(${walkerX}, ${walkerY})`}>
          <circle cx={0} cy={-158} r={25} fill="none" stroke="#f8fafc" strokeWidth={8} />
          <line x1={0} y1={-133} x2={0} y2={-62} stroke="#f8fafc" strokeWidth={8} strokeLinecap="round" />

          <g transform={`translate(0, -62) rotate(${-swing})`}>
            <line x1={0} y1={0} x2={0} y2={62} stroke="#f8fafc" strokeWidth={8} strokeLinecap="round" />
          </g>
          <g transform={`translate(0, -62) rotate(${swing})`}>
            <line x1={0} y1={0} x2={0} y2={62} stroke="#f8fafc" strokeWidth={8} strokeLinecap="round" />
          </g>

          <g transform={`translate(0, -118) rotate(${-26 + swing * 0.3})`}>
            <line x1={0} y1={0} x2={0} y2={54} stroke="#f8fafc" strokeWidth={7} strokeLinecap="round" />
            <circle cx={0} cy={66} r={42 * flicker} fill="#f59e0b" opacity={0.28} />
            <rect x={-10} y={54} width={20} height={26} rx={4} fill="#fbbf24" />
          </g>
        </g>

        <g opacity={fadeOpacity}>
          <text
            x={width * 0.5}
            y={height * 0.14}
            textAnchor="middle"
            fill={scene.accent}
            fontSize={36}
            fontWeight="700"
            letterSpacing={4}
          >
            {scene.title}
          </text>
          <text
            x={width * 0.5}
            y={height * 0.86}
            textAnchor="middle"
            fill="#f1f5f9"
            fontSize={34}
            fontWeight="500"
          >
            {scene.caption}
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
