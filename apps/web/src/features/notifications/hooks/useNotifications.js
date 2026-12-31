import { useCallback, useEffect, useState } from 'react';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setError('');
      setNotifications(await getNotifications());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let current = true;
    getNotifications()
      .then((data) => {
        if (current) setNotifications(data);
      })
      .catch((requestError) => {
        if (current) setError(requestError.message);
      })
      .finally(() => {
        if (current) setLoading(false);
      });

    return () => {
      current = false;
    };
  }, []);

  async function markRead(id) {
    try {
      await markNotificationRead(id);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function markAllRead() {
    try {
      await markAllNotificationsRead();
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return { notifications, loading, error, refresh, markRead, markAllRead };
}
