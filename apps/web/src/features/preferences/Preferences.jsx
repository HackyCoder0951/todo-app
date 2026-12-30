import '../../styles/preferences.css';

function Preferences({ preferences, onChange }) {
  function update(name, value) {
    onChange((previous) => ({ ...previous, [name]: value }));
  }

  return (
    <section className="preferences-page">
      <header className="preferences-header">
        <h2>Preferences</h2>
        <p>Customize how TaskFlow looks and works for you.</p>
      </header>

      <section className="preferences-section" aria-labelledby="appearance-heading">
        <h3 id="appearance-heading">Appearance</h3>
        <div className="preference-row">
          <div>
            <label htmlFor="theme">Theme</label>
            <p>Choose the color theme for your workspace.</p>
          </div>
          <select
            id="theme"
            value={preferences.theme}
            onChange={(event) => update('theme', event.target.value)}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>
        <div className="preference-row">
          <div>
            <label htmlFor="compact-tasks">Compact task cards</label>
            <p>Reduce spacing between tasks to fit more on screen.</p>
          </div>
          <input
            id="compact-tasks"
            type="checkbox"
            checked={preferences.compactTasks}
            onChange={(event) => update('compactTasks', event.target.checked)}
          />
        </div>
      </section>

      <section className="preferences-section" aria-labelledby="task-heading">
        <h3 id="task-heading">Task defaults</h3>
        <div className="preference-row">
          <div>
            <label htmlFor="default-priority">Default priority</label>
            <p>Set the priority selected when creating a task.</p>
          </div>
          <select
            id="default-priority"
            value={preferences.defaultPriority}
            onChange={(event) => update('defaultPriority', event.target.value)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </section>
    </section>
  );
}

export default Preferences;
