import { useEffect, useState } from 'react';
import { searchUsers } from '../services/assignmentService';

function AssignmentForm({ onCreate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [requiresAcceptance, setRequiresAcceptance] = useState(true);
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [recipient, setRecipient] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2 || recipient) return undefined;

    let current = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const matches = await searchUsers(query.trim());
        if (current) setUsers(matches);
      } catch (searchError) {
        if (current) setError(searchError.message);
      } finally {
        if (current) setSearching(false);
      }
    }, 250);

    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, recipient]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!recipient) {
      setError('Choose a registered user to receive this task.');
      return;
    }

    setSubmitting(true);
    const created = await onCreate({
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      dueDate: dueDate || undefined,
      assignedToId: recipient.id,
      requiresAcceptance,
    });
    setSubmitting(false);

    if (created) {
      setTitle('');
      setDescription('');
      setPriority('MEDIUM');
      setDueDate('');
      setRequiresAcceptance(true);
      setQuery('');
      setRecipient(null);
      setUsers([]);
    }
  }

  return (
    <form className="assignment-form" onSubmit={handleSubmit}>
      <div className="assignment-form-heading">
        <div>
          <h3>Create an assignment</h3>
          <p>Choose a registered TaskFlow user to receive the task.</p>
        </div>
      </div>

      <div className="assignment-form-grid">
        <label className="assignment-field assignment-field-wide">
          <span>Task title</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={160}
            required
            placeholder="What needs to be done?"
          />
        </label>

        <label className="assignment-field assignment-field-wide">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={5000}
            rows={3}
            placeholder="Add useful context for the recipient"
          />
        </label>

        <label className="assignment-field">
          <span>Priority</span>
          <select value={priority} onChange={(event) => setPriority(event.target.value)}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </label>

        <label className="assignment-field">
          <span>Due date</span>
          <input
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            min={new Date().toLocaleDateString('en-CA')}
          />
        </label>

        <label className="assignment-field assignment-field-wide">
          <span>Find recipient</span>
          {recipient ? (
            <span className="assignment-selected-user">
              {recipient.name} · {recipient.email}
              <button type="button" onClick={() => setRecipient(null)} aria-label="Change recipient">
                Change
              </button>
            </span>
          ) : (
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setError('');
              }}
              placeholder="Search by name or email"
              autoComplete="off"
            />
          )}
        </label>

        {!recipient && query.trim().length >= 2 && (
          <div className="assignment-user-results assignment-field-wide">
            {searching && <p>Searching users…</p>}
            {!searching && users.length === 0 && <p>No matching users.</p>}
            {users.map((user) => (
              <button
                type="button"
                className="assignment-user-option"
                key={user.id}
                onClick={() => setRecipient(user)}
              >
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <label className="assignment-acceptance">
        <input
          type="checkbox"
          checked={requiresAcceptance}
          onChange={(event) => setRequiresAcceptance(event.target.checked)}
        />
        <span>Ask the recipient to accept before work starts</span>
      </label>

      {error && <p className="assignment-error" role="alert">{error}</p>}

      <div className="assignment-form-actions">
        <button type="submit" className="assignment-primary-button" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create assignment'}
        </button>
      </div>
    </form>
  );
}

export default AssignmentForm;
