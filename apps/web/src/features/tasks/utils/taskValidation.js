export function validateTask(task) {
  const errors = {};
  if (!task.title.trim()) errors.title = 'Task title is required.';
  if (!task.dueDate) errors.dueDate = 'Choose a due date.';
  if (!task.description.trim()) errors.description = 'Description is required.';
  return errors;
}
