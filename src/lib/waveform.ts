/**
 * Deterministic waveform drawing used by the hero figure, the live demo passage,
 * and the demo take cards. Seeded, so every render and screenshot is identical.
 * The drawing is illustrative (not audio analysis); text labels carry the result.
 */

export type WaveTone = 'raw' | 'resolved' | 'unresolved';

export type WaveOptions = {
  seed: number;
  width: number;
  height: number;
  tone: WaveTone;
  syllables?: number;
};

export type WavePoint = { x: number; y: number };

/** Small seeded PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function buildWavePoints(options: WaveOptions): WavePoint[] {
  const { seed, width, height, tone } = options;
  const syllables = options.syllables ?? 3;
  const random = mulberry32(seed);
  const mid = height / 2;
  const maxAmp = height / 2 - 2;
  const sampleCount = 150;
  const points: WavePoint[] = [];

  for (let i = 0; i <= sampleCount; i += 1) {
    const t = i / sampleCount;
    const phase = (t * syllables) % 1;
    const bump = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, phase))), 0.7);
    const cycles = tone === 'raw' ? 23 : 17;
    const carrier = Math.sin(t * Math.PI * 2 * cycles + seed * 0.13);
    let amp: number;

    if (tone === 'resolved') {
      // Clean spindles: three tidy bursts, each the same shape.
      const spindle = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, phase))), 1.15);
      amp = maxAmp * 0.84 * spindle * carrier;
    } else {
      // Jagged: irregular amplitude, spiky carrier, and one swallowed syllable.
      const jitter = 0.62 + random() * 1.15;
      const dropout = t > 0.44 && t < 0.57 ? 0.14 : 1;
      const unevenCarrier = 0.5 + 0.5 * Math.abs(carrier);
      const shape = carrier >= 0 ? 0.86 : -0.94;
      const scale = tone === 'unresolved' ? 0.72 : 1;
      amp = maxAmp * scale * bump * dropout * jitter * unevenCarrier * shape;
    }
    const y = Math.min(height - 1, Math.max(1, mid - amp));
    points.push({ x: round2(t * width), y: round2(y) });
  }
  return points;
}

export function pointsToPath(points: WavePoint[]): string {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`)
    .join(' ');
}

export function buildWavePath(options: WaveOptions): string {
  return pointsToPath(buildWavePoints(options));
}

/** Path for a tiny decorative waveform thumbnail (fixed viewBox 120x28). */
export function thumbnailPath(seed: number): string {
  return buildWavePath({ seed, width: 120, height: 28, tone: 'raw', syllables: 2 });
}
