import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Preferences from '../preferences/Preferences';
import { usePreferences } from '../preferences/hooks/usePreferences';
import Profile from '../profile/Profile';
import TodoForm from '../tasks/components/TodoForm';
import TodoList from '../tasks/components/TodoList';
import useTasks from '../tasks/hooks/useTasks';
import DashboardStats from './components/DashboardStats';
import Assignments from '../assignments/Assignments';
import Notifications from '../notifications/Notifications';
import { useAssignments } from '../assignments/hooks/useAssignments';
import { useNotifications } from '../notifications/hooks/useNotifications';

function Dashboard() {
  const { user, logout } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const { preferences, updatePreferences, error: preferencesError } = usePreferences();
  const assignments = useAssignments();
  const notificationState = useNotifications();
  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
    addTask,
    updateTask,
    deleteTask,
    moveTaskUp,
    moveTaskDown,
    toggleTask,
  } = useTasks();

  const visibleTasks = tasks.filter((task) => {
    if (activePage === 'active') return !task.completed;
    if (activePage === 'completed') return task.completed;
    return true;
  });
  const unreadNotifications = notificationState.notifications.filter((item) => !item.readAt).length;

  return (
    <div
      className={`app-layout ${preferences.compactTasks ? 'compact-tasks' : ''}`}
      data-theme={preferences.theme}
    >
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        unreadNotifications={unreadNotifications}
      />

      <main className="main-content">
        <div className="dashboard">
          <header>
            <div>
              <h2>TaskFlow</h2>
              <p>Organize your work, achieve your goals.</p>
            </div>

            <div className="user-menu">
              <div className="user-avatar">{user?.name?.charAt(0).toUpperCase() || 'U'}</div>
              <div className="user-info">
                <span className="user-name">{user?.name}</span>
                <span className="user-role">Workspace Member</span>
              </div>
              <button
                type="button"
                className="logout-button"
                onClick={logout}
                title="Logout from TaskFlow"
              >
                <span className="logout-icon">↪</span>
                <span>Logout</span>
              </button>
            </div>
          </header>

          {tasksLoading && <p>Loading tasks...</p>}
          {tasksError && <p role="alert">{tasksError}</p>}
          {preferencesError && <p role="alert">{preferencesError}</p>}

          {activePage === 'dashboard' && !tasksLoading && <DashboardStats tasks={tasks} />}

          {activePage === 'profile' ? (
            <Profile />
          ) : activePage === 'preferences' ? (
            <Preferences preferences={preferences} onChange={updatePreferences} />
          ) : activePage === 'incoming' || activePage === 'outgoing' ? (
            <Assignments
              mode={activePage}
              incoming={assignments.incoming}
              outgoing={assignments.outgoing}
              loading={assignments.loading}
              error={assignments.error}
              onCreate={assignments.create}
              onRespond={assignments.respond}
              onCancel={assignments.cancel}
            />
          ) : activePage === 'notifications' ? (
            <Notifications
              notifications={notificationState.notifications}
              loading={notificationState.loading}
              error={notificationState.error}
              onMarkRead={notificationState.markRead}
              onMarkAllRead={notificationState.markAllRead}
            />
          ) : !tasksLoading ? (
            <>
              <TodoForm onAddTask={addTask} defaultPriority={preferences.defaultPriority} />
              <TodoList
                tasks={visibleTasks}
                updateTask={updateTask}
                deleteTask={deleteTask}
                moveTaskUp={moveTaskUp}
                moveTaskDown={moveTaskDown}
                toggleTask={toggleTask}
              />
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
