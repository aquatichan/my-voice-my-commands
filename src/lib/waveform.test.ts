import { describe, expect, it } from 'vitest';
import { buildWavePath, buildWavePoints, mulberry32, pointsToPath, thumbnailPath } from './waveform';

describe('deterministic waveform drawing', () => {
  it('produces the same path for the same seed and tone every time', () => {
    const first = buildWavePath({ seed: 12, width: 230, height: 52, tone: 'raw' });
    const second = buildWavePath({ seed: 12, width: 230, height: 52, tone: 'raw' });
    expect(first).toBe(second);
    expect(thumbnailPath(29)).toBe(thumbnailPath(29));
  });

  it('draws different shapes for raw, resolved, and unresolved signals', () => {
    const raw = buildWavePath({ seed: 11, width: 230, height: 52, tone: 'raw' });
    const resolved = buildWavePath({ seed: 11, width: 230, height: 52, tone: 'resolved' });
    const unresolved = buildWavePath({ seed: 11, width: 230, height: 52, tone: 'unresolved' });
    expect(raw).not.toBe(resolved);
    expect(raw).not.toBe(unresolved);
    expect(resolved).not.toBe(unresolved);
    expect(buildWavePath({ seed: 12, width: 230, height: 52, tone: 'raw' })).not.toBe(raw);
  });

  it('keeps every point inside the viewBox and produces valid path commands', () => {
    for (const tone of ['raw', 'resolved', 'unresolved'] as const) {
      const points = buildWavePoints({ seed: 47, width: 200, height: 40, tone });
      expect(points.length).toBeGreaterThan(50);
      for (const point of points) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(200);
        expect(point.y).toBeGreaterThanOrEqual(1);
        expect(point.y).toBeLessThanOrEqual(39);
      }
      const path = pointsToPath(points);
      expect(path.startsWith('M0 ')).toBe(true);
      expect(path.split('L')).toHaveLength(points.length);
    }
  });

  it('uses a seeded generator that stays in [0, 1)', () => {
    const a = mulberry32(123);
    const b = mulberry32(123);
    for (let i = 0; i < 20; i += 1) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
