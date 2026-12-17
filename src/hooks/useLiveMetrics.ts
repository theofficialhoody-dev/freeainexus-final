import { useCallback, useEffect, useState } from 'react';

const VISITS_UP_URL = 'https://api.counterapi.dev/v1/freeainexus/visits/up';
const VISITS_GET_URL = 'https://api.counterapi.dev/v1/freeainexus/visits';
const LAUNCHES_UP_URL =
  'https://api.counterapi.dev/v1/freeainexus/launches/up';
const LAUNCHES_GET_URL = 'https://api.counterapi.dev/v1/freeainexus/launches';

const SESSION_VISIT_KEY = 'freeainexus_session_visited';
const LOCAL_VISITS_KEY = 'freeainexus_local_visits';
const LOCAL_LAUNCHES_KEY = 'freeainexus_local_launches';

function readLocalInt(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLocalInt(key: string, value: number): void {
  try {
    window.localStorage.setItem(key, String(Math.max(0, value)));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

async function fetchCounter(url: string): Promise<number | null> {
  try {
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { count?: unknown };
    return typeof data.count === 'number' && Number.isFinite(data.count)
      ? data.count
      : null;
  } catch {
    return null;
  }
}

export interface LiveMetricsState {
  visits: number | null;
  launches: number | null;
  isLoading: boolean;
  trackLaunch: () => void;
}

export function useLiveMetrics(): LiveMetricsState {
  const [visits, setVisits] = useState<number | null>(null);
  const [launches, setLaunches] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const init = async () => {
      let alreadyVisitedInSession = false;
      try {
        alreadyVisitedInSession =
          window.sessionStorage.getItem(SESSION_VISIT_KEY) === '1';
      } catch {
        alreadyVisitedInSession = false;
      }

      const [remoteVisits, remoteLaunches] = await Promise.all([
        fetchCounter(alreadyVisitedInSession ? VISITS_GET_URL : VISITS_UP_URL),
        fetchCounter(LAUNCHES_GET_URL),
      ]);

      if (!active) return;

      if (!alreadyVisitedInSession) {
        try {
          window.sessionStorage.setItem(SESSION_VISIT_KEY, '1');
        } catch {
          // Ignore storage restrictions
        }
      }

      if (remoteVisits !== null) {
        setVisits(remoteVisits);
        writeLocalInt(LOCAL_VISITS_KEY, remoteVisits);
      } else {
        const currentLocal = readLocalInt(LOCAL_VISITS_KEY);
        const nextLocal = alreadyVisitedInSession
          ? Math.max(1, currentLocal)
          : currentLocal + 1;
        writeLocalInt(LOCAL_VISITS_KEY, nextLocal);
        setVisits(nextLocal);
      }

      if (remoteLaunches !== null) {
        setLaunches(remoteLaunches);
        writeLocalInt(LOCAL_LAUNCHES_KEY, remoteLaunches);
      } else {
        setLaunches(readLocalInt(LOCAL_LAUNCHES_KEY));
      }

      setIsLoading(false);
    };

    void init();

    return () => {
      active = false;
    };
  }, []);

  const trackLaunch = useCallback(() => {
    // Optimistically reflect local state immediately, then reconcile with CounterAPI
    setLaunches((prev) => {
      const next = (prev ?? readLocalInt(LOCAL_LAUNCHES_KEY)) + 1;
      writeLocalInt(LOCAL_LAUNCHES_KEY, next);
      return next;
    });

    void fetchCounter(LAUNCHES_UP_URL).then((remoteCount) => {
      if (remoteCount !== null) {
        setLaunches(remoteCount);
        writeLocalInt(LOCAL_LAUNCHES_KEY, remoteCount);
      }
    });
  }, []);

  return { visits, launches, isLoading, trackLaunch };
}
