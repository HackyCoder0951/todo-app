import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Login from '../features/auth/components/Login';
import Register from '../features/auth/components/Register';
import Dashboard from '../features/dashboard/Dashboard';
import '../styles/auth.css';
import '../styles/dashboard.css';
import '../styles/responsive.css';
import '../styles/sidebar.css';
import '../styles/tasks.css';
import '../styles/assignments.css';

function App() {
  const { loading, isAuthenticated } = useAuth();
  const [authPage, setAuthPage] = useState('login');

  if (loading) {
    return <div className="auth-container">Loading TaskFlow...</div>;
  }

  if (!isAuthenticated) {
    return authPage === 'register' ? (
      <Register onNavigate={setAuthPage} />
    ) : (
      <Login onNavigate={setAuthPage} />
    );
  }

  return <Dashboard />;
}

export default App;
