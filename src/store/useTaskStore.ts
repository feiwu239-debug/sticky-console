import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AppSettings, Board, CycleType, Priority, TaskItem } from "../types/task";

const STORAGE_BOARDS_KEY = "sticky_console_boards_v1";
const STORAGE_TASKS_KEY = "sticky_console_tasks_v1";
const STORAGE_SETTINGS_KEY = "sticky_console_settings_v1";
const STORAGE_ACTIVE_BOARD_KEY = "sticky_console_active_board_v1";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function getTodayDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getOffsetDateStr(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getTodayDateStr(d);
}

function getEndOfDayMs(daysOffset: number): number {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  opacity: 0.94,
  alwaysOnTop: false,
  autoPromoteDue: true,
  autostart: false,
  collapsed: false,
  capsuleMode: false,
  dockSide: "right",
};

function createSeedBoards(): Board[] {
  const now = Date.now();
  return [
    {
      id: 1,
      name: "默认工作台",
      theme_color: "#0F172A",
      sort_order: 0,
      created_at: now,
    },
    {
      id: 2,
      name: "个人生活",
      theme_color: "#1E1B4B",
      sort_order: 1,
      created_at: now + 1,
    },
  ];
}

function createSeedTasks(): TaskItem[] {
  const now = Date.now();
  const today = getTodayDateStr();
  const yesterday = getOffsetDateStr(-1);
  return [
    {
      id: 1,
      board_id: 1,
      parent_id: null,
      title: "回复产品评审邮件并同步排期",
      cycle_type: 1,
      priority: 3,
      is_completed: 0,
      promoted_to_today: 0,
      due_date: null,
      target_date: today,
      sort_order: 0,
      created_at: now - 3600_000,
      completed_at: null,
    },
    {
      id: 2,
      board_id: 1,
      parent_id: null,
      title: "整理本周接口变更文档",
      cycle_type: 1,
      priority: 2,
      is_completed: 0,
      promoted_to_today: 0,
      due_date: null,
      target_date: yesterday,
      sort_order: 1,
      created_at: now - 86400_000,
      completed_at: null,
    },
    {
      id: 3,
      board_id: 1,
      parent_id: null,
      title: "检查线上监控告警阈值",
      cycle_type: 1,
      priority: 1,
      is_completed: 1,
      promoted_to_today: 0,
      due_date: null,
      target_date: today,
      sort_order: 2,
      created_at: now - 7200_000,
      completed_at: now - 1800_000,
    },
    {
      id: 4,
      board_id: 1,
      parent_id: null,
      title: "提交 Q4 预算审批单",
      cycle_type: 2,
      priority: 3,
      is_completed: 0,
      promoted_to_today: 1,
      due_date: getEndOfDayMs(0),
      target_date: null,
      sort_order: 0,
      created_at: now - 86400_000 * 2,
      completed_at: null,
    },
    {
      id: 5,
      board_id: 1,
      parent_id: null,
      title: "完成桌面便签 v1.0 打包测试",
      cycle_type: 2,
      priority: 2,
      is_completed: 0,
      promoted_to_today: 0,
      due_date: getEndOfDayMs(2),
      target_date: null,
      sort_order: 1,
      created_at: now - 86400_000,
      completed_at: null,
    },
    {
      id: 6,
      board_id: 1,
      parent_id: null,
      title: "搭建 Rust + Tauri 工程化脚手架",
      cycle_type: 3,
      priority: 2,
      is_completed: 0,
      promoted_to_today: 0,
      due_date: null,
      target_date: null,
      sort_order: 0,
      created_at: now - 86400_000 * 5,
      completed_at: null,
    },
    {
      id: 7,
      board_id: 1,
      parent_id: 6,
      title: "设计 SQLite 双表与索引",
      cycle_type: 3,
      priority: 0,
      is_completed: 1,
      promoted_to_today: 0,
      due_date: null,
      target_date: null,
      sort_order: 0,
      created_at: now - 86400_000 * 4,
      completed_at: now - 86400_000 * 3,
    },
    {
      id: 8,
      board_id: 1,
      parent_id: 6,
      title: "实现跨周期推入今日联动",
      cycle_type: 3,
      priority: 1,
      is_completed: 1,
      promoted_to_today: 0,
      due_date: null,
      target_date: null,
      sort_order: 1,
      created_at: now - 86400_000 * 3,
      completed_at: now - 86400_000 * 2,
    },
    {
      id: 9,
      board_id: 1,
      parent_id: 6,
      title: "接入系统托盘与全局快捷键",
      cycle_type: 3,
      priority: 2,
      is_completed: 0,
      promoted_to_today: 0,
      due_date: null,
      target_date: null,
      sort_order: 2,
      created_at: now - 86400_000 * 2,
      completed_at: null,
    },
    {
      id: 10,
      board_id: 1,
      parent_id: 6,
      title: "配置 LTO + Strip Release 打包",
      cycle_type: 3,
      priority: 0,
      is_completed: 0,
      promoted_to_today: 0,
      due_date: null,
      target_date: null,
      sort_order: 3,
      created_at: now - 86400_000,
      completed_at: null,
    },
  ];
}

