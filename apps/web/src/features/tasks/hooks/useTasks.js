import { useEffect, useState } from 'react';
import {
  getTasks,
  createTask,
  updateTask as updateTaskApi,
  deleteTask as deleteTaskApi,
} from '../services/taskService';

function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTasks() {
      try {
        setError('');
        const data = await getTasks();
        setTasks(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadTasks();
  }, []);

  async function addTask(newTask) {
    try {
      setError('');
      const created = await createTask(newTask);
      setTasks((previous) => [created, ...previous]);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function updateTask(id, updatedData) {
    try {
      setError('');
      const updated = await updateTaskApi(id, updatedData);

      setTasks((previous) => previous.map((task) => (task.id === id ? updated : task)));

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function deleteTask(id) {
    try {
      setError('');
      await deleteTaskApi(id);

      setTasks((previous) => previous.filter((task) => task.id !== id));

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  // These remain local-only until backend ordering is implemented.
  function reorderTask(id, direction) {
    setTasks((previous) => {
      const index = previous.findIndex((task) => task.id === id);
      const target = index + direction;

      if (index === -1 || target < 0 || target >= previous.length) {
        return previous;
      }

      const updated = [...previous];
      [updated[index], updated[target]] = [updated[target], updated[index]];

      return updated;
    });
  }

  function moveTaskUp(id) {
    reorderTask(id, -1);
  }

  function moveTaskDown(id) {
    reorderTask(id, 1);
  }

  function toggleTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;

    updateTask(id, { completed: !task.completed });
  }

  return {
    tasks,
    loading,
    error,
    addTask,
    updateTask,
    deleteTask,
    moveTaskUp,
    moveTaskDown,
    toggleTask,
  };
}

export default useTasks;
