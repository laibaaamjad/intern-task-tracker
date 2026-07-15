import React, { useEffect, useRef, useState } from "react";
import api from "../api/axios";

const typeColor = {
  reminder: "bg-warn",
  overdue: "bg-danger",
  assigned: "bg-brand",
  completed: "bg-progress",
  system: "bg-ink/40",
};

const NotificationBell = () => {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const panelRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get("/notifications");
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (err) {
      // fail silently in the bell, it's non-critical UI
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpen = async () => {
    setOpen((o) => !o);
  };

  const markAllRead = async () => {
    await api.patch("/notifications/read-all");
    fetchNotifications();
  };

  const markOneRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    fetchNotifications();
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={handleOpen}
        className="focus-ring relative rounded-md p-2 text-ink/70 transition hover:bg-ink/5"
        aria-label="Notifications"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-danger text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-lg border border-border bg-surface shadow-lg">
          <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
            <p className="font-display text-sm font-semibold">Notifications</p>
            <button onClick={markAllRead} className="text-xs font-medium text-brand hover:underline">
              Mark all read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-ink/50">You're all caught up.</p>
            )}
            {notifications.map((n) => (
              <button
                key={n._id}
                onClick={() => markOneRead(n._id)}
                className={`flex w-full items-start gap-2.5 border-b border-border px-4 py-3 text-left text-sm last:border-b-0 hover:bg-ink/5 ${
                  n.read ? "opacity-50" : ""
                }`}
              >
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${typeColor[n.type] || "bg-ink/40"}`} />
                <span>
                  <span className="block">{n.message}</span>
                  <span className="mt-0.5 block font-mono text-[11px] text-ink/40">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