// 排序规则：
// 1. 未完成在前，已完成沉底
// 2. 优先级降序 (3 -> 2 -> 1 -> 0)
// 3. 短期任务优先按 due_date 升序，其余按 sort_order 升序
export function sortTasks(list: TaskItem[], cycleType?: CycleType): TaskItem[] {
  return [...list].sort((a, b) => {
    if (a.is_completed !== b.is_completed) {
      return a.is_completed - b.is_completed;
    }
    if (a.priority !== b.priority) {
      return b.priority - a.priority;
    }
    if (cycleType === 2) {
      const aDue = a.due_date ?? Number.MAX_SAFE_INTEGER;
      const bDue = b.due_date ?? Number.MAX_SAFE_INTEGER;
      if (aDue !== bDue) {
        return aDue - bDue;
      }
    }
    if (a.sort_order !== b.sort_order) {
      return a.sort_order - b.sort_order;
    }
    return a.created_at - b.created_at;
  });
}

type SqlDb = {
  execute: (query: string, bindValues?: unknown[]) => Promise<{ lastInsertId?: number; rowsAffected: number }>;
  select: <T>(query: string, bindValues?: unknown[]) => Promise<T>;
};

export function useTaskStore() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [activeBoardId, setActiveBoardId] = useState<number>(1);
  const [activeCycle, setActiveCycle] = useState<CycleType>(1);
  const [todayDate, setTodayDate] = useState<string>(() => getTodayDateStr());
  const [loading, setLoading] = useState<boolean>(true);
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (raw) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const dbRef = useRef<SqlDb | null>(null);

  // 持久化前端设置
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // 浏览器模式持久化
  const saveLocalBoards = useCallback((nextBoards: Board[]) => {
    try {
      localStorage.setItem(STORAGE_BOARDS_KEY, JSON.stringify(nextBoards));
    } catch {
      // ignore
    }
  }, []);

  const saveLocalTasks = useCallback((nextTasks: TaskItem[]) => {
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(nextTasks));
    } catch {
      // ignore
    }
  }, []);

  // 到期自动推入今日
  const runAutoPromoteDue = useCallback(
    async (currentTasks: TaskItem[], enabled: boolean): Promise<TaskItem[]> => {
      if (!enabled) return currentTasks;
      const endOfToday = getEndOfDayMs(0);
      const toPromote = currentTasks.filter(
        (t) =>
          t.cycle_type === 2 &&
          t.parent_id === null &&
          t.is_completed === 0 &&
          t.promoted_to_today === 0 &&
          t.due_date !== null &&
          t.due_date <= endOfToday
      );
      if (toPromote.length === 0) return currentTasks;

      const ids = toPromote.map((t) => t.id);
      if (dbRef.current) {
        const placeholders = ids.map(() => "?").join(",");
        await dbRef.current.execute(
          `UPDATE task_items SET promoted_to_today = 1 WHERE id IN (${placeholders})`,
          ids
        );
      }
      const next = currentTasks.map((t) =>
        ids.includes(t.id) ? { ...t, promoted_to_today: 1 as const } : t
      );
      if (!dbRef.current) saveLocalTasks(next);
      return next;
    },
    [saveLocalTasks]
  );

  // 初始化加载数据（SQLite 或 localStorage）
  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoading(true);
      try {
        if (isTauriRuntime()) {
          const { default: Database } = await import("@tauri-apps/plugin-sql");
          const db = (await Database.load("sqlite:tasks.db")) as unknown as SqlDb;
          dbRef.current = db;

          let loadedBoards = await db.select<Board[]>(
            "SELECT id, name, theme_color, sort_order, created_at FROM boards ORDER BY sort_order ASC, id ASC"
          );
          if (loadedBoards.length === 0) {
            const now = Date.now();
            await db.execute(
              "INSERT INTO boards (name, theme_color, sort_order, created_at) VALUES (?, ?, ?, ?)",
              ["默认工作台", "#0F172A", 0, now]
            );
            loadedBoards = await db.select<Board[]>(
              "SELECT id, name, theme_color, sort_order, created_at FROM boards ORDER BY sort_order ASC, id ASC"
            );
          }

          const loadedTasks = await db.select<TaskItem[]>(
            "SELECT * FROM task_items ORDER BY sort_order ASC, created_at ASC"
          );

          const finalTasks = await runAutoPromoteDue(loadedTasks, settings.autoPromoteDue);
          if (!cancelled) {
            setBoards(loadedBoards);
            setTasks(finalTasks);
            const savedBoardId = Number(localStorage.getItem(STORAGE_ACTIVE_BOARD_KEY));
            if (loadedBoards.some((b) => b.id === savedBoardId)) {
              setActiveBoardId(savedBoardId);
            } else if (loadedBoards[0]) {
              setActiveBoardId(loadedBoards[0].id);
            }
          }
        } else {
          // 浏览器预览模式
          const rawBoards = localStorage.getItem(STORAGE_BOARDS_KEY);
          const rawTasks = localStorage.getItem(STORAGE_TASKS_KEY);
          const loadedBoards: Board[] = rawBoards ? JSON.parse(rawBoards) : createSeedBoards();
          const loadedTasks: TaskItem[] = rawTasks ? JSON.parse(rawTasks) : createSeedTasks();
          if (!rawBoards) saveLocalBoards(loadedBoards);
          if (!rawTasks) saveLocalTasks(loadedTasks);

          const finalTasks = await runAutoPromoteDue(loadedTasks, settings.autoPromoteDue);
          if (!cancelled) {
            setBoards(loadedBoards);
            setTasks(finalTasks);
            const savedBoardId = Number(localStorage.getItem(STORAGE_ACTIVE_BOARD_KEY));
            if (loadedBoards.some((b) => b.id === savedBoardId)) {
              setActiveBoardId(savedBoardId);
            } else if (loadedBoards[0]) {
              setActiveBoardId(loadedBoards[0].id);
            }
          }
        }
      } catch (err) {
        console.error("Failed to initialize sticky-console store:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [runAutoPromoteDue, saveLocalBoards, saveLocalTasks, settings.autoPromoteDue]);

  // 零点跨天检测
  useEffect(() => {
    const timer = setInterval(() => {
      const current = getTodayDateStr();
      if (current !== todayDate) {
        setTodayDate(current);
        setTasks((prev) => {
          void runAutoPromoteDue(prev, settings.autoPromoteDue);
          return prev;
        });
      }
    }, 60_000);
    return () => clearInterval(timer);
  }, [todayDate, runAutoPromoteDue, settings.autoPromoteDue]);

  // 切换分组
  const switchBoard = useCallback((boardId: number) => {
    setActiveBoardId(boardId);
    try {
      localStorage.setItem(STORAGE_ACTIVE_BOARD_KEY, String(boardId));
    } catch {
      // ignore
    }
  }, []);

  // 新建分组
  const addBoard = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const now = Date.now();
      const sortOrder = boards.length;
      if (dbRef.current) {
        const res = await dbRef.current.execute(
          "INSERT INTO boards (name, theme_color, sort_order, created_at) VALUES (?, ?, ?, ?)",
          [trimmed, "#0F172A", sortOrder, now]
        );
        const newId = res.lastInsertId ?? now;
        const created: Board = {
          id: newId,
          name: trimmed,
          theme_color: "#0F172A",
          sort_order: sortOrder,
          created_at: now,
        };
        setBoards((prev) => [...prev, created]);
        switchBoard(newId);
      } else {
        const newId = boards.reduce((max, b) => Math.max(max, b.id), 0) + 1;
        const created: Board = {
          id: newId,
          name: trimmed,
          theme_color: "#0F172A",
          sort_order: sortOrder,
          created_at: now,
        };
        const next = [...boards, created];
        setBoards(next);
        saveLocalBoards(next);
        switchBoard(newId);
      }
    },
    [boards, saveLocalBoards, switchBoard]
  );

  // 删除分组（至少保留 1 个）
  const deleteBoard = useCallback(
    async (boardId: number) => {
      if (boards.length <= 1) return;
      if (dbRef.current) {
        await dbRef.current.execute("DELETE FROM boards WHERE id = ?", [boardId]);
      }
      const nextBoards = boards.filter((b) => b.id !== boardId);
      const nextTasks = tasks.filter((t) => t.board_id !== boardId);
      setBoards(nextBoards);
      setTasks(nextTasks);
      if (!dbRef.current) {
        saveLocalBoards(nextBoards);
        saveLocalTasks(nextTasks);
      }
      if (activeBoardId === boardId && nextBoards[0]) {
        switchBoard(nextBoards[0].id);
      }
    },
    [boards, tasks, activeBoardId, saveLocalBoards, saveLocalTasks, switchBoard]
  );

  // 修改分组背景色
  const updateBoardColor = useCallback(
    async (boardId: number, themeColor: string) => {
      if (dbRef.current) {
        await dbRef.current.execute("UPDATE boards SET theme_color = ? WHERE id = ?", [
          themeColor,
          boardId,
        ]);
      }
      setBoards((prev) => {
        const next = prev.map((b) => (b.id === boardId ? { ...b, theme_color: themeColor } : b));
        if (!dbRef.current) saveLocalBoards(next);
        return next;
      });
    },
    [saveLocalBoards]
  );

  // 添加任务（主任务或长期子步骤）
  const addTask = useCallback(
    async (params: {
      title: string;
      cycleType: CycleType;
      priority: Priority;
      dueDate?: number | null;
      parentId?: number | null;
    }) => {
      const trimmed = params.title.trim();
      if (!trimmed) return;
      const now = Date.now();
      const targetDate = params.cycleType === 1 ? todayDate : null;
      const sortOrder = tasks.filter(
        (t) =>
          t.board_id === activeBoardId &&
          t.cycle_type === params.cycleType &&
          t.parent_id === (params.parentId ?? null)
      ).length;

      const promoted =
        params.cycleType === 2 &&
        settings.autoPromoteDue &&
        params.dueDate != null &&
        params.dueDate <= getEndOfDayMs(0)
          ? 1
          : 0;

      if (dbRef.current) {
        const res = await dbRef.current.execute(
          `INSERT INTO task_items
           (board_id, parent_id, title, cycle_type, priority, is_completed, promoted_to_today, due_date, target_date, sort_order, created_at, completed_at)
           VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, NULL)`,
          [
            activeBoardId,
            params.parentId ?? null,
            trimmed,
            params.cycleType,
            params.priority,
            promoted,
            params.dueDate ?? null,
            targetDate,
            sortOrder,
            now,
          ]
        );
        const created: TaskItem = {
          id: res.lastInsertId ?? now,
          board_id: activeBoardId,
          parent_id: params.parentId ?? null,
          title: trimmed,
          cycle_type: params.cycleType,
          priority: params.priority,
          is_completed: 0,
          promoted_to_today: promoted as 0 | 1,
          due_date: params.dueDate ?? null,
          target_date: targetDate,
          sort_order: sortOrder,
          created_at: now,
          completed_at: null,
        };
        setTasks((prev) => [...prev, created]);
      } else {
        const newId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
        const created: TaskItem = {
          id: newId,
          board_id: activeBoardId,
          parent_id: params.parentId ?? null,
          title: trimmed,
          cycle_type: params.cycleType,
          priority: params.priority,
          is_completed: 0,
          promoted_to_today: promoted as 0 | 1,
          due_date: params.dueDate ?? null,
          target_date: targetDate,
          sort_order: sortOrder,
          created_at: now,
          completed_at: null,
        };
        const next = [...tasks, created];
        setTasks(next);
        saveLocalTasks(next);
      }
    },
    [activeBoardId, settings.autoPromoteDue, tasks, todayDate, saveLocalTasks]
  );

  // 切换完成状态（跨周期实时同步）
  const toggleComplete = useCallback(
    async (taskId: number) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextCompleted: 0 | 1 = target.is_completed === 1 ? 0 : 1;
      const completedAt = nextCompleted === 1 ? Date.now() : null;

      if (dbRef.current) {
        await dbRef.current.execute(
          "UPDATE task_items SET is_completed = ?, completed_at = ? WHERE id = ?",
          [nextCompleted, completedAt, taskId]
        );
      }
      setTasks((prev) => {
        const next = prev.map((t) =>
          t.id === taskId ? { ...t, is_completed: nextCompleted, completed_at: completedAt } : t
        );
        if (!dbRef.current) saveLocalTasks(next);
        return next;
      });
    },
    [tasks, saveLocalTasks]
  );

  // 循环切换四级优先级 (0 -> 1 -> 2 -> 3 -> 0) 或指定优先级
  const cyclePriority = useCallback(
    async (taskId: number, explicitPriority?: Priority) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const order: Priority[] = [0, 1, 2, 3];
      const nextPriority =
        explicitPriority ?? order[(order.indexOf(target.priority) + 1) % order.length];

      if (dbRef.current) {
        await dbRef.current.execute("UPDATE task_items SET priority = ? WHERE id = ?", [
          nextPriority,
          taskId,
        ]);
      }
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === taskId ? { ...t, priority: nextPriority } : t));
        if (!dbRef.current) saveLocalTasks(next);
        return next;
      });
    },
    [tasks, saveLocalTasks]
  );

  // 推入/移出今日
  const togglePromoteToday = useCallback(
    async (taskId: number) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextPromoted: 0 | 1 = target.promoted_to_today === 1 ? 0 : 1;

      if (dbRef.current) {
        await dbRef.current.execute("UPDATE task_items SET promoted_to_today = ? WHERE id = ?", [
          nextPromoted,
          taskId,
        ]);
      }
      setTasks((prev) => {
        const next = prev.map((t) =>
          t.id === taskId ? { ...t, promoted_to_today: nextPromoted } : t
        );
        if (!dbRef.current) saveLocalTasks(next);
        return next;
      });
    },
    [tasks, saveLocalTasks]
  );

  // 编辑标题
  const updateTaskTitle = useCallback(
    async (taskId: number, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      if (dbRef.current) {
        await dbRef.current.execute("UPDATE task_items SET title = ? WHERE id = ?", [
          trimmed,
          taskId,
        ]);
      }
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === taskId ? { ...t, title: trimmed } : t));
        if (!dbRef.current) saveLocalTasks(next);
        return next;
      });
    },
    [saveLocalTasks]
  );

  // 更新短期截止日期
  const updateDueDate = useCallback(
    async (taskId: number, dueDate: number | null) => {
      if (dbRef.current) {
        await dbRef.current.execute("UPDATE task_items SET due_date = ? WHERE id = ?", [
          dueDate,
          taskId,
        ]);
      }
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === taskId ? { ...t, due_date: dueDate } : t));
        if (!dbRef.current) saveLocalTasks(next);
        return next;
      });
    },
    [saveLocalTasks]
  );

  // 删除任务（级联删除子任务）
  const deleteTask = useCallback(
    async (taskId: number) => {
      if (dbRef.current) {
        await dbRef.current.execute("DELETE FROM task_items WHERE id = ? OR parent_id = ?", [
          taskId,
          taskId,
        ]);
      }
      setTasks((prev) => {
        const next = prev.filter((t) => t.id !== taskId && t.parent_id !== taskId);
        if (!dbRef.current) saveLocalTasks(next);
        return next;
      });
    },
    [saveLocalTasks]
  );

  // 一键顺延昨日未完成任务至今日
  const rolloverYesterdayTasks = useCallback(async () => {
    const overdueIds = tasks
      .filter(
        (t) =>
          t.board_id === activeBoardId &&
          t.cycle_type === 1 &&
          t.is_completed === 0 &&
          t.target_date !== null &&
          t.target_date < todayDate
      )
      .map((t) => t.id);

    if (overdueIds.length === 0) return;

    if (dbRef.current) {
      const placeholders = overdueIds.map(() => "?").join(",");
      await dbRef.current.execute(
        `UPDATE task_items SET target_date = ? WHERE id IN (${placeholders})`,
        [todayDate, ...overdueIds]
      );
    }
    setTasks((prev) => {
      const next = prev.map((t) =>
        overdueIds.includes(t.id) ? { ...t, target_date: todayDate } : t
      );
      if (!dbRef.current) saveLocalTasks(next);
      return next;
    });
  }, [tasks, activeBoardId, todayDate, saveLocalTasks]);

  // 派生列表与计数
  const boardTasks = useMemo(
    () => tasks.filter((t) => t.board_id === activeBoardId),
    [tasks, activeBoardId]
  );

  const todayTasks = useMemo(() => {
    const filtered = boardTasks.filter(
      (t) => t.cycle_type === 1 || (t.promoted_to_today === 1 && t.is_completed === 0)
    );
    return sortTasks(filtered, 1);
  }, [boardTasks]);

  const shortTermTasks = useMemo(() => {
    const filtered = boardTasks.filter((t) => t.cycle_type === 2 && t.parent_id === null);
    return sortTasks(filtered, 2);
  }, [boardTasks]);

  const longTermTasks = useMemo(() => {
    const filtered = boardTasks.filter((t) => t.cycle_type === 3 && t.parent_id === null);
    return sortTasks(filtered, 3);
  }, [boardTasks]);

  const subtasksMap = useMemo(() => {
    const map = new Map<number, TaskItem[]>();
    for (const t of boardTasks) {
      if (t.parent_id !== null) {
        const list = map.get(t.parent_id) ?? [];
        list.push(t);
        map.set(t.parent_id, list);
      }
    }
    for (const [key, list] of map.entries()) {
      map.set(key, sortTasks(list, 3));
    }
    return map;
  }, [boardTasks]);

  const yesterdayPendingCount = useMemo(
    () =>
      boardTasks.filter(
        (t) =>
          t.cycle_type === 1 &&
          t.is_completed === 0 &&
          t.target_date !== null &&
          t.target_date < todayDate
      ).length,
    [boardTasks, todayDate]
  );

  const counts = useMemo(
    () => ({
      1: todayTasks.filter((t) => t.is_completed === 0).length,
      2: shortTermTasks.filter((t) => t.is_completed === 0).length,
      3: longTermTasks.filter((t) => t.is_completed === 0).length,
    }),
    [todayTasks, shortTermTasks, longTermTasks]
  );

  return {
    loading,
    boards,
    activeBoardId,
    activeCycle,
    setActiveCycle,
    settings,
    updateSettings,
    todayTasks,
    shortTermTasks,
    longTermTasks,
    subtasksMap,
    yesterdayPendingCount,
    counts,
    switchBoard,
    addBoard,
    deleteBoard,
    updateBoardColor,
    addTask,
    toggleComplete,
    cyclePriority,
    togglePromoteToday,
    updateTaskTitle,
    updateDueDate,
    deleteTask,
    rolloverYesterdayTasks,
  };
}
