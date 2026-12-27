import { useMemo } from 'react';
import { buildWavePath, type WaveTone } from '../lib/waveform';

type WaveformProps = {
  tone: WaveTone;
  seed: number;
  width?: number;
  height?: number;
  syllables?: number;
  className?: string;
  /** Show a thin center line for unresolved signals. */
  baseline?: boolean;
};

/**
 * Deterministic illustrative waveform. Decorative: always aria-hidden, and
 * every state it shows is also written in adjacent text.
 */
export function Waveform({
  tone,
  seed,
  width = 240,
  height = 54,
  syllables = 3,
  className,
  baseline = false,
}: WaveformProps) {
  const d = useMemo(
    () => buildWavePath({ seed, width, height, tone, syllables }),
    [seed, width, height, tone, syllables],
  );
  return (
    <svg
      className={`waveform waveform-${tone}${tone === 'unresolved' ? ' is-dashed' : ''}${className ? ` ${className}` : ''}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {(baseline || tone === 'unresolved') && (
        <line
          className="waveform-baseline"
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          strokeDasharray="2 5"
        />
      )}
      <path d={d} fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
