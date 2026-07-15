import React from "react";

const priorityStyles = {
  high: "border-l-danger",
  medium: "border-l-warn",
  low: "border-l-progress",
};

const statusBadge = {
  pending: "bg-ink/10 text-ink/70",
  "in-progress": "bg-brand/10 text-brand",
  completed: "bg-progress/10 text-progress",
  overdue: "bg-danger/10 text-danger",
};

const formatDue = (dueDate) => {
  const diffMs = new Date(dueDate) - new Date();
  const diffHrs = diffMs / (1000 * 60 * 60);
  const abs = Math.abs(diffHrs);
  const unit = abs >= 24 ? `${Math.round(abs / 24)}d` : `${Math.round(abs)}h`;
  return diffHrs >= 0 ? `due in ${unit}` : `${unit} overdue`;
};

const TaskCard = ({ task, isAdmin, onStatusChange, onDelete }) => {
  return (
    <div
      className={`rounded-lg border border-border border-l-4 bg-surface p-4 shadow-sm ${priorityStyles[task.priority]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-semibold">{task.title}</h3>
          {task.description && (
            <p className="mt-1 text-sm text-ink/60 line-clamp-2">{task.description}</p>
          )}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${statusBadge[task.status]}`}>
          {task.status}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-ink/50">
        <span>priority: {task.priority}</span>
        <span>{formatDue(task.dueDate)}</span>
        <span>due {new Date(task.dueDate).toLocaleDateString()}</span>
        {isAdmin && task.assignedTo && <span>→ {task.assignedTo.name}</span>}
      </div>

      <div className="mt-3 flex items-center gap-2">
        {onStatusChange && task.status !== "completed" && (
          <select
            value={task.status}
            onChange={(e) => onStatusChange(task._id, e.target.value)}
            className="focus-ring rounded-md border border-border bg-paper px-2 py-1 text-xs"
          >
            <option value="pending">Pending</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        )}
        {isAdmin && onDelete && (
          <button
            onClick={() => onDelete(task._id)}
            className="ml-auto text-xs font-medium text-ink/40 hover:text-danger"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
};

export default TaskCard;
