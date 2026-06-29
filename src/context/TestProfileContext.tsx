import { createContext, useContext, useReducer, type ReactNode, type Dispatch } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type {
  TestProfile,
  TestCategoryConfig,
  InputWindowConfig,
  EnvironmentConfig,
  CategoryTiming,
  ElectricalMode,
  SocMode,
} from '../types/testProfile.ts';
import { createDefaultProfile } from '../data/defaults.ts';
import { DOMAIN } from '../data/domainConstants.ts';

type Action =
  | { type: 'SET_PROFILE'; payload: TestProfile }
  | { type: 'SET_NAME'; payload: string }
  | { type: 'SET_DESCRIPTION'; payload: string }
  | { type: 'UPDATE_ELECTRICAL'; categoryId: string; payload: Partial<InputWindowConfig> }
  | { type: 'UPDATE_SOC'; categoryId: string; payload: Partial<InputWindowConfig> }
  | { type: 'UPDATE_ENVIRONMENT'; categoryId: string; field: keyof EnvironmentConfig; payload: Partial<InputWindowConfig> }
  | { type: 'UPDATE_TIMING'; categoryId: string; payload: Partial<CategoryTiming> }
  | { type: 'SET_CATEGORY_ENABLED'; categoryId: string; enabled: boolean }
  | { type: 'SET_ELECTRICAL_MODE'; payload: ElectricalMode }
  | { type: 'SET_SOC_MODE'; payload: SocMode }
  | { type: 'SET_REPEAT_COUNT'; payload: number }
  | { type: 'SET_DUT'; payload: Partial<import('../types/testProfile.ts').DutSpec> }
  | { type: 'REORDER_CATEGORIES'; payload: string[] }
  | { type: 'DUPLICATE_CATEGORY'; categoryId: string }
  | { type: 'DELETE_CATEGORY'; categoryId: string }
  | { type: 'SET_CATEGORY_DISPLAY_NAME'; categoryId: string; payload: string };

function mapCategory(
  profile: TestProfile,
  categoryId: string,
  fn: (cat: TestProfile['categories'][number]) => TestProfile['categories'][number],
): TestProfile {
  return {
    ...profile,
    updatedAt: new Date().toISOString(),
    categories: profile.categories.map((cat) =>
      cat.id === categoryId ? fn(cat) : cat,
    ),
  };
}

function profileReducer(state: TestProfile, action: Action): TestProfile {
  switch (action.type) {
    case 'SET_PROFILE':
      return {
        ...action.payload,
        dut: action.payload.dut ?? { capacityAh: 150, vMax: 4.2, vMin: 2.8 },
      };

    case 'SET_NAME':
      return { ...state, name: action.payload, updatedAt: new Date().toISOString() };

    case 'SET_DESCRIPTION':
      return { ...state, description: action.payload, updatedAt: new Date().toISOString() };

    case 'UPDATE_ELECTRICAL':
      return mapCategory(state, action.categoryId, (cat) => ({
        ...cat,
        electrical: { ...cat.electrical, ...action.payload },
      }));

    case 'UPDATE_SOC':
      return mapCategory(state, action.categoryId, (cat) => ({
        ...cat,
        soc: { ...cat.soc, ...action.payload },
      }));

    case 'UPDATE_ENVIRONMENT':
      return mapCategory(state, action.categoryId, (cat) => ({
        ...cat,
        environment: {
          ...cat.environment,
          [action.field]: { ...cat.environment[action.field], ...action.payload },
        },
      }));

    case 'UPDATE_TIMING':
      return mapCategory(state, action.categoryId, (cat) => ({
        ...cat,
        timing: { ...cat.timing, ...action.payload },
      }));

    case 'SET_CATEGORY_ENABLED':
      return mapCategory(state, action.categoryId, (cat) => ({
        ...cat,
        enabled: action.enabled,
      }));

    case 'SET_ELECTRICAL_MODE': {
      const units = action.payload === 'power' ? 'kW' : 'A';
      const d = action.payload === 'power' ? DOMAIN.power : DOMAIN.current;
      return {
        ...state,
        electricalMode: action.payload,
        updatedAt: new Date().toISOString(),
        categories: state.categories.map((cat) => ({
          ...cat,
          electrical: {
            ...cat.electrical,
            units,
            minBound: d.min,
            maxBound: d.max,
            tolerance: d.tolerance,
          },
        })),
      };
    }

    case 'SET_SOC_MODE': {
      const units = action.payload === 'soc' ? '%' : 'V';
      const d = action.payload === 'soc' ? DOMAIN.soc : DOMAIN.voltage;
      return {
        ...state,
        socMode: action.payload,
        updatedAt: new Date().toISOString(),
        categories: state.categories.map((cat) => ({
          ...cat,
          soc: {
            ...cat.soc,
            units,
            minBound: d.min,
            maxBound: d.max,
            tolerance: d.tolerance,
          },
        })),
      };
    }

    case 'SET_REPEAT_COUNT':
      return { ...state, repeatCycleCount: Math.max(1, action.payload), updatedAt: new Date().toISOString() };

    case 'SET_DUT':
      return {
        ...state,
        dut: { ...state.dut, ...action.payload },
        updatedAt: new Date().toISOString(),
      };

    case 'REORDER_CATEGORIES': {
      const idOrder = action.payload;
      const reordered = idOrder
        .map((id) => state.categories.find((c) => c.id === id))
        .filter(Boolean) as TestProfile['categories'];
      return {
        ...state,
        updatedAt: new Date().toISOString(),
        categories: reordered.map((cat, i) => ({ ...cat, orderIndex: i })),
      };
    }

    case 'DUPLICATE_CATEGORY': {
      const idx = state.categories.findIndex((c) => c.id === action.categoryId);
      if (idx === -1) return state;
      const source = state.categories[idx];
      const clone: TestCategoryConfig = {
        ...JSON.parse(JSON.stringify(source)),
        id: uuidv4(),
        orderIndex: idx + 1,
      };
      const categories = [
        ...state.categories.slice(0, idx + 1),
        clone,
        ...state.categories.slice(idx + 1),
      ].map((cat, i) => ({ ...cat, orderIndex: i }));
      return {
        ...state,
        updatedAt: new Date().toISOString(),
        categories,
      };
    }

    case 'DELETE_CATEGORY': {
      if (state.categories.length <= 1) return state;
      const categories = state.categories.filter((c) => c.id !== action.categoryId);
      return {
        ...state,
        updatedAt: new Date().toISOString(),
        categories: categories.map((cat, i) => ({ ...cat, orderIndex: i })),
      };
    }

    case 'SET_CATEGORY_DISPLAY_NAME':
      return mapCategory(state, action.categoryId, (cat) => ({
        ...cat,
        displayName: (action.payload ?? cat.displayName).trim() || cat.displayName,
      }));

    default:
      return state;
  }
}

interface TestProfileContextValue {
  profile: TestProfile;
  dispatch: Dispatch<Action>;
}

const TestProfileContext = createContext<TestProfileContextValue | null>(null);

export function TestProfileProvider({ children }: { children: ReactNode }) {
  const [profile, dispatch] = useReducer(profileReducer, null, createDefaultProfile);

  return (
    <TestProfileContext.Provider value={{ profile, dispatch }}>
      {children}
    </TestProfileContext.Provider>
  );
}

export function useTestProfile(): TestProfileContextValue {
  const ctx = useContext(TestProfileContext);
  if (!ctx) throw new Error('useTestProfile must be used within TestProfileProvider');
  return ctx;
}

export type { Action };
