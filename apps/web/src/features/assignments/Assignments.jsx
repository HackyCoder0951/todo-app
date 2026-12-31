import { useState } from 'react';
import AssignmentForm from './components/AssignmentForm';

function AssignmentCard({ assignment, direction, onRespond, onCancel }) {
  const { task, status, assignedBy, assignedTo, requiresAcceptance } = assignment;
  const person = direction === 'incoming' ? assignedBy : assignedTo;

  return (
    <article className="assignment-card">
      <div className="assignment-card-heading">
        <div>
          <h3>{task.title}</h3>
          <p>{direction === 'incoming' ? `From ${person.name}` : `To ${person.name}`}</p>
        </div>
        <span className={`assignment-status ${status.toLowerCase()}`}>{status.toLowerCase()}</span>
      </div>

      {task.description && <p className="assignment-description">{task.description}</p>}

      <dl className="assignment-meta">
        <div>
          <dt>Priority</dt>
          <dd>{task.priority}</dd>
        </div>
        <div>
          <dt>Progress</dt>
          <dd>{task.status.replace('_', ' ')}</dd>
        </div>
        <div>
          <dt>Due</dt>
          <dd>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}</dd>
        </div>
      </dl>

      {direction === 'incoming' && status === 'PENDING' && requiresAcceptance && (
        <div className="assignment-card-actions">
          <button type="button" className="assignment-primary-button" onClick={() => onRespond(assignment.id, 'ACCEPT')}>
            Accept
          </button>
          <button type="button" className="assignment-secondary-button" onClick={() => onRespond(assignment.id, 'REJECT')}>
            Reject
          </button>
        </div>
      )}

      {direction === 'outgoing' && ['PENDING', 'ACTIVE'].includes(status) && (
        <div className="assignment-card-actions">
          <button type="button" className="assignment-secondary-button" onClick={() => onCancel(assignment.id)}>
            Cancel assignment
          </button>
        </div>
      )}
    </article>
  );
}

function Assignments({ mode, incoming, outgoing, loading, error, onCreate, onRespond, onCancel }) {
  const [showForm, setShowForm] = useState(false);
  const isIncoming = mode === 'incoming';
  const assignments = isIncoming ? incoming : outgoing;

  return (
    <section className="assignment-page">
      <header className="assignment-page-heading">
        <div>
          <p className="eyebrow">Task sharing</p>
          <h1>{isIncoming ? 'Incoming assignments' : 'Assigned by me'}</h1>
          <p>
            {isIncoming
              ? 'Tasks other TaskFlow users have assigned to you.'
              : 'Tasks you created and assigned to other users.'}
          </p>
        </div>
        {!isIncoming && (
          <button
            type="button"
            className="assignment-primary-button"
            onClick={() => setShowForm((visible) => !visible)}
          >
            {showForm ? 'Close form' : '+ New assignment'}
          </button>
        )}
      </header>

      {showForm && <AssignmentForm onCreate={onCreate} />}
      {error && <p className="assignment-error" role="alert">{error}</p>}
      {loading ? (
        <p className="assignment-empty">Loading assignments…</p>
      ) : assignments.length === 0 ? (
        <div className="assignment-empty">{isIncoming ? 'No incoming assignments yet.' : 'You have not assigned any tasks yet.'}</div>
      ) : (
        <div className="assignment-list">
          {assignments.map((assignment) => (
            <AssignmentCard
              key={assignment.id}
              assignment={assignment}
              direction={mode}
              onRespond={onRespond}
              onCancel={onCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Assignments;
