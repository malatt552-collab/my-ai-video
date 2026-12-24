import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export const Stickman2D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const t = (frame / fps) * Math.PI * 4;
  const swing = Math.sin(t) * 35;
  const bob = Math.abs(Math.cos(t)) * 14;
  const x = interpolate(frame, [0, 150], [width * 0.2, width * 0.8], {
    extrapolateRight: 'clamp',
  });

  const groundY = height * 0.68;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0f172a' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <line
          x1={0}
          y1={groundY}
          x2={width}
          y2={groundY}
          stroke="#475569"
          strokeWidth={8}
        />

        <g transform={`translate(${x}, ${groundY - bob})`}>
          <circle cx={0} cy={-170} r={28} fill="none" stroke="#f8fafc" strokeWidth={10} />
          <line x1={0} y1={-142} x2={0} y2={-65} stroke="#f8fafc" strokeWidth={10} strokeLinecap="round" />

          <g transform={`translate(0, -125) rotate(${swing})`}>
            <line x1={0} y1={0} x2={0} y2={55} stroke="#38bdf8" strokeWidth={9} strokeLinecap="round" />
          </g>
          <g transform={`translate(0, -125) rotate(${-swing})`}>
            <line x1={0} y1={0} x2={0} y2={55} stroke="#38bdf8" strokeWidth={9} strokeLinecap="round" />
          </g>

          <g transform={`translate(0, -65) rotate(${-swing})`}>
            <line x1={0} y1={0} x2={0} y2={65} stroke="#f8fafc" strokeWidth={10} strokeLinecap="round" />
          </g>
          <g transform={`translate(0, -65) rotate(${swing})`}>
            <line x1={0} y1={0} x2={0} y2={65} stroke="#f8fafc" strokeWidth={10} strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
