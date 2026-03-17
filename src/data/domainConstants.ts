/**
 * Domain constants for EV battery testing.
 *
 * Assumptions:
 * - SOC range: 0-100%, typical test window 10-90%
 * - Pack voltage: 200-800V (BEV packs, varies by chemistry and series config)
 * - Power: -350kW (charging, negative convention) to +350kW (discharging)
 * - Current: -500A to +500A
 * - Ambient temperature: -40 to +60 degC (climatic chamber range)
 * - Fluid temperature: -40 to +80 degC (coolant chiller/heater range)
 * - Fluid flowrate: 0-30 kg/h per module (glycol-water coolant)
 * - Sign convention: Charging = negative power (into pack), Discharging = positive (out of pack)
 */

export const DOMAIN = {
  soc: { min: 0, max: 100, defaultStart: 50, defaultEnd: 50, unit: '%', tolerance: 1 },
  voltage: { min: 200, max: 800, defaultStart: 400, defaultEnd: 400, unit: 'V', tolerance: 2 },
  power: { min: -350, max: 350, defaultStart: 0, defaultEnd: 0, unit: 'kW', tolerance: 0.5 },
  current: { min: -500, max: 500, defaultStart: 0, defaultEnd: 0, unit: 'A', tolerance: 1 },
  ambientTemp: { min: -40, max: 60, defaultStart: 25, defaultEnd: 25, unit: '°C', tolerance: 2 },
  fluidTemp: { min: -40, max: 80, defaultStart: 25, defaultEnd: 25, unit: '°C', tolerance: 2 },
  flowrate: { min: 0, max: 30, defaultStart: 10, defaultEnd: 10, unit: 'kg/h', tolerance: 0.5 },
} as const;

export const DEFAULT_TIMING: Record<string, { duration: number; critical: boolean; min?: number; max?: number }> = {
  pre_test_conditioning: { duration: 60, critical: true, min: 30, max: 120 },
  pre_test_thermal_stabilisation: { duration: 30, critical: true, min: 15, max: 60 },
  charge_profile: { duration: 60, critical: false, min: 5, max: 480 },
  thermal_stabilisation: { duration: 30, critical: true, min: 15, max: 60 },
  discharge_profile: { duration: 60, critical: false, min: 5, max: 480 },
  post_test_conditioning: { duration: 30, critical: true, min: 15, max: 60 },
  charging_profile: { duration: 60, critical: false, min: 5, max: 480 },
  discharging_profile: { duration: 60, critical: false, min: 5, max: 480 },
  post_test_thermal_stabilisation: { duration: 30, critical: true, min: 15, max: 60 },
};

export const PLOT_COLORS = {
  electrical: { line: '#ef4444', fill: 'rgba(239,68,68,0.08)', region: 'rgba(254,226,226,0.5)' },
  soc: { line: '#22c55e', fill: 'rgba(34,197,94,0.08)', region: 'rgba(220,252,231,0.5)' },
  ambientTemp: { line: '#1d4ed8', fill: 'rgba(29,78,216,0.08)' },
  fluidTemp: { line: '#3b82f6', fill: 'rgba(59,130,246,0.08)' },
  flowrate: { line: '#111827', fill: 'rgba(17,24,39,0.08)' },
  categoryBg: {
    pre_test_conditioning: 'rgba(241,245,249,0.5)',
    pre_test_thermal_stabilisation: 'rgba(241,245,249,0.5)',
    charge_profile: 'rgba(254,226,226,0.35)',
    thermal_stabilisation: 'rgba(241,245,249,0.5)',
    discharge_profile: 'rgba(254,226,226,0.35)',
    post_test_conditioning: 'rgba(241,245,249,0.5)',
    charging_profile: 'rgba(254,226,226,0.35)',
    discharging_profile: 'rgba(254,226,226,0.35)',
    post_test_thermal_stabilisation: 'rgba(241,245,249,0.5)',
  },
} as const;
