export type CycleType = 1 | 2 | 3; // 1=当日(Today), 2=短期(Short-term), 3=长期(Long-term)
export type Priority = 0 | 1 | 2 | 3; // 0=无, 1=低(蓝), 2=中(黄), 3=高(红)

export interface Board {
  id: number;
  name: string;
  theme_color: string;
  sort_order: number;
  created_at: number;
}

export interface TaskItem {
  id: number;
  board_id: number;
  parent_id: number | null;
  title: string;
  cycle_type: CycleType;
  priority: Priority;
  is_completed: 0 | 1;
  promoted_to_today: 0 | 1;
  due_date: number | null;
  target_date: string | null; // 'YYYY-MM-DD'
  sort_order: number;
  created_at: number;
  completed_at: number | null;
}

export interface AppSettings {
  theme: "dark" | "light";
  opacity: number; // 0.6 ~ 1.0
  alwaysOnTop: boolean;
  autoPromoteDue: boolean;
  autostart: boolean;
  collapsed: boolean;
  capsuleMode: boolean;
  dockSide: "left" | "right";
}

export interface StickyShellBridge {
  setAlwaysOnTop: (flag: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  enterCapsule: (side?: "left" | "right") => void;
  exitCapsule: () => void;
  closeWindow: () => void;
  hideWindow: () => void;
  onCapsuleChange: (cb: (payload: { capsuleMode: boolean; dockSide: "left" | "right" }) => void) => () => void;
}

declare global {
  interface Window {
    stickyShell?: StickyShellBridge;
  }
}

export interface PriorityMeta {
  value: Priority;
  label: string;
  shortLabel: string;
  dotClass: string;
  ringClass: string;
  textClass: string;
}

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  3: {
    value: 3,
    label: "高优先级",
    shortLabel: "P0",
    dotClass: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.55)]",
    ringClass: "ring-rose-500/40",
    textClass: "text-rose-400",
  },
  2: {
    value: 2,
    label: "中优先级",
    shortLabel: "P1",
    dotClass: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.45)]",
    ringClass: "ring-amber-400/40",
    textClass: "text-amber-400",
  },
  1: {
    value: 1,
    label: "低优先级",
    shortLabel: "P2",
    dotClass: "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.45)]",
    ringClass: "ring-sky-400/40",
    textClass: "text-sky-400",
  },
  0: {
    value: 0,
    label: "无优先级",
    shortLabel: "-",
    dotClass: "bg-slate-400/40 dark:bg-slate-500/50",
    ringClass: "ring-slate-400/30",
    textClass: "text-slate-400",
  },
};
