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
  const suppressEdgeSnapUntilRef = useRef<number>(0);
  const isTransitioningRef = useRef<boolean>(false);
  const capsuleModeRef = useRef<boolean>(settings.capsuleMode);
  const dockSideRef = useRef<"left" | "right">(settings.dockSide);
  const collapsedRef = useRef<boolean>(settings.collapsed);

  useEffect(() => {
    capsuleModeRef.current = settings.capsuleMode;
  }, [settings.capsuleMode]);

  useEffect(() => {
    dockSideRef.current = settings.dockSide;
  }, [settings.dockSide]);

  useEffect(() => {
    collapsedRef.current = settings.collapsed;
  }, [settings.collapsed]);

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
        if (isTransitioningRef.current) return;
        try {
          const { getCurrentWindow, LogicalSize } = await import("@tauri-apps/api/window");
          const win = getCurrentWindow();
          const factor = await win.scaleFactor();
          const physSize = await win.innerSize();
          const currentLogicalW = Math.round(physSize.width / factor);
          const logicalW =
            currentLogicalW <= CAPSULE_WIDTH + 8
              ? lastRectRef.current?.width ?? FULL_WIDTH
              : currentLogicalW;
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

  // 手动或贴边进入胶囊模式
  const enterCapsuleMode = useCallback(
    async (explicitSide?: "left" | "right") => {
      if (window.stickyShell) {
        window.stickyShell.enterCapsule();
        return;
      }

      if (isTauriRuntime()) {
        if (isTransitioningRef.current || capsuleModeRef.current) return;
        isTransitioningRef.current = true;
        try {
          const {
            getCurrentWindow,
            currentMonitor,
            primaryMonitor,
            LogicalSize,
            PhysicalPosition,
          } = await import("@tauri-apps/api/window");
          const win = getCurrentWindow();
          const factor = await win.scaleFactor();
          const pos = await win.outerPosition();
          const size = await win.outerSize();
          const monitor = (await currentMonitor()) ?? (await primaryMonitor());

          const workPos = monitor?.workArea.position ?? monitor?.position ?? { x: 0, y: 0 };
          const workSize = monitor?.workArea.size ?? monitor?.size ?? { width: 1920, height: 1080 };
          const logicalW = Math.max(280, Math.round(size.width / factor));
          const logicalH = Math.max(COLLAPSED_HEIGHT, Math.round(size.height / factor));

          if (!collapsedRef.current && logicalH > 60) {
            expandedHeightRef.current = logicalH;
          }

          if (logicalW >= 280) {
            lastRectRef.current = {
              x: pos.x,
              y: pos.y,
              width: logicalW,
              height: collapsedRef.current ? expandedHeightRef.current : logicalH,
            };
          }

          const centerX = pos.x + size.width / 2;
          const midX = workPos.x + workSize.width / 2;
          const side: "left" | "right" = explicitSide ?? (centerX < midX ? "left" : "right");

          const capsulePhysW = Math.round(CAPSULE_WIDTH * factor);
          const capsulePhysH = Math.round(CAPSULE_HEIGHT * factor);
          const targetX =
            side === "left"
              ? workPos.x
              : Math.max(workPos.x, workPos.x + workSize.width - capsulePhysW);
          const minY = workPos.y;
          const maxY = Math.max(minY, workPos.y + workSize.height - capsulePhysH);
          const targetY = Math.max(minY, Math.min(pos.y, maxY));

          suppressEdgeSnapUntilRef.current = Date.now() + 1500;
          capsuleModeRef.current = true;
          dockSideRef.current = side;
          updateSettings({ capsuleMode: true, dockSide: side });

          try {
            await win.setSkipTaskbar(true);
          } catch {
            // ignore
          }
          await win.setSize(new LogicalSize(CAPSULE_WIDTH, CAPSULE_HEIGHT));
          await win.setPosition(new PhysicalPosition(targetX, targetY));
          return;
        } catch {
          capsuleModeRef.current = false;
          updateSettings({ capsuleMode: false });
          return;
        } finally {
          isTransitioningRef.current = false;
        }
      }
      updateSettings({ capsuleMode: true });
    },
    [updateSettings]
  );

  // 点击胶囊恢复展开
  const exitCapsuleMode = useCallback(async () => {
    if (window.stickyShell) {
      window.stickyShell.exitCapsule();
      return;
    }

    const saved = lastRectRef.current;
    if (isTauriRuntime()) {
      if (isTransitioningRef.current || !capsuleModeRef.current) return;
      isTransitioningRef.current = true;
      try {
        const {
          getCurrentWindow,
          currentMonitor,
          primaryMonitor,
          LogicalSize,
          PhysicalPosition,
        } = await import("@tauri-apps/api/window");
        const win = getCurrentWindow();
        const factor = await win.scaleFactor();
        const pos = await win.outerPosition();
        const monitor = (await currentMonitor()) ?? (await primaryMonitor());

        const workPos = monitor?.workArea.position ?? monitor?.position ?? { x: 0, y: 0 };
        const workSize = monitor?.workArea.size ?? monitor?.size ?? { width: 1920, height: 1080 };
        const restoreW = Math.max(280, saved?.width ?? FULL_WIDTH);
        const restoreH = collapsedRef.current
          ? COLLAPSED_HEIGHT
          : Math.max(320, saved?.height ?? expandedHeightRef.current ?? FULL_HEIGHT);

        const restorePhysW = Math.round(restoreW * factor);
        const restorePhysH = Math.round(restoreH * factor);
        const edgeGapPhys = Math.round(24 * factor);
        const edgeThresholdPhys = Math.round(16 * factor);

        let restoreX =
          saved?.x ??
          (dockSideRef.current === "left"
            ? workPos.x + edgeGapPhys
            : Math.max(workPos.x, workPos.x + workSize.width - restorePhysW - edgeGapPhys));

        if (dockSideRef.current === "left" && restoreX <= workPos.x + edgeThresholdPhys) {
          restoreX = workPos.x + edgeGapPhys;
        } else if (
          dockSideRef.current === "right" &&
          restoreX + restorePhysW >= workPos.x + workSize.width - edgeThresholdPhys
        ) {
          restoreX = Math.max(workPos.x, workPos.x + workSize.width - restorePhysW - edgeGapPhys);
        }

        const minY = workPos.y;
        const maxY = Math.max(minY, workPos.y + workSize.height - restorePhysH);
        const restoreY = Math.max(minY, Math.min(saved?.y ?? pos.y, maxY));

        suppressEdgeSnapUntilRef.current = Date.now() + 1500;
        capsuleModeRef.current = false;
        updateSettings({ capsuleMode: false });

        try {
          await win.setSkipTaskbar(false);
        } catch {
          // ignore
        }
        await win.setSize(new LogicalSize(restoreW, restoreH));
        await win.setPosition(new PhysicalPosition(restoreX, restoreY));
        await win.setSize(new LogicalSize(restoreW, restoreH));
        return;
      } catch {
        // ignore
      } finally {
        isTransitioningRef.current = false;
      }
    }
    updateSettings({ capsuleMode: false });
  }, [updateSettings]);

  // Tauri 窗口移动停止/释放后检测靠近屏幕左右边缘自动折叠成胶囊
  useEffect(() => {
    if (!isTauriRuntime() || window.stickyShell) return;
    let unlisten: (() => void) | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    (async () => {
      try {
        const { getCurrentWindow, currentMonitor, primaryMonitor } = await import(
          "@tauri-apps/api/window"
        );
        const win = getCurrentWindow();
        unlisten = await win.onMoved(async ({ payload: pos }) => {
          if (cancelled) return;
          if (capsuleModeRef.current || isTransitioningRef.current) return;
          if (Date.now() < suppressEdgeSnapUntilRef.current) return;

          if (settleTimer) clearTimeout(settleTimer);
          settleTimer = setTimeout(async () => {
            if (cancelled || capsuleModeRef.current || isTransitioningRef.current) return;
            if (Date.now() < suppressEdgeSnapUntilRef.current) return;

            try {
              const latestPos = await win.outerPosition();
              if (cancelled || capsuleModeRef.current || isTransitioningRef.current) return;
              if (Date.now() < suppressEdgeSnapUntilRef.current) return;

              const factor = await win.scaleFactor();
              const size = await win.outerSize();
              const monitor = (await currentMonitor()) ?? (await primaryMonitor());
              const workPos = monitor?.workArea.position ?? monitor?.position ?? { x: 0, y: 0 };
              const workSize = monitor?.workArea.size ?? monitor?.size ?? { width: 1920, height: 1080 };
              const thresholdPhys = Math.round(14 * factor);
              const checkX = latestPos?.x ?? pos.x;

              if (checkX <= workPos.x + thresholdPhys) {
                void enterCapsuleMode("left");
              } else if (checkX + size.width >= workPos.x + workSize.width - thresholdPhys) {
                void enterCapsuleMode("right");
              }
            } catch {
              // ignore
            }
          }, 420);
        });
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
      if (settleTimer) clearTimeout(settleTimer);
      if (unlisten) unlisten();
    };
  }, [enterCapsuleMode]);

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
    const capsuleBgStyle: React.CSSProperties = {
      backgroundColor: hexToRgba(bgHex, Math.min(0.88, Math.max(0.75, settings.opacity))),
    };
    return (
      <div className="h-[148px] w-[52px] overflow-hidden bg-transparent p-0 flex items-center justify-center">
        <button
          type="button"
          onClick={() => void exitCapsuleMode()}
          style={capsuleBgStyle}
          title="点击展开便签控制台"
          className={`flex h-full w-full flex-col items-center justify-between border border-slate-300/70 py-3 transition-colors hover:brightness-110 dark:border-white/15 ${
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
