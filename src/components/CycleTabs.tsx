import React from "react";
import type { CycleType } from "../types/task";

interface CycleTabsProps {
  activeCycle: CycleType;
  counts: Record<CycleType, number>;
  onSelectCycle: (cycle: CycleType) => void;
}

const TABS: { type: CycleType; label: string; shortcut: string }[] = [
  { type: 1, label: "当日", shortcut: "Alt+1" },
  { type: 2, label: "短期", shortcut: "Alt+2" },
  { type: 3, label: "长期", shortcut: "Alt+3" },
];

export const CycleTabs: React.FC<CycleTabsProps> = ({
  activeCycle,
  counts,
  onSelectCycle,
}) => {
  return (
    <div className="px-2.5 pt-2 pb-1.5 shrink-0">
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-white/[0.06]">
        {TABS.map((tab) => {
          const isActive = activeCycle === tab.type;
          const count = counts[tab.type];
          return (
            <button
              key={tab.type}
              type="button"
              onClick={() => onSelectCycle(tab.type)}
              title={`${tab.label}任务 (${tab.shortcut})`}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1 text-xs font-medium transition-all ${
                isActive
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800/90 dark:text-white"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                  isActive
                    ? "bg-sky-500/15 text-sky-600 dark:bg-sky-400/20 dark:text-sky-300"
                    : "bg-slate-300/60 text-slate-600 dark:bg-white/10 dark:text-slate-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
