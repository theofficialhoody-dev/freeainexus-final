import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'freeainexus_saved';
const LOADOUTS_STORAGE_KEY = 'freeainexus_saved_loadouts';

export interface SavedLoadout {
  id: string;
  label: string;
  summary: string;
  starterPrompt: string;
  toolIds: string[];
  savedAt: string;
}

function readSavedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return Array.from(
        new Set(parsed.filter((item): item is string => typeof item === 'string'))
      );
    }
    return [];
  } catch {
    return [];
  }
}

function writeSavedIds(ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function readSavedLoadouts(): SavedLoadout[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOADOUTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedLoadout =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as SavedLoadout).id === 'string' &&
        typeof (item as SavedLoadout).label === 'string' &&
        Array.isArray((item as SavedLoadout).toolIds)
    );
  } catch {
    return [];
  }
}

function writeSavedLoadouts(loadouts: SavedLoadout[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOADOUTS_STORAGE_KEY, JSON.stringify(loadouts));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function getLoadoutSignature(toolIds: string[]): string {
  return toolIds.slice(0, 3).join(',');
}

export function useSavedStack() {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedLoadouts, setSavedLoadouts] = useState<SavedLoadout[]>([]);

  useEffect(() => {
    setSavedIds(readSavedIds());
    setSavedLoadouts(readSavedLoadouts());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setSavedIds(readSavedIds());
      } else if (e.key === LOADOUTS_STORAGE_KEY) {
        setSavedLoadouts(readSavedLoadouts());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleSaved = useCallback((id: string): boolean => {
    let added = false;
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      added = !exists;
      writeSavedIds(next);
      return next;
    });
    return added;
  }, []);

  const saveMany = useCallback((ids: string[]): number => {
    let addedCount = 0;
    setSavedIds((prev) => {
      const set = new Set(prev);
      for (const id of ids) {
        if (!set.has(id)) {
          set.add(id);
          addedCount += 1;
        }
      }
      if (addedCount === 0) return prev;
      const next = Array.from(set);
      writeSavedIds(next);
      return next;
    });
    return addedCount;
  }, []);

  const saveLoadout = useCallback(
    (entry: Omit<SavedLoadout, 'id' | 'savedAt'>): SavedLoadout => {
      const signature = getLoadoutSignature(entry.toolIds);
      const record: SavedLoadout = {
        ...entry,
        id: signature,
        toolIds: entry.toolIds.slice(0, 3),
        savedAt: new Date().toISOString(),
      };
      setSavedLoadouts((prev) => {
        const filtered = prev.filter((item) => item.id !== signature);
        const next = [record, ...filtered];
        writeSavedLoadouts(next);
        return next;
      });
      return record;
    },
    []
  );

  const removeLoadout = useCallback((id: string) => {
    setSavedLoadouts((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeSavedLoadouts(next);
      return next;
    });
  }, []);

  const isLoadoutSaved = useCallback(
    (toolIds: string[]) => {
      const sig = getLoadoutSignature(toolIds);
      return savedLoadouts.some((item) => item.id === sig);
    },
    [savedLoadouts]
  );

  const isSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds]
  );

  return {
    savedIds,
    savedCount: savedIds.length,
    savedLoadouts,
    savedLoadoutsCount: savedLoadouts.length,
    toggleSaved,
    saveMany,
    saveLoadout,
    removeLoadout,
    isLoadoutSaved,
    isSaved,
  };
}
