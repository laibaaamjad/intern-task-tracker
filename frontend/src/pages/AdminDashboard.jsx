import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "../api/axios";
import TaskCard from "../components/TaskCard";

const emptyForm = { title: "", description: "", assignedTo: "", priority: "medium", dueDate: "" };

const AdminDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [filterIntern, setFilterIntern] = useState("all");

  const loadAll = async () => {
    const [tasksRes, internsRes, statsRes] = await Promise.all([
      api.get("/tasks"),
      api.get("/auth/interns"),
      api.get("/tasks/stats/overview"),
    ]);
    setTasks(tasksRes.data);
    setInterns(internsRes.data);
    setStats(statsRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.assignedTo) return setError("Pick an intern to assign this to.");
    setSubmitting(true);
    try {
      await api.post("/tasks", form);
      setForm(emptyForm);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create task");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/tasks/${id}`);
    loadAll();
  };

  const handleStatusChange = async (id, status) => {
    await api.patch(`/tasks/${id}`, { status });
    loadAll();
  };

  const visibleTasks = tasks.filter(
    (t) => filterIntern === "all" || t.assignedTo?._id === filterIntern
  );

  const chartData = stats?.internStats?.map((i) => ({ name: i.name.split(" ")[0], rate: i.completionRate })) || [];

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-3xl font-bold">Admin overview</h1>
      <p className="mt-1 text-sm text-ink/60">Assign work, track deadlines, monitor completion.</p>

      {/* Stat tiles */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Total tasks", stats?.totalTasks ?? "—", "text-ink"],
          ["Pending", stats?.byStatus?.pending ?? "—", "text-ink/70"],
          ["Completed", stats?.byStatus?.completed ?? "—", "text-progress"],
          ["Overdue", stats?.byStatus?.overdue ?? "—", "text-danger"],
        ].map(([label, value, color]) => (
          <div key={label} className="rounded-lg border border-border bg-surface p-4">
            <p className={`font-display text-2xl font-bold ${color}`}>{value}</p>
            <p className="mt-0.5 font-mono text-xs uppercase tracking-wide text-ink/50">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        {/* Create task form */}
        <div className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Assign a task</h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3 rounded-lg border border-border bg-surface p-4">
            <input
              required
              placeholder="Task title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="focus-ring w-full rounded-md border border-border px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="focus-ring w-full rounded-md border border-border px-3 py-2 text-sm"
            />
            <select
              required
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              className="focus-ring w-full rounded-md border border-border px-3 py-2 text-sm"
            >
              <option value="">Assign to intern...</option>
              {interns.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.name} ({i.department})
                </option>
              ))}
            </select>
            <div className="flex gap-3">
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="focus-ring w-1/2 rounded-md border border-border px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <input
                required
                type="datetime-local"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="focus-ring w-1/2 rounded-md border border-border px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="text-sm text-danger">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="focus-ring w-full rounded-md bg-brand py-2.5 text-sm font-semibold text-white transition hover:bg-brand-light disabled:opacity-60"
            >
              {submitting ? "Assigning..." : "Assign task"}
            </button>
          </form>

          {/* Completion chart */}
          {chartData.length > 0 && (
            <div className="mt-6 rounded-lg border border-border bg-surface p-4">
              <h3 className="font-display text-sm font-semibold">Completion rate by intern</h3>
              <div className="mt-3 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="#DEDBD2" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#1F2A24" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#1F2A24" unit="%" />
                    <Tooltip />
                    <Bar dataKey="rate" fill="#1F7A5C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        {/* Task list */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">All tasks</h2>
            <select
              value={filterIntern}
              onChange={(e) => setFilterIntern(e.target.value)}
              className="focus-ring rounded-md border border-border px-2 py-1 text-xs"
            >
              <option value="all">All interns</option>
              {interns.map((i) => (
                <option key={i._id} value={i._id}>
                  {i.name}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-4 space-y-3">
            {visibleTasks.length === 0 && (
              <div className="rounded-lg border border-dashed border-border py-12 text-center">
                <p className="text-sm text-ink/50">No tasks match this filter.</p>
              </div>
            )}
            {visibleTasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                isAdmin
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
