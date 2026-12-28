import type { HoloCardConfig, SavedCardEntry } from '../types/holocard';
import { normalizeHoloCardConfig } from './cardTemplates';

const LIBRARY_KEY = 'holocard_saved_library_v2';

export function listSavedCards(): SavedCardEntry[] {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedCardEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry) => ({
        ...entry,
        config: normalizeHoloCardConfig(entry.config),
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveCardToLibrary(config: HoloCardConfig): SavedCardEntry[] {
  const current = listSavedCards();
  const slug = config.profile.slug || 'card';
  const name = config.profile.businessName.trim() || 'Untitled Card';
  const existingIdx = current.findIndex((item) => item.id === slug);

  const nextEntry: SavedCardEntry = {
    id: slug,
    name,
    updatedAt: Date.now(),
    config,
  };

  const nextList =
    existingIdx >= 0
      ? current.map((item, i) => (i === existingIdx ? nextEntry : item))
      : [nextEntry, ...current];

  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(nextList.slice(0, 24)));
  } catch {
    // Ignore storage quota issues gracefully
  }
  return listSavedCards();
}

export function deleteSavedCard(id: string): SavedCardEntry[] {
  const next = listSavedCards().filter((item) => item.id !== id);
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function exportCardJson(config: HoloCardConfig): void {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${config.profile.slug || 'holocard'}.holocard.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importCardJson(file: File): Promise<HoloCardConfig> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<HoloCardConfig>;
  if (!parsed?.profile || !parsed?.design) {
    throw new Error('This file is not a valid .holocard.json backup.');
  }
  return normalizeHoloCardConfig(parsed);
}
