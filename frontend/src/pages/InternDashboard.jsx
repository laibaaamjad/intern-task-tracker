import React, { useEffect, useState } from "react";
import api from "../api/axios";
import TaskCard from "../components/TaskCard";
import { useAuth } from "../context/AuthContext";

const filters = ["all", "pending", "in-progress", "completed", "overdue"];

const InternDashboard = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    setLoading(true);
    const { data } = await api.get("/tasks");
    setTasks(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleStatusChange = async (id, status) => {
    setTasks((prev) => prev.map((t) => (t._id === id ? { ...t, status } : t)));
    await api.patch(`/tasks/${id}`, { status });
    fetchTasks();
  };

  const visibleTasks = tasks.filter((t) => filter === "all" || t.status === filter);
  const completed = tasks.filter((t) => t.status === "completed").length;
  const completionRate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-brand">
            {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold">Hi, {user.name.split(" ")[0]}</h1>
        </div>
        <div className="rounded-lg border border-border bg-surface px-4 py-3 text-right">
          <p className="font-display text-2xl font-bold text-progress">{completionRate}%</p>
          <p className="font-mono text-xs text-ink/50">completion rate</p>
        </div>
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition ${
              filter === f ? "bg-brand text-white" : "border border-border text-ink/60 hover:border-brand"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {loading && <p className="text-sm text-ink/50">Loading tasks...</p>}
        {!loading && visibleTasks.length === 0 && (
          <div className="rounded-lg border border-dashed border-border py-12 text-center">
            <p className="text-sm text-ink/50">Nothing here. Enjoy the quiet.</p>
          </div>
        )}
        {visibleTasks.map((task) => (
          <TaskCard key={task._id} task={task} onStatusChange={handleStatusChange} />
        ))}
      </div>
    </div>
  );
};

export default InternDashboard;
