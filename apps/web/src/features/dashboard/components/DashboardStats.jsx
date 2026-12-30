import { useEffect, useState } from 'react';
import { getDashboardSummary } from '../services/dashboardService';

function DashboardStats({ tasks }) {
  const [stats, setStats] = useState({
    total: 0,
    todo: 0,
    inProgress: 0,
    done: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDashboardStats() {
      try {
        setError('');

        const data = await getDashboardSummary();

        if (!cancelled) {
          setStats(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboardStats();

    return () => {
      cancelled = true;
    };
  }, [tasks]);

  if (loading) {
    return <section className="stats-grid">Loading statistics...</section>;
  }

  if (error) {
    return (
      <section className="stats-grid">
        <p role="alert">{error}</p>
      </section>
    );
  }

  const pendingTasks = stats.total - stats.done;

  const completionRate = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <section className="stats-grid">
      <div className="stat-card">
        <span className="stat-label">Total Tasks</span>
        <h2>{stats.total}</h2>
      </div>

      <div className="stat-card">
        <span className="stat-label">Completed Tasks</span>
        <h2>{stats.done}</h2>
      </div>

      <div className="stat-card">
        <span className="stat-label">Pending Tasks</span>
        <h2>{pendingTasks}</h2>
      </div>

      <div className="stat-card">
        <span className="stat-label">Completion Rate</span>
        <h2>{completionRate}%</h2>
      </div>
    </section>
  );
}

export default DashboardStats;
