import { useState } from 'react';
import { validateTask } from '../utils/taskValidation';
import FieldError from '../../../components/FieldError';
import '../../../styles/taskForm.css';

function TodoForm({ onAddTask, defaultPriority = 'low' }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: defaultPriority,
    dueDate: '',
  });
  const [errors, setErrors] = useState({});

  function handleInputChange(event) {
    const { name, value } = event.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validateTask(formData);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      return;
    }

    onAddTask({
      ...formData,
      title: formData.title.trim(),
      description: formData.description.trim(),
    });

    setFormData({
      title: '',
      description: '',
      priority: defaultPriority,
      dueDate: '',
    });
  }

  function handleDateClick(event) {
    event.currentTarget.showPicker();
  }

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      <div className="form-header">
        <div>
          <h2>Create a Task</h2>
          <p>Add a new task to your workspace.</p>
        </div>
      </div>

      <div className="form-fields">
        <div className="form-group title-group">
          <label htmlFor="task-title">Task Title</label>
          <input
            id="task-title"
            type="text"
            name="title"
            placeholder="What needs to be done?"
            value={formData.title}
            onChange={handleInputChange}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
          />
          <FieldError id="task-title-error">{errors.title}</FieldError>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              name="priority"
              value={formData.priority}
              onChange={handleInputChange}
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="task-date">Due Date</label>
            <input
              id="task-date"
              type="date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleInputChange}
              min={new Date().toLocaleDateString('en-CA')}
              onClick={handleDateClick}
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={errors.dueDate ? 'task-date-error' : undefined}
            />
            <FieldError id="task-date-error">{errors.dueDate}</FieldError>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="task-description">Description</label>
          <textarea
            id="task-description"
            name="description"
            placeholder="Add some details about this task..."
            value={formData.description}
            onChange={handleInputChange}
            rows="3"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'task-description-error' : undefined}
          />
          <FieldError id="task-description-error">{errors.description}</FieldError>
        </div>
      </div>

      <div className="form-footer">
        <button className="add-button" type="submit">
          + Create Task
        </button>
      </div>
    </form>
  );
}

export default TodoForm;
