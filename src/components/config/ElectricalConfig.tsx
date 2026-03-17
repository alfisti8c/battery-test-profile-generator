import { useTestProfile } from '../../context/TestProfileContext.tsx';
import type { TestCategoryConfig, ProfileSource, CcCvConfig, CcDchConfig, CcEndConditionType, CcDchEndConditionType, CvEndConditionType } from '../../types/testProfile.ts';
import CsvUpload from './CsvUpload.tsx';
import { getCumulativeTimeForCategory } from '../plot/plotUtils.ts';
import { getWltpElectricalPoints } from '../../data/templates.ts';

interface Props {
  category: TestCategoryConfig;
}

const PROFILE_OPTIONS: { value: ProfileSource; label: string }[] = [
  { value: 'constant', label: 'Constant' },
  { value: 'template_cc_dch', label: 'CC-Dch' },
  { value: 'linear', label: 'Linear Ramp' },
  { value: 'csv_import', label: 'CSV Import' },
  { value: 'template_cc_cv', label: 'CC-CV Charge' },
  { value: 'template_wltp', label: 'WLTP Template' },
];

const CC_DCH_END_OPTIONS: { value: CcDchEndConditionType; label: string; unit: string }[] = [
  { value: 'min_cell_voltage', label: 'Min-cell Voltage', unit: 'V' },
  { value: 'min_pack_voltage', label: 'Min-Pack Voltage', unit: 'V' },
  { value: 'soc_threshold', label: 'SOC Threshold', unit: '%' },
];

const CC_END_OPTIONS: { value: CcEndConditionType; label: string; unit: string }[] = [
  { value: 'max_cell_voltage', label: 'Max Cell Voltage', unit: 'V' },
  { value: 'max_pack_voltage', label: 'Max Pack Voltage', unit: 'V' },
  { value: 'soc_threshold', label: 'SOC Threshold', unit: '%' },
];

const CV_END_OPTIONS: { value: CvEndConditionType; label: string; unit: string }[] = [
  { value: 'min_current', label: 'Min Current', unit: 'A' },
  { value: 'c_rate', label: 'C-Rate (C/N)', unit: '' },
];

