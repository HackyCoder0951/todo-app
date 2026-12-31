import { useState } from 'react';

function TodoItem({ task, updateTask, deleteTask, moveTaskUp, moveTaskDown, toggleTask }) {
  const [isEditing, setIsEditing] = useState(false);

  const [editData, setEditData] = useState({
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate,
  });

  function getDueDateStatus(dueDate, completed) {
    if (!dueDate || completed) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(`${dueDate}T00:00:00`);

    if (deadline < today) return 'overdue';
    if (deadline.getTime() === today.getTime()) return 'today';

    return 'upcoming';
  }

  function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function handleEdit() {
    setEditData({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate,
    });

    setIsEditing(true);
  }

  function handleInputChange(event) {
    const { name, value } = event.target;

    setEditData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  function handleSave(event) {
    event.preventDefault();

    if (!editData.title.trim() || !editData.dueDate) {
      return;
    }

    updateTask(task.id, {
      ...editData,
      title: editData.title.trim(),
      description: editData.description.trim(),
    });

    setIsEditing(false);
  }

  function handleCancel() {
    setIsEditing(false);
  }

  const dueDateStatus = getDueDateStatus(task.dueDate, task.completed);

  return (
    <li className={`task-card ${task.completed ? 'task-completed' : ''}`}>
      {isEditing ? (
        <form className="edit-task-form" onSubmit={handleSave}>
          <div className="form-group">
            <label>Task Title</label>
            <input
              type="text"
              name="title"
              value={editData.title}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={editData.description}
              onChange={handleInputChange}
              rows="3"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Priority</label>
              <select name="priority" value={editData.priority} onChange={handleInputChange}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group">
              <label>Due Date</label>
              <input
                type="date"
                name="dueDate"
                value={editData.dueDate}
                onChange={handleInputChange}
                min={getTodayDate()}
                onClick={(event) => {
                  if (event.currentTarget.showPicker) {
                    event.currentTarget.showPicker();
                  }
                }}
                required
              />
            </div>
          </div>

          <div className="task-actions">
            <button type="submit" className="toggle-button">
              Save Changes
            </button>

            <button type="button" className="delete-button" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="task-card-header">
            <div className="task-details">
              <small className="task-id">ID: {task.id.slice(-6)}</small>
              {task.isAssignedToMe && <small className="task-assigned-label">Assigned to you</small>}

              <h3 className="task-title">{task.title}</h3>

              {task.description && <p className="task-description">{task.description}</p>}
            </div>

            <span className={`priority-badge ${task.priority}`}>{task.priority.toUpperCase()}</span>
          </div>

          <div className="task-card-meta">
            {task.dueDate && (
              <div className="due-date">
                <span>Due Date: {task.dueDate}</span>

                {dueDateStatus && (
                  <span className={`due-status ${dueDateStatus}`}>
                    {dueDateStatus === 'overdue' && 'Overdue'}
                    {dueDateStatus === 'today' && 'Due Today'}
                    {dueDateStatus === 'upcoming' && 'Upcoming'}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="task-actions">
            {!task.isAssignedToMe && (
              <>
                <button className="move-button" onClick={handleEdit} type="button">
                  Edit
                </button>

                <button className="delete-button" onClick={() => deleteTask(task.id)} type="button">
                  Delete
                </button>
              </>
            )}

            {(!task.isAssignedToMe || !task.completed) && (
              <button
                className={`toggle-button ${task.completed ? 'undo' : ''}`}
                onClick={() => toggleTask(task.id)}
                type="button"
              >
                {task.completed ? 'Undo' : 'Complete'}
              </button>
            )}

            {!task.isAssignedToMe && (
              <>
                <button className="move-button" onClick={() => moveTaskDown(task.id)} type="button">
                  Down
                </button>

                <button className="move-button" onClick={() => moveTaskUp(task.id)} type="button">
                  Up
                </button>
              </>
            )}
          </div>
        </>
      )}
    </li>
  );
}

export default TodoItem;
