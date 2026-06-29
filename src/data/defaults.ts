import { v4 as uuidv4 } from 'uuid';
import type {
  TestProfile,
  TestCategoryConfig,
  TestCategoryName,
  InputWindowConfig,
  EnvironmentConfig,
  CategoryTiming,
  CcCvConfig,
  CcDchConfig,
} from '../types/testProfile.ts';
import { CATEGORY_ORDER, CATEGORY_DISPLAY_NAMES } from '../types/testProfile.ts';
import { DOMAIN, DEFAULT_TIMING } from './domainConstants.ts';

function createDefaultCcCvConfig(): CcCvConfig {
  return {
    ccCurrentSetpoint: 150,
    ccEndConditionType: 'max_cell_voltage',
    ccEndConditionValue: 4.2,
    ccEndConditionUnit: 'V',
    cvEndConditionType: 'min_current',
    cvEndConditionValue: 5,
    cvEndConditionUnit: 'A',
    ccPhaseFraction: 0.65,
  };
}

function createDefaultCcDchConfig(): CcDchConfig {
  return {
    dischargeCurrentSetpoint: -150,
    endConditionType: 'min_pack_voltage',
    endConditionValue: 2.8,
    endConditionUnit: 'V',
  };
}

function createElectricalConfig(categoryName: TestCategoryName): InputWindowConfig {
  const isCharging = categoryName === 'charging_profile' || categoryName === 'charge_profile';
  const isDischarging = categoryName === 'discharging_profile' || categoryName === 'discharge_profile';
  const isThermalStab =
    categoryName === 'thermal_stabilisation' ||
    categoryName === 'pre_test_thermal_stabilisation' ||
    categoryName === 'post_test_thermal_stabilisation';

  const base: InputWindowConfig = {
    enabled: true,
    units: 'kW',
    startValue: isCharging ? -50 : isDischarging ? 0 : 0,
    endValue: isCharging ? -50 : isDischarging ? 0 : 0,
    profileSource: isThermalStab ? 'constant' : 'template_cc_dch',
    tolerance: DOMAIN.power.tolerance,
    minBound: DOMAIN.power.min,
    maxBound: DOMAIN.power.max,
    ccDchConfig: isThermalStab ? undefined : createDefaultCcDchConfig(),
  };

  if (isCharging) {
    base.profileSource = 'template_cc_cv';
    base.ccCvConfig = createDefaultCcCvConfig();
    base.ccDchConfig = undefined;
    base.startValue = 150;
    base.endValue = 5;
  }

  if (isThermalStab) {
    base.startValue = 0;
    base.endValue = 0;
  }

  return base;
}

function createSocConfig(categoryName: TestCategoryName): InputWindowConfig {
  const startValues: Record<string, number> = {
    pre_test_conditioning: 50,
    pre_test_thermal_stabilisation: 50,
    charge_profile: 10,
    charging_profile: 10,
    thermal_stabilisation: 90,
    discharge_profile: 90,
    discharging_profile: 90,
    post_test_conditioning: 10,
    post_test_thermal_stabilisation: 10,
  };
  const endValues: Record<string, number> = {
    pre_test_conditioning: 10,
    pre_test_thermal_stabilisation: 10,
    charge_profile: 90,
    charging_profile: 90,
    thermal_stabilisation: 90,
    discharge_profile: 10,
    discharging_profile: 10,
    post_test_conditioning: 10,
    post_test_thermal_stabilisation: 10,
  };

  return {
    enabled: true,
    units: '%',
    startValue: startValues[categoryName],
    endValue: endValues[categoryName],
    profileSource: ['thermal_stabilisation', 'post_test_conditioning', 'post_test_thermal_stabilisation', 'pre_test_thermal_stabilisation'].includes(categoryName)
      ? 'constant'
      : 'linear',
    tolerance: DOMAIN.soc.tolerance,
    minBound: DOMAIN.soc.min,
    maxBound: DOMAIN.soc.max,
  };
}

function createEnvironmentConfig(): EnvironmentConfig {
  return {
    ambientTemperature: {
      enabled: true,
      units: '°C',
      startValue: DOMAIN.ambientTemp.defaultStart,
      endValue: DOMAIN.ambientTemp.defaultEnd,
      profileSource: 'constant',
      tolerance: DOMAIN.ambientTemp.tolerance,
      minBound: DOMAIN.ambientTemp.min,
      maxBound: DOMAIN.ambientTemp.max,
    },
    fluidTemperature: {
      enabled: true,
      units: '°C',
      startValue: DOMAIN.fluidTemp.defaultStart,
      endValue: DOMAIN.fluidTemp.defaultEnd,
      profileSource: 'constant',
      tolerance: DOMAIN.fluidTemp.tolerance,
      minBound: DOMAIN.fluidTemp.min,
      maxBound: DOMAIN.fluidTemp.max,
    },
    fluidFlowrate: {
      enabled: true,
      units: 'kg/h',
      startValue: DOMAIN.flowrate.defaultStart,
      endValue: DOMAIN.flowrate.defaultEnd,
      profileSource: 'constant',
      tolerance: DOMAIN.flowrate.tolerance,
      minBound: DOMAIN.flowrate.min,
      maxBound: DOMAIN.flowrate.max,
    },
  };
}

function createCategoryTiming(categoryName: TestCategoryName): CategoryTiming {
  const t = DEFAULT_TIMING[categoryName];
  return {
    estimatedDurationMinutes: t.duration,
    isTimingCritical: t.critical,
    minDurationMinutes: t.min,
    maxDurationMinutes: t.max,
  };
}

function createCategory(name: TestCategoryName, index: number): TestCategoryConfig {
  return {
    id: uuidv4(),
    name,
    displayName: CATEGORY_DISPLAY_NAMES[name],
    orderIndex: index,
    electrical: createElectricalConfig(name),
    soc: createSocConfig(name),
    environment: createEnvironmentConfig(),
    timing: createCategoryTiming(name),
    enabled: true,
  };
}

function createDefaultDut(): import('../types/testProfile.ts').DutSpec {
  return {
    capacityAh: 150,   // matches default ccCurrentSetpoint=150 A → 1C at 150 Ah
    vMax: 4.2,
    vMin: 2.8,
  };
}

export function createDefaultProfile(): TestProfile {
  const categories = CATEGORY_ORDER.map((name, i) => createCategory(name, i));
  return {
    id: uuidv4(),
    name: 'New Battery Test Profile',
    description: '',
    categories: categories.map((cat) => ({
      ...cat,
      electrical: { ...cat.electrical, units: 'A' },
    })),
    electricalMode: 'current',
    socMode: 'soc',
    repeatCycleCount: 1,
    dut: createDefaultDut(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
  };
}
