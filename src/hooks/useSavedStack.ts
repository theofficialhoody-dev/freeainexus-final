import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'freeainexus_saved';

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

export function useSavedStack() {
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    setSavedIds(readSavedIds());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setSavedIds(readSavedIds());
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

  const isSaved = useCallback(
    (id: string) => savedIds.includes(id),
    [savedIds]
  );

  return {
    savedIds,
    savedCount: savedIds.length,
    toggleSaved,
    saveMany,
    isSaved,
  };
}
