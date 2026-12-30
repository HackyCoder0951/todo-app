import { useEffect, useState } from 'react';
import {
  getPreferences,
  updatePreferences as savePreferences,
} from '../services/preferencesService';

const DEFAULT_PREFERENCES = {
  theme: 'dark',
  compactTasks: false,
  defaultPriority: 'low',
};

export function usePreferences() {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadPreferences() {
      try {
        const savedPreferences = await getPreferences();

        if (!cancelled) {
          setPreferences({
            theme: savedPreferences.theme,
            compactTasks: savedPreferences.compactTasks,
            defaultPriority: savedPreferences.defaultPriority.toLowerCase(),
          });
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message);
        }
      }
    }

    loadPreferences();

    return () => {
      cancelled = true;
    };
  }, []);

  async function updatePreferences(update) {
    const nextPreferences = typeof update === 'function' ? update(preferences) : update;

    setPreferences(nextPreferences);
    setError('');

    try {
      await savePreferences(nextPreferences);
    } catch (saveError) {
      setError(saveError.message);
    }
  }

  return { preferences, updatePreferences, error };
}
