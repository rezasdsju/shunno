"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  deleteDashboardNotification,
  fetchDashboardNotifications,
  markAllDashboardNotificationsRead,
  markDashboardNotificationRead,
} from "@/lib/dashboard-api";
import type { DashboardNotification } from "@/lib/api/types";

type NotificationsStatus = "loading" | "ready" | "error";

type StudentNotificationsContextValue = {
  items: DashboardNotification[];
  total: number;
  unreadCount: number;
  status: NotificationsStatus;
  refreshing: boolean;
  refresh: (silent?: boolean) => Promise<boolean>;
  markRead: (id: string) => Promise<boolean>;
  markAllRead: () => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};

const StudentNotificationsContext =
  createContext<StudentNotificationsContextValue | null>(null);

export function StudentNotificationsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<DashboardNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [status, setStatus] = useState<NotificationsStatus>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const mountedRef = useRef(true);
  const requestRef = useRef(0);
  const itemsRef = useRef<DashboardNotification[]>([]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applyItems = useCallback((next: DashboardNotification[]) => {
    itemsRef.current = next;
    setItems(next);
    setUnreadCount(next.filter((item) => !item.read).length);
    setTotal(next.length);
  }, []);

  const refresh = useCallback(
    async (silent = false) => {
      const requestId = requestRef.current + 1;
      requestRef.current = requestId;
      if (!silent) {
        setRefreshing(true);
      }

      try {
        const result = await fetchDashboardNotifications("student");
        if (!mountedRef.current || requestRef.current !== requestId) {
          return true;
        }
        itemsRef.current = result.data;
        setItems(result.data);
        setUnreadCount(result.meta.unreadCount);
        setTotal(result.meta.total);
        setStatus("ready");
        return true;
      } catch {
        if (mountedRef.current && requestRef.current === requestId) {
          setStatus((current) => (current === "ready" ? current : "error"));
        }
        return false;
      } finally {
        if (
          !silent &&
          mountedRef.current &&
          requestRef.current === requestId
        ) {
          setRefreshing(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    fetchDashboardNotifications("student")
      .then((result) => {
        if (!mountedRef.current || requestRef.current !== requestId) {
          return;
        }
        itemsRef.current = result.data;
        setItems(result.data);
        setUnreadCount(result.meta.unreadCount);
        setTotal(result.meta.total);
        setStatus("ready");
      })
      .catch(() => {
        if (mountedRef.current && requestRef.current === requestId) {
          setStatus((current) => (current === "ready" ? current : "error"));
        }
      });
  }, []);

  const markRead = useCallback(
    async (id: string) => {
      const previous = itemsRef.current;
      const target = previous.find((item) => item.id === id);
      if (!target || target.read) {
        return true;
      }

      applyItems(
        previous.map((item) =>
          item.id === id ? { ...item, read: true } : item,
        ),
      );

      try {
        const updated = await markDashboardNotificationRead("student", id);
        if (mountedRef.current) {
          applyItems(
            itemsRef.current.map((item) =>
              item.id === id ? updated : item,
            ),
          );
        }
        return true;
      } catch {
        if (mountedRef.current) {
          applyItems(previous);
        }
        return false;
      }
    },
    [applyItems],
  );

  const markAllRead = useCallback(async () => {
    const previous = itemsRef.current;
    if (!previous.some((item) => !item.read)) {
      return true;
    }

    const readAt = new Date().toISOString();
    applyItems(
      previous.map((item) =>
        item.read ? item : { ...item, read: true, readAt },
      ),
    );

    try {
      await markAllDashboardNotificationsRead("student");
      return true;
    } catch {
      if (mountedRef.current) {
        applyItems(previous);
      }
      return false;
    }
  }, [applyItems]);

  const remove = useCallback(
    async (id: string) => {
      const previous = itemsRef.current;
      if (!previous.some((item) => item.id === id)) {
        return true;
      }

      applyItems(previous.filter((item) => item.id !== id));

      try {
        await deleteDashboardNotification("student", id);
        return true;
      } catch {
        if (mountedRef.current) {
          applyItems(previous);
        }
        return false;
      }
    },
    [applyItems],
  );

  const value = useMemo<StudentNotificationsContextValue>(
    () => ({
      items,
      total,
      unreadCount,
      status,
      refreshing,
      refresh,
      markRead,
      markAllRead,
      remove,
    }),
    [
      items,
      total,
      unreadCount,
      status,
      refreshing,
      refresh,
      markRead,
      markAllRead,
      remove,
    ],
  );

  return (
    <StudentNotificationsContext.Provider value={value}>
      {children}
    </StudentNotificationsContext.Provider>
  );
}

export function useStudentNotifications(): StudentNotificationsContextValue {
  const context = useContext(StudentNotificationsContext);
  if (!context) {
    throw new Error(
      "useStudentNotifications must be used within StudentNotificationsProvider.",
    );
  }
  return context;
}
