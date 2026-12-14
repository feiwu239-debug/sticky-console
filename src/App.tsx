import React, { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { CycleTabs } from "./components/CycleTabs";
import { HeaderBar } from "./components/HeaderBar";
import { QuickInput } from "./components/QuickInput";
import { TaskList } from "./components/TaskList";
import { isTauriRuntime, useTaskStore } from "./store/useTaskStore";

const FULL_WIDTH = 340;
const FULL_HEIGHT = 480;
const COLLAPSED_HEIGHT = 34;
const CAPSULE_WIDTH = 52;
const CAPSULE_HEIGHT = 148;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(15, 23, 42, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(15, 23, 42, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function App() {
  const {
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
    deleteTask,
    rolloverYesterdayTasks,
  } = useTaskStore();

  const expandedHeightRef = useRef<number>(FULL_HEIGHT);
  const lastRectRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);

  // 启动时确保退出上次遗留的胶囊状态，恢复正常窗口
  useEffect(() => {
    if (settings.capsuleMode && window.stickyShell) {
      updateSettings({ capsuleMode: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 监听 Electron 主进程贴边自动收起/展开事件
  useEffect(() => {
    if (!window.stickyShell?.onCapsuleChange) return;
    return window.stickyShell.onCapsuleChange(({ capsuleMode, dockSide }) => {
      updateSettings({ capsuleMode, dockSide });
    });
  }, [updateSettings]);

  // 同步 html.dark 类名
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [settings.theme]);

  // 同步窗口置顶状态
  useEffect(() => {
    if (window.stickyShell) {
      window.stickyShell.setAlwaysOnTop(settings.alwaysOnTop);
      return;
    }
    if (!isTauriRuntime()) return;
    import("@tauri-apps/api/window")
      .then(({ getCurrentWindow }) => getCurrentWindow().setAlwaysOnTop(settings.alwaysOnTop))
      .catch(() => {});
  }, [settings.alwaysOnTop]);

  // 同步向上折叠高度
  useEffect(() => {
    if (settings.capsuleMode) return;

    if (window.stickyShell) {
      window.stickyShell.setCollapsed(settings.collapsed);
      return;
    }

    if (isTauriRuntime()) {
      (async () => {
        try {
          const { getCurrentWindow, LogicalSize } = await import("@tauri-apps/api/window");
          const win = getCurrentWindow();
          const factor = await win.scaleFactor();
          const physSize = await win.innerSize();
          const logicalW = Math.round(physSize.width / factor);
          const logicalH = Math.round(physSize.height / factor);
          if (settings.collapsed) {
            if (logicalH > 60) {
              expandedHeightRef.current = logicalH;
            }
            await win.setSize(new LogicalSize(logicalW, COLLAPSED_HEIGHT));
          } else {
            await win.setSize(new LogicalSize(logicalW, expandedHeightRef.current || FULL_HEIGHT));
          }
        } catch {
          // ignore
        }
      })();
    }
  }, [settings.collapsed, settings.capsuleMode]);

  // 手动进入贴边胶囊模式
  const enterCapsuleMode = useCallback(async () => {
    if (window.stickyShell) {
      window.stickyShell.enterCapsule();
      return;
    }

    if (isTauriRuntime()) {
      try {
        const { getCurrentWindow, currentMonitor, LogicalSize, PhysicalPosition } = await import(
          "@tauri-apps/api/window"
        );
        const win = getCurrentWindow();
        const factor = await win.scaleFactor();
        const pos = await win.outerPosition();
        const size = await win.outerSize();
        const monitor = await currentMonitor();
        const screenW = monitor?.size.width ?? 1920;
        const side: "left" | "right" = pos.x + size.width / 2 < screenW / 2 ? "left" : "right";

        lastRectRef.current = {
          x: pos.x,
          y: pos.y,
          width: Math.round(size.width / factor),
          height: Math.round(size.height / factor),
        };

        await win.setSize(new LogicalSize(CAPSULE_WIDTH, CAPSULE_HEIGHT));
        const targetX = side === "left" ? 0 : Math.max(0, screenW - Math.round(CAPSULE_WIDTH * factor));
        await win.setPosition(new PhysicalPosition(targetX, pos.y));
        updateSettings({ capsuleMode: true, dockSide: side });
      } catch {
        updateSettings({ capsuleMode: true });
      }
    } else {
      updateSettings({ capsuleMode: true });
    }
  }, [updateSettings]);

  // 点击胶囊恢复展开
  const exitCapsuleMode = useCallback(async () => {
    if (window.stickyShell) {
      window.stickyShell.exitCapsule();
      return;
    }

    const saved = lastRectRef.current;
    if (isTauriRuntime()) {
      try {
        const { getCurrentWindow, currentMonitor, LogicalSize, PhysicalPosition } = await import(
          "@tauri-apps/api/window"
        );
        const win = getCurrentWindow();
        const factor = await win.scaleFactor();
        const pos = await win.outerPosition();
        const monitor = await currentMonitor();
        const screenW = monitor?.size.width ?? 1920;
        const restoreW = saved?.width ?? FULL_WIDTH;
        const restoreH = settings.collapsed ? COLLAPSED_HEIGHT : saved?.height ?? FULL_HEIGHT;

        await win.setSize(new LogicalSize(restoreW, restoreH));
        const restoreX =
          saved?.x ??
          (settings.dockSide === "left"
            ? 12
            : Math.max(0, screenW - Math.round(restoreW * factor) - 12));
        await win.setPosition(new PhysicalPosition(restoreX, saved?.y ?? pos.y));
      } catch {
        // ignore
      }
    }
    updateSettings({ capsuleMode: false });
  }, [settings.collapsed, settings.dockSide, updateSettings]);

  // 初始化读取开机自启状态
  useEffect(() => {
    if (!isTauriRuntime()) return;
    import("@tauri-apps/plugin-autostart")
      .then(async ({ isEnabled }) => {
        const enabled = await isEnabled();
        updateSettings({ autostart: enabled });
      })
      .catch(() => {});
  }, [updateSettings]);

  const handleToggleAutostart = useCallback(
    async (enabled: boolean) => {
      updateSettings({ autostart: enabled });
      if (!isTauriRuntime()) return;
      try {
        const { enable, disable } = await import("@tauri-apps/plugin-autostart");
        if (enabled) {
          await enable();
        } else {
          await disable();
        }
      } catch (err) {
        console.error("Failed to toggle autostart:", err);
      }
    },
    [updateSettings]
  );

  const handleCloseWindow = useCallback(async () => {
    if (window.stickyShell) {
      window.stickyShell.closeWindow();
      return;
    }
    if (isTauriRuntime()) {
      try {
        const { getCurrentWindow } = await import("@tauri-apps/api/window");
        await getCurrentWindow().hide();
      } catch {
        // ignore
      }
      return;
    }
    window.close();
  }, []);

  // 全局快捷键监听：Alt+1 / Alt+2 / Alt+3 切换周期 Tab
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.key === "1") {
          e.preventDefault();
          setActiveCycle(1);
        } else if (e.key === "2") {
          e.preventDefault();
          setActiveCycle(2);
        } else if (e.key === "3") {
          e.preventDefault();
          setActiveCycle(3);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setActiveCycle]);

  const currentTasks =
    activeCycle === 1 ? todayTasks : activeCycle === 2 ? shortTermTasks : longTermTasks;

  const handleAddSubtask = useCallback(
    (parentId: number, title: string) => {
      void addTask({
        title,
        cycleType: 3,
        priority: 0,
        parentId,
      });
    },
    [addTask]
  );

  const activeBoard = boards.find((b) => b.id === activeBoardId) ?? boards[0];
  const bgHex = activeBoard?.theme_color ?? (settings.theme === "dark" ? "#0F172A" : "#F8FAFC");
  const cardBgStyle: React.CSSProperties = {
    backgroundColor: hexToRgba(bgHex, settings.opacity),
  };

  const handleUpdateBoardColor = useCallback(
    (boardId: number, color: string, isLight: boolean) => {
      void updateBoardColor(boardId, color);
      updateSettings({ theme: isLight ? "light" : "dark" });
    },
    [updateBoardColor, updateSettings]
  );

  // 贴边胶囊模式视图
  if (settings.capsuleMode) {
    return (
      <div className="h-full w-full p-0 flex items-start justify-start">
        <button
          type="button"
          onClick={() => void exitCapsuleMode()}
          style={cardBgStyle}
          title="点击展开便签控制台"
          className={`flex h-full w-full flex-col items-center justify-between border border-slate-300/70 py-3 backdrop-blur-xl transition-all hover:brightness-110 dark:border-white/15 shadow-lg ${
            settings.dockSide === "left" ? "rounded-r-2xl border-l-0" : "rounded-l-2xl border-r-0"
          }`}
        >
          <Layers className="h-4 w-4 text-sky-500 dark:text-sky-400" />
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 [writing-mode:vertical-rl]">
              今日
            </span>
            <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-sky-500/20 px-1 py-0.5 text-[11px] font-bold text-sky-600 dark:text-sky-300 tabular-nums">
              {counts[1]}
            </span>
          </div>
          {settings.dockSide === "left" ? (
            <ChevronRight className="h-4 w-4 text-slate-500 dark:text-slate-300" />
          ) : (
            <ChevronLeft className="h-4 w-4 text-slate-500 dark:text-slate-300" />
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="h-full w-full p-0 flex items-start justify-start">
      <div
        style={cardBgStyle}
        className={`flex flex-col w-full overflow-hidden rounded-2xl border backdrop-blur-xl transition-all ${
          settings.collapsed ? "h-[34px]" : "h-full"
        } border-slate-300/70 dark:border-white/15`}
      >
        <HeaderBar
          boards={boards}
          activeBoardId={activeBoardId}
          settings={settings}
          onSwitchBoard={switchBoard}
          onAddBoard={(name) => void addBoard(name)}
          onDeleteBoard={(id) => void deleteBoard(id)}
          onUpdateBoardColor={handleUpdateBoardColor}
          onUpdateSettings={updateSettings}
          onToggleAutostart={(enabled) => void handleToggleAutostart(enabled)}
          onEnterCapsule={() => void enterCapsuleMode()}
          onCloseWindow={() => void handleCloseWindow()}
        />

        {!settings.collapsed && (
          <>
            <CycleTabs
              activeCycle={activeCycle}
              counts={counts}
              onSelectCycle={setActiveCycle}
            />

            <QuickInput
              activeCycle={activeCycle}
              onAddTask={(params) => void addTask(params)}
            />

            {loading ? (
              <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
                加载中...
              </div>
            ) : (
              <TaskList
                activeCycle={activeCycle}
                tasks={currentTasks}
                subtasksMap={subtasksMap}
                yesterdayPendingCount={yesterdayPendingCount}
                onRolloverYesterday={() => void rolloverYesterdayTasks()}
                onToggleComplete={(id) => void toggleComplete(id)}
                onCyclePriority={(id, p) => void cyclePriority(id, p)}
                onTogglePromoteToday={(id) => void togglePromoteToday(id)}
                onUpdateTitle={(id, title) => void updateTaskTitle(id, title)}
                onDelete={(id) => void deleteTask(id)}
                onAddSubtask={handleAddSubtask}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default App;