function defaultCcCv(): CcCvConfig {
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

function defaultCcDch(): CcDchConfig {
  return {
    dischargeCurrentSetpoint: -150,
    endConditionType: 'min_pack_voltage',
    endConditionValue: 2.8,
    endConditionUnit: 'V',
  };
}

export default function ElectricalConfig({ category }: Props) {
  const { profile, dispatch } = useTestProfile();
  const config = category.electrical;
  const unit = profile.electricalMode === 'power' ? 'kW' : 'A';
  const isCcCv = config.profileSource === 'template_cc_cv';
  const isCcDch = config.profileSource === 'template_cc_dch';
  const ccCv = config.ccCvConfig;
  const ccDch = config.ccDchConfig;

  const handleProfileSourceChange = (source: ProfileSource) => {
    const duration = category.timing.estimatedDurationMinutes;
    let points = config.points;
    let ccCvConfig = config.ccCvConfig;
    let ccDchConfig = config.ccDchConfig;

    if (source === 'template_cc_cv') {
      ccCvConfig = ccCvConfig ?? defaultCcCv();
      points = undefined;
      ccDchConfig = undefined;
    } else if (source === 'template_cc_dch') {
      ccDchConfig = ccDchConfig ?? defaultCcDch();
      points = undefined;
      ccCvConfig = undefined;
    } else if (source === 'template_wltp') {
      points = getWltpElectricalPoints(duration, Math.abs(config.startValue) || 50);
      ccCvConfig = undefined;
      ccDchConfig = undefined;
    } else if (source === 'constant' || source === 'linear' || source === 'csv_import') {
      points = undefined;
      ccCvConfig = undefined;
      ccDchConfig = undefined;
    }

    dispatch({
      type: 'UPDATE_ELECTRICAL',
      categoryId: category.id,
      payload: { profileSource: source, points, ccCvConfig, ccDchConfig },
    });
  };

  const updateCcCv = (patch: Partial<CcCvConfig>) => {
    if (!ccCv) return;
    dispatch({
      type: 'UPDATE_ELECTRICAL',
      categoryId: category.id,
      payload: { ccCvConfig: { ...ccCv, ...patch } },
    });
  };

  const updateCcDch = (patch: Partial<CcDchConfig>) => {
    if (!ccDch) return;
    dispatch({
      type: 'UPDATE_ELECTRICAL',
      categoryId: category.id,
      payload: { ccDchConfig: { ...ccDch, ...patch } },
    });
  };

  const { startSeconds, endSeconds } = getCumulativeTimeForCategory(profile, category);
  const durationSec = endSeconds - startSeconds;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">
          Electrical Load ({unit})
        </h4>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) =>
              dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { enabled: e.target.checked } })
            }
            className="rounded border-gray-300"
          />
          Enabled
        </label>
      </div>

      {config.enabled && (
        <>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Profile Type</label>
            <select
              value={config.profileSource}
              onChange={(e) => handleProfileSourceChange(e.target.value as ProfileSource)}
              className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              {PROFILE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* CC-CV Configuration */}
          {isCcCv && ccCv && (
            <div className="space-y-3 bg-red-50/50 border border-red-100 rounded-lg p-3">
              <h5 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">CC-CV Charge Profile</h5>

              {/* CC Phase */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-gray-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  CC Phase (Constant Current)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-0.5">Current Setpoint (A)</label>
                    <input
                      type="number"
                      value={ccCv.ccCurrentSetpoint}
                      onChange={(e) => updateCcCv({ ccCurrentSetpoint: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={1}
                    />
                    <span className="text-xs text-gray-400">Positive = charging into pack</span>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-0.5">CC Duration (%)</label>
                    <input
                      type="number"
                      value={Math.round(ccCv.ccPhaseFraction * 100)}
                      onChange={(e) => updateCcCv({ ccPhaseFraction: Math.min(0.95, Math.max(0.1, (parseFloat(e.target.value) || 65) / 100)) })}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={5}
                      min={10}
                      max={95}
                    />
                    <span className="text-xs text-gray-400">% of total charge window</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-0.5">CC End Condition</label>
                    <select
                      value={ccCv.ccEndConditionType}
                      onChange={(e) => {
                        const type = e.target.value as CcEndConditionType;
                        const opt = CC_END_OPTIONS.find((o) => o.value === type)!;
                        updateCcCv({ ccEndConditionType: type, ccEndConditionUnit: opt.unit });
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {CC_END_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-0.5">
                      Threshold ({ccCv.ccEndConditionUnit})
                    </label>
                    <input
                      type="number"
                      value={ccCv.ccEndConditionValue}
                      onChange={(e) => updateCcCv({ ccEndConditionValue: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={0.01}
                    />
                  </div>
                </div>
              </div>

              {/* CV Phase */}
              <div className="space-y-2 pt-2 border-t border-red-100">
                <div className="text-xs font-medium text-gray-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  CV Phase (Constant Voltage)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-0.5">CV End Condition</label>
                    <select
                      value={ccCv.cvEndConditionType}
                      onChange={(e) => {
                        const type = e.target.value as CvEndConditionType;
                        const opt = CV_END_OPTIONS.find((o) => o.value === type)!;
                        updateCcCv({ cvEndConditionType: type, cvEndConditionUnit: opt.unit });
                      }}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    >
                      {CV_END_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-0.5">
                      {ccCv.cvEndConditionType === 'c_rate' ? 'C/N value (e.g. 10 for C/10)' : 'Current (A)'}
                    </label>
                    <input
                      type="number"
                      value={ccCv.cvEndConditionType === 'c_rate' ? ccCv.cvEndConditionValue : ccCv.cvEndConditionValue}
                      onChange={(e) => updateCcCv({ cvEndConditionValue: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      step={ccCv.cvEndConditionType === 'c_rate' ? 1 : 0.5}
                    />
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="text-xs text-gray-500 bg-white rounded p-2 border border-gray-100">
                <span className="font-medium">Profile:</span> CC at {Math.abs(ccCv.ccCurrentSetpoint)}A until{' '}
                {CC_END_OPTIONS.find((o) => o.value === ccCv.ccEndConditionType)?.label} = {ccCv.ccEndConditionValue}{ccCv.ccEndConditionUnit},
                then CV until{' '}
                {ccCv.cvEndConditionType === 'c_rate'
                  ? `C/${ccCv.cvEndConditionValue}`
                  : `|I| < ${Math.abs(ccCv.cvEndConditionValue)}A`
                }
              </div>
            </div>
          )}

          {/* CC-Dch (Constant Current Discharge) Configuration */}
          {isCcDch && ccDch && (
            <div className="space-y-3 bg-amber-50/50 border border-amber-100 rounded-lg p-3">
              <h5 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">CC-Dch Profile</h5>
              <p className="text-xs text-gray-600">Discharge at constant current until end condition is met; then current returns to 0 A.</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Start Value ({unit})</label>
                  <input
                    type="number"
                    value={config.startValue}
                    onChange={(e) =>
                      dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { startValue: parseFloat(e.target.value) || 0 } })
                    }
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    step={1}
                  />
                  <span className="text-xs text-gray-400">Typically 0 at phase start</span>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Discharge Current ({unit})</label>
                  <input
                    type="number"
                    value={ccDch.dischargeCurrentSetpoint}
                    onChange={(e) => updateCcDch({ dischargeCurrentSetpoint: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    step={1}
                    min={0}
                  />
                  <span className="text-xs text-gray-400">Negative = discharge</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">End Condition</label>
                  <select
                    value={ccDch.endConditionType}
                    onChange={(e) => {
                      const type = e.target.value as CcDchEndConditionType;
                      const opt = CC_DCH_END_OPTIONS.find((o) => o.value === type)!;
                      updateCcDch({ endConditionType: type, endConditionUnit: opt.unit });
                    }}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {CC_DCH_END_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Threshold ({ccDch.endConditionUnit})</label>
                  <input
                    type="number"
                    value={ccDch.endConditionValue}
                    onChange={(e) => updateCcDch({ endConditionValue: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    step={0.01}
                  />
                </div>
              </div>
              <div className="text-xs text-gray-500 bg-white rounded p-2 border border-gray-100">
                <span className="font-medium">Profile:</span> Discharge at {Math.abs(ccDch.dischargeCurrentSetpoint)}{unit} until{' '}
                {CC_DCH_END_OPTIONS.find((o) => o.value === ccDch.endConditionType)?.label} = {ccDch.endConditionValue}{ccDch.endConditionUnit}, then 0{unit}.
              </div>
            </div>
          )}

          {/* Standard config for linear / csv_import / wltp (not CC-CV, not CC-Dch) */}
          {!isCcCv && !isCcDch && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Start Value ({unit})</label>
                  <input
                    type="number"
                    value={config.startValue}
                    onChange={(e) =>
                      dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { startValue: parseFloat(e.target.value) || 0 } })
                    }
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    step={0.1}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">End Value ({unit})</label>
                  <input
                    type="number"
                    value={config.endValue}
                    onChange={(e) =>
                      dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { endValue: parseFloat(e.target.value) || 0 } })
                    }
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    step={0.1}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-500 mb-1">Tolerance (± {unit})</label>
                <input
                  type="number"
                  value={config.tolerance ?? 0}
                  onChange={(e) =>
                    dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { tolerance: parseFloat(e.target.value) || 0 } })
                  }
                  className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  step={0.1}
                  min={0}
                />
              </div>

              {config.profileSource === 'linear' && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Ramp Rate ({unit}/min)</label>
                  <input
                    type="number"
                    value={config.rampRatePerMinute ?? ''}
                    onChange={(e) =>
                      dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { rampRatePerMinute: parseFloat(e.target.value) || undefined } })
                    }
                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                    step={0.1}
                    placeholder="Auto-calculated from values and duration"
                  />
                </div>
              )}

              {config.profileSource === 'csv_import' && (
                <CsvUpload
                  onImport={(points) =>
                    dispatch({ type: 'UPDATE_ELECTRICAL', categoryId: category.id, payload: { points } })
                  }
                  durationSeconds={durationSec}
                />
              )}

              {config.points && config.points.length > 0 && (
                <div className="text-xs text-gray-500 bg-gray-50 rounded p-2">
                  {config.points.length} profile points defined
                  (0s to {Math.round(config.points[config.points.length - 1].timeSeconds)}s)
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
