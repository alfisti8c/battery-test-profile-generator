export type TestCategoryName =
  | 'pre_test_conditioning'
  | 'pre_test_thermal_stabilisation'
  | 'charge_profile'
  | 'thermal_stabilisation'
  | 'discharge_profile'
  | 'post_test_conditioning'
  // Legacy (kept for backward compatibility)
  | 'charging_profile'
  | 'discharging_profile'
  | 'post_test_thermal_stabilisation';

export type FlowrateUnit = 'kg/h' | 'l/min';

export type ElectricalMode = 'power' | 'current';
export type SocMode = 'soc' | 'voltage';

export type ProfileSource =
  | 'constant'
  | 'linear'
  | 'piecewise'
  | 'csv_import'
  | 'template_cc_cv'
  | 'template_cc_dch'
  | 'template_wltp';

export type CcDchEndConditionType = 'min_cell_voltage' | 'min_pack_voltage' | 'soc_threshold';

export interface CcDchConfig {
  dischargeCurrentSetpoint: number;
  endConditionType: CcDchEndConditionType;
  endConditionValue: number;
  endConditionUnit: string;
}

export interface ProfilePoint {
  timeSeconds: number;
  value: number;
  label?: string;
}

export type CcEndConditionType = 'max_cell_voltage' | 'max_pack_voltage' | 'soc_threshold';
export type CvEndConditionType = 'min_current' | 'c_rate';

export interface CcCvConfig {
  ccCurrentSetpoint: number;
  ccEndConditionType: CcEndConditionType;
  ccEndConditionValue: number;
  ccEndConditionUnit: string;
  cvEndConditionType: CvEndConditionType;
  cvEndConditionValue: number;
  cvEndConditionUnit: string;
  ccPhaseFraction: number;
}

export interface InputWindowConfig {
  enabled: boolean;
  units: string;
  startValue: number;
  endValue: number;
  profileSource: ProfileSource;
  points?: ProfilePoint[];
  rampRatePerMinute?: number;
  tolerance?: number;
  minBound?: number;
  maxBound?: number;
  ccCvConfig?: CcCvConfig;
  ccDchConfig?: CcDchConfig;
}

export interface EnvironmentConfig {
  ambientTemperature: InputWindowConfig;
  fluidTemperature: InputWindowConfig;
  fluidFlowrate: InputWindowConfig;
}

export interface CategoryTiming {
  estimatedDurationMinutes: number;
  isTimingCritical: boolean;
  minDurationMinutes?: number;
  maxDurationMinutes?: number;
  /** Free-text end condition (e.g. "until max. & min batt. temp are within 2 degC of each other") */
  endConditionText?: string;
}

export interface TestCategoryConfig {
  id: string;
  name: TestCategoryName;
  displayName: string;
  orderIndex: number;
  electrical: InputWindowConfig;
  soc: InputWindowConfig;
  environment: EnvironmentConfig;
  timing: CategoryTiming;
  enabled: boolean;
}

/** Device under test — battery capacity & voltage window.
 *  Used by the ESD YAML exporter to convert absolute Amps into
 *  C-rates and to populate Umax/Umin clamps in the Keysight script. */
export interface DutSpec {
  capacityAh: number;
  vMax: number;
  vMin: number;
}

export interface TestProfile {
  id: string;
  name: string;
  description: string;
  categories: TestCategoryConfig[];
  electricalMode: ElectricalMode;
  socMode: SocMode;
  repeatCycleCount: number;
  dut: DutSpec;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface TestProcedureVersion {
  id: string;
  profileSnapshot: TestProfile;
  procedureText: string;
  versionNumber: number;
  createdAt: string;
  notes?: string;
}

export const CATEGORY_DISPLAY_NAMES: Record<TestCategoryName, string> = {
  pre_test_conditioning: 'Pre-Test Conditioning',
  pre_test_thermal_stabilisation: 'Pre-Test Thermal Stabilisation',
  charge_profile: 'Charge Profile',
  thermal_stabilisation: 'Thermal Stabilisation',
  discharge_profile: 'Discharge Profile',
  post_test_conditioning: 'Post-Test Conditioning',
  charging_profile: 'Charging Profile',
  discharging_profile: 'Discharging Profile',
  post_test_thermal_stabilisation: 'Post-Test Thermal Stabilisation',
};

export const CATEGORY_ORDER: TestCategoryName[] = [
  'pre_test_conditioning',
  'pre_test_thermal_stabilisation',
  'charge_profile',
  'thermal_stabilisation',
  'discharge_profile',
  'post_test_thermal_stabilisation',
];
