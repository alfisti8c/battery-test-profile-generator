import { v4 as uuidv4 } from 'uuid';
import type { TestProfile, TestProcedureVersion } from '../types/testProfile.ts';

const STORAGE_KEY = 'btpg_versions';

function readVersions(): TestProcedureVersion[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeVersions(versions: TestProcedureVersion[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(versions));
}

export function getAllVersions(): TestProcedureVersion[] {
  return readVersions().sort((a, b) => b.versionNumber - a.versionNumber);
}

export function saveVersion(
  profile: TestProfile,
  procedureText: string,
  notes?: string,
): TestProcedureVersion {
  const versions = readVersions();
  const maxVersion = versions.reduce((max, v) => Math.max(max, v.versionNumber), 0);

  const newVersion: TestProcedureVersion = {
    id: uuidv4(),
    profileSnapshot: JSON.parse(JSON.stringify(profile)),
    procedureText,
    versionNumber: maxVersion + 1,
    createdAt: new Date().toISOString(),
    notes,
  };

  versions.push(newVersion);
  writeVersions(versions);
  return newVersion;
}

export function getVersion(id: string): TestProcedureVersion | null {
  return readVersions().find((v) => v.id === id) ?? null;
}

export function deleteVersion(id: string): void {
  const versions = readVersions().filter((v) => v.id !== id);
  writeVersions(versions);
}
