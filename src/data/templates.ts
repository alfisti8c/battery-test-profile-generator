import type { ProfilePoint } from '../types/testProfile.ts';

/**
 * CC-CV (Constant Current - Constant Voltage) charging template.
 * Normalised to a 60-minute charging window.
 * CC phase: 0-40 min at full charging power, SOC ramps linearly.
 * CV phase: 40-60 min, power tapers as voltage held constant, SOC approaches max.
 */
export function getCcCvElectricalPoints(
  durationMinutes: number,
  maxPowerKw: number,
): ProfilePoint[] {
  const d = durationMinutes * 60;
  const ccEnd = d * 0.67;
  return [
    { timeSeconds: 0, value: maxPowerKw },
    { timeSeconds: ccEnd, value: maxPowerKw },
    { timeSeconds: ccEnd + (d - ccEnd) * 0.25, value: maxPowerKw * 0.6 },
    { timeSeconds: ccEnd + (d - ccEnd) * 0.5, value: maxPowerKw * 0.35 },
    { timeSeconds: ccEnd + (d - ccEnd) * 0.75, value: maxPowerKw * 0.15 },
    { timeSeconds: d, value: maxPowerKw * 0.05 },
  ];
}

export function getCcCvSocPoints(
  durationMinutes: number,
  socStart: number,
  socEnd: number,
): ProfilePoint[] {
  const d = durationMinutes * 60;
  const ccEnd = d * 0.67;
  const socRange = socEnd - socStart;
  return [
    { timeSeconds: 0, value: socStart },
    { timeSeconds: ccEnd, value: socStart + socRange * 0.8 },
    { timeSeconds: ccEnd + (d - ccEnd) * 0.5, value: socStart + socRange * 0.93 },
    { timeSeconds: d, value: socEnd },
  ];
}

/**
 * WLTP (Worldwide Harmonised Light Vehicle Test Procedure) drive cycle snippet.
 * Simplified representation: repeated acceleration-cruise-deceleration segments
 * normalised to the given duration. Uses positive power (discharge convention).
 */
export function getWltpElectricalPoints(
  durationMinutes: number,
  peakPowerKw: number,
): ProfilePoint[] {
  const d = durationMinutes * 60;
  const points: ProfilePoint[] = [];
  const segments = 8;
  const segLen = d / segments;

  for (let i = 0; i < segments; i++) {
    const base = i * segLen;
    const isHighSpeed = i >= segments / 2;
    const peak = isHighSpeed ? peakPowerKw : peakPowerKw * 0.6;

    points.push({ timeSeconds: base, value: 0 });
    points.push({ timeSeconds: base + segLen * 0.15, value: peak });
    points.push({ timeSeconds: base + segLen * 0.45, value: peak * 0.7 });
    points.push({ timeSeconds: base + segLen * 0.7, value: peak * 0.85 });
    points.push({ timeSeconds: base + segLen * 0.85, value: -peak * 0.3 });
    points.push({ timeSeconds: base + segLen, value: 0 });
  }

  return points;
}

export function getWltpSocPoints(
  durationMinutes: number,
  socStart: number,
  socEnd: number,
): ProfilePoint[] {
  const d = durationMinutes * 60;
  const socRange = socStart - socEnd;
  const nPoints = 10;
  const points: ProfilePoint[] = [];

  for (let i = 0; i <= nPoints; i++) {
    const t = (i / nPoints) * d;
    const decay = 1 - Math.pow(i / nPoints, 0.8);
    points.push({ timeSeconds: t, value: socEnd + socRange * decay });
  }

  return points;
}
