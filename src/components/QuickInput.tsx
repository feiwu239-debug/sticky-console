import React, { useMemo, useState } from "react";
import { Calendar, CornerDownLeft } from "lucide-react";
import { PRIORITY_META, type CycleType, type Priority } from "../types/task";

interface QuickInputProps {
  activeCycle: CycleType;
  onAddTask: (params: {
    title: string;
    cycleType: CycleType;
    priority: Priority;
    dueDate?: number | null;
  }) => void;
}

function parsePriorityPrefix(raw: string): { priority: Priority; cleanTitle: string } {
  const trimmedStart = raw.trimStart();
  if (trimmedStart.startsWith("!!!")) {
    return { priority: 3, cleanTitle: trimmedStart.slice(3).trim() };
  }
  if (trimmedStart.startsWith("!!")) {
    return { priority: 2, cleanTitle: trimmedStart.slice(2).trim() };
  }
  if (trimmedStart.startsWith("!")) {
    return { priority: 1, cleanTitle: trimmedStart.slice(1).trim() };
  }
  return { priority: 0, cleanTitle: raw.trim() };
}

function dateStrToEndOfDayMs(dateStr: string): number | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

export const QuickInput: React.FC<QuickInputProps> = ({ activeCycle, onAddTask }) => {
  const [text, setText] = useState("");
  const [dueDateStr, setDueDateStr] = useState<string>("");

  const parsed = useMemo(() => parsePriorityPrefix(text), [text]);
  const priorityMeta = PRIORITY_META[parsed.priority];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.cleanTitle) return;
    onAddTask({
      title: parsed.cleanTitle,
      cycleType: activeCycle,
      priority: parsed.priority,
      dueDate: activeCycle === 2 ? dateStrToEndOfDayMs(dueDateStr) : null,
    });
    setText("");
    if (activeCycle === 2) {
      setDueDateStr("");
    }
  };

  const placeholder =
    activeCycle === 1
      ? "输入今日待办，开头 ! / !! / !!! 设优先级..."
      : activeCycle === 2
      ? "输入短期任务，回车添加..."
      : "输入长期目标，回车添加并拆分步骤...";

  return (
    <form onSubmit={handleSubmit} className="px-2.5 pb-2 shrink-0">
      <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/75 px-2.5 py-1.5 shadow-sm focus-within:border-sky-500/70 focus-within:ring-1 focus-within:ring-sky-500/30 dark:border-white/10 dark:bg-white/[0.06] dark:focus-within:border-sky-400/60 transition-all">
        {/* 优先级实时指示点 */}
        <span
          className={`h-2 w-2 shrink-0 rounded-full transition-colors ${priorityMeta.dotClass}`}
          title={priorityMeta.label}
        />

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {parsed.priority > 0 && (
          <span
            className={`shrink-0 rounded px-1 py-0.5 text-[10px] font-semibold ${priorityMeta.textClass} bg-slate-100 dark:bg-white/10`}
          >
            {priorityMeta.shortLabel}
          </span>
        )}

        <button
          type="submit"
          disabled={!parsed.cleanTitle}
          className="shrink-0 rounded-md p-1 text-slate-400 hover:text-sky-500 disabled:opacity-30 transition-colors"
          title="回车添加"
        >
          <CornerDownLeft className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 短期 Tab 额外显示截止日期选择器 */}
      {activeCycle === 2 && (
        <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3 text-sky-500/80" />
            <span>截止日期:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dueDateStr}
              onChange={(e) => setDueDateStr(e.target.value)}
              className="rounded-md border border-slate-200/80 bg-white/70 px-1.5 py-0.5 text-[11px] text-slate-700 focus:outline-none focus:border-sky-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:[color-scheme:dark]"
            />
            {dueDateStr && (
              <button
                type="button"
                onClick={() => setDueDateStr("")}
                className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                清除
              </button>
            )}
          </div>
        </div>
      )}
    </form>
  );
};
