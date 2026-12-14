import React, { useState } from "react";
import {
  ArrowUpToLine,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { PRIORITY_META, type CycleType, type Priority, type TaskItem } from "../types/task";

interface TaskItemRowProps {
  task: TaskItem;
  viewCycle: CycleType;
  subtasks?: TaskItem[];
  onToggleComplete: (id: number) => void;
  onCyclePriority: (id: number, explicit?: Priority) => void;
  onTogglePromoteToday: (id: number) => void;
  onUpdateTitle: (id: number, title: string) => void;
  onDelete: (id: number) => void;
  onAddSubtask?: (parentId: number, title: string) => void;
}

function getCountdownBadge(dueDate: number | null): {
  label: string;
  className: string;
} | null {
  if (dueDate === null) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dueObj = new Date(dueDate);
  const dueStart = new Date(dueObj.getFullYear(), dueObj.getMonth(), dueObj.getDate()).getTime();
  const diffDays = Math.round((dueStart - todayStart) / 86400_000);

  if (diffDays < 0) {
    return {
      label: `逾期${Math.abs(diffDays)}天`,
      className: "bg-rose-500/15 text-rose-500 dark:text-rose-400 border-rose-500/25",
    };
  }
  if (diffDays === 0) {
    return {
      label: "今日截止",
      className: "bg-rose-500/15 text-rose-500 dark:text-rose-400 border-rose-500/25",
    };
  }
  if (diffDays <= 2) {
    return {
      label: `剩${diffDays}天`,
      className: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25",
    };
  }
  return {
    label: `剩${diffDays}天`,
    className: "bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300 border-transparent",
  };
}

export const TaskItemRow: React.FC<TaskItemRowProps> = ({
  task,
  viewCycle,
  subtasks = [],
  onToggleComplete,
  onCyclePriority,
  onTogglePromoteToday,
  onUpdateTitle,
  onDelete,
  onAddSubtask,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [subtaskText, setSubtaskText] = useState("");

  const isCompleted = task.is_completed === 1;
  const priorityMeta = PRIORITY_META[task.priority];
  const countdown = task.cycle_type === 2 && !isCompleted ? getCountdownBadge(task.due_date) : null;

  const totalSub = subtasks.length;
  const doneSub = subtasks.filter((s) => s.is_completed === 1).length;
  const progressPct = totalSub > 0 ? Math.round((doneSub / totalSub) * 100) : 0;

  const handleSaveEdit = () => {
    setEditing(false);
    if (draftTitle.trim() && draftTitle.trim() !== task.title) {
      onUpdateTitle(task.id, draftTitle);
    } else {
      setDraftTitle(task.title);
    }
  };

  const handleAddSubtaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskText.trim() || !onAddSubtask) return;
    onAddSubtask(task.id, subtaskText.trim());
    setSubtaskText("");
  };

  return (
    <div
      className={`group rounded-xl border transition-all ${
        isCompleted
          ? "border-transparent bg-slate-100/40 dark:bg-white/[0.02] opacity-60"
          : "border-slate-200/60 bg-white/60 hover:bg-white/90 dark:border-white/[0.06] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
      }`}
    >
      <div className="flex items-center gap-2 px-2.5 py-2">
        {/* 优先级圆点（点击循环切换四级优先级） */}
        <button
          type="button"
          onClick={() => onCyclePriority(task.id)}
          title={`${priorityMeta.label}（点击切换）`}
          className="relative flex h-4 w-3 shrink-0 items-center justify-center"
        >
          <span
            className={`h-2 w-2 rounded-full transition-transform group-hover:scale-125 ${priorityMeta.dotClass}`}
          />
        </button>

        {/* 完成复选框 */}
        <button
          type="button"
          onClick={() => onToggleComplete(task.id)}
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
            isCompleted
              ? "border-emerald-500 bg-emerald-500 text-white"
              : "border-slate-300 hover:border-sky-400 dark:border-slate-500 dark:hover:border-sky-400"
          }`}
          title={isCompleted ? "标为未完成" : "标为已完成"}
        >
          {isCompleted && <Check className="h-3 w-3 stroke-[3]" />}
        </button>

        {/* 标题区域（双击编辑；长期任务单击展开子步骤） */}
        <div
          className="min-w-0 flex-1"
          onClick={() => {
            if (viewCycle === 3 && !editing) {
              setExpanded((v) => !v);
            }
          }}
        >
          {editing ? (
            <input
              type="text"
              autoFocus
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={handleSaveEdit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveEdit();
                if (e.key === "Escape") {
                  setDraftTitle(task.title);
                  setEditing(false);
                }
              }}
              className="w-full rounded bg-white px-1 py-0.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:bg-slate-800 dark:text-slate-100"
            />
          ) : (
            <div className="flex items-center gap-1.5">
              <span
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setDraftTitle(task.title);
                  setEditing(true);
                }}
                className={`truncate text-xs leading-snug cursor-default ${
                  isCompleted
                    ? "line-through text-slate-400 dark:text-slate-500"
                    : "text-slate-800 dark:text-slate-100"
                }`}
                title={task.title}
              >
                {task.title}
              </span>

              {/* 在“当日”视图下，标注来自短期/长期的推入任务 */}
              {viewCycle === 1 && task.cycle_type !== 1 && (
                <span className="shrink-0 rounded bg-sky-500/15 px-1 py-0.2 text-[9px] font-medium text-sky-600 dark:text-sky-300">
                  {task.cycle_type === 2 ? "短期" : "长期"}
                </span>
              )}
            </div>
          )}
        </div>

        {/* 右侧状态胶囊与悬浮操作 */}
        <div className="flex shrink-0 items-center gap-1">
          {/* 短期倒计时胶囊 */}
          {countdown && (
            <span
              className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${countdown.className}`}
            >
              {countdown.label}
            </span>
          )}

          {/* 长期任务完成比与展开箭头 */}
          {viewCycle === 3 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center gap-0.5 rounded-md px-1 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10 tabular-nums"
              title="展开/收起子步骤"
            >
              <span>
                {doneSub}/{totalSub}
              </span>
              {expanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </button>
          )}

          {/* 短期任务：↑ 今日 推入按钮 */}
          {viewCycle === 2 && !isCompleted && (
            <button
              type="button"
              onClick={() => onTogglePromoteToday(task.id)}
              className={`flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition-all ${
                task.promoted_to_today === 1
                  ? "bg-sky-500/20 text-sky-600 dark:text-sky-300"
                  : "opacity-0 group-hover:opacity-100 bg-slate-200/80 text-slate-600 hover:bg-sky-500/20 hover:text-sky-600 dark:bg-white/10 dark:text-slate-300 dark:hover:text-sky-300"
              }`}
              title={task.promoted_to_today === 1 ? "已推入今日（点击移出）" : "推入今日同步执行"}
            >
              <ArrowUpToLine className="h-2.5 w-2.5" />
              <span>{task.promoted_to_today === 1 ? "今日" : "今日"}</span>
            </button>
          )}

          {/* 在当日视图下如果是推入任务，支持一键移出今日 */}
          {viewCycle === 1 && task.cycle_type !== 1 && (
            <button
              type="button"
              onClick={() => onTogglePromoteToday(task.id)}
              className="opacity-0 group-hover:opacity-100 rounded px-1 py-0.5 text-[10px] text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200 transition-opacity"
              title="从今日视图移出（保留原任务）"
            >
              移出
            </button>
          )}

          {/* 删除按钮 */}
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-slate-400 hover:text-rose-500 transition-opacity"
            title="删除任务"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 长期任务底部细进度条 */}
      {viewCycle === 3 && totalSub > 0 && (
        <div className="px-2.5 pb-1.5">
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* 长期任务手风琴子步骤列表 */}
      {viewCycle === 3 && expanded && (
        <div className="border-t border-slate-200/60 bg-slate-50/60 px-2.5 py-2 dark:border-white/[0.06] dark:bg-black/20 rounded-b-xl space-y-1">
          {subtasks.map((sub) => {
            const subDone = sub.is_completed === 1;
            const subPrio = PRIORITY_META[sub.priority];
            return (
              <div
                key={sub.id}
                className="group/sub flex items-center gap-1.5 rounded-lg px-1.5 py-1 hover:bg-white/70 dark:hover:bg-white/[0.06]"
              >
                <button
                  type="button"
                  onClick={() => onCyclePriority(sub.id)}
                  className="flex h-3.5 w-2.5 shrink-0 items-center justify-center"
                  title={`${subPrio.label}（点击切换）`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${subPrio.dotClass}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleComplete(sub.id)}
                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition-colors ${
                    subDone
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-slate-300 hover:border-sky-400 dark:border-slate-500"
                  }`}
                >
                  {subDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                </button>
                <span
                  className={`min-w-0 flex-1 truncate text-[11px] ${
                    subDone
                      ? "line-through text-slate-400 dark:text-slate-500"
                      : "text-slate-700 dark:text-slate-200"
                  }`}
                >
                  {sub.title}
                </span>

                {!subDone && (
                  <button
                    type="button"
                    onClick={() => onTogglePromoteToday(sub.id)}
                    className={`flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] transition-all ${
                      sub.promoted_to_today === 1
                        ? "bg-sky-500/20 text-sky-600 dark:text-sky-300"
                        : "opacity-0 group-hover/sub:opacity-100 bg-slate-200/80 text-slate-600 hover:text-sky-600 dark:bg-white/10 dark:text-slate-300"
                    }`}
                    title={sub.promoted_to_today === 1 ? "已推入今日" : "推入今日"}
                  >
                    <ArrowUpToLine className="h-2.5 w-2.5" />
                    <span>今日</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onDelete(sub.id)}
                  className="opacity-0 group-hover/sub:opacity-100 p-0.5 text-slate-400 hover:text-rose-500"
                  title="删除子步骤"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </div>
            );
          })}

          {onAddSubtask && (
            <form onSubmit={handleAddSubtaskSubmit} className="flex items-center gap-1 pt-1">
              <input
                type="text"
                value={subtaskText}
                onChange={(e) => setSubtaskText(e.target.value)}
                placeholder="添加子步骤..."
                className="w-full rounded-md border border-slate-200/80 bg-white/80 px-2 py-1 text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-sky-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
              />
              <button
                type="submit"
                disabled={!subtaskText.trim()}
                className="rounded-md bg-sky-500/90 p-1 text-white hover:bg-sky-400 disabled:opacity-40"
                title="添加"
              >
                <Plus className="h-3 w-3" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
