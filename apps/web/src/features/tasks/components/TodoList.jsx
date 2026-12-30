import TodoItem from './TodoItem.jsx';

function TodoList({ tasks, updateTask, deleteTask, moveTaskUp, moveTaskDown, toggleTask }) {
  return (
    <ol className="task-grid">
      {tasks.map((task) => (
        <TodoItem
          key={task.id}
          task={task}
          updateTask={updateTask}
          deleteTask={deleteTask}
          moveTaskUp={moveTaskUp}
          moveTaskDown={moveTaskDown}
          toggleTask={toggleTask}
        />
      ))}
    </ol>
  );
}

export default TodoList;
