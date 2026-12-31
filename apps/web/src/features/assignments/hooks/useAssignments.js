import { useCallback, useEffect, useState } from 'react';
import {
  cancelAssignment,
  createAssignment,
  getIncomingAssignments,
  getOutgoingAssignments,
  respondToAssignment,
} from '../services/assignmentService';

export function useAssignments() {
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setError('');
      const [nextIncoming, nextOutgoing] = await Promise.all([
        getIncomingAssignments(),
        getOutgoingAssignments(),
      ]);
      setIncoming(nextIncoming);
      setOutgoing(nextOutgoing);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let current = true;
    Promise.all([getIncomingAssignments(), getOutgoingAssignments()])
      .then(([nextIncoming, nextOutgoing]) => {
        if (!current) return;
        setIncoming(nextIncoming);
        setOutgoing(nextOutgoing);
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

  async function create(assignment) {
    try {
      setError('');
      await createAssignment(assignment);
      await refresh();
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    }
  }

  async function respond(id, decision) {
    try {
      setError('');
      await respondToAssignment(id, decision);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function cancel(id) {
    try {
      setError('');
      await cancelAssignment(id);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return { incoming, outgoing, loading, error, create, respond, cancel, refresh };
}
