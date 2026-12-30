function Sidebar({ activePage, onNavigate }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'all', label: 'All Tasks' },
    { id: 'active', label: 'Active Tasks' },
    { id: 'completed', label: 'Completed Tasks' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h2>TaskFlow</h2>
      </div>
      <div className="sidebar-section">
        <p className="sidebar-heading">WorkSpace</p>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="sidebar-section">
        <p className="sidebar-heading">Preferences</p>
        <nav className="sidebar-nav">
          <button
            className={`nav-item ${activePage === 'profile' ? 'active' : ''}`}
            onClick={() => onNavigate('profile')}
          >
            Profile
          </button>
          <button
            className={`nav-item ${activePage === 'preferences' ? 'active' : ''}`}
            onClick={() => onNavigate('preferences')}
          >
            Preferences
          </button>
        </nav>
      </div>
    </aside>
  );
}

export default Sidebar;
