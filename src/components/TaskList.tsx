import React, { useState } from "react";
import { CalendarClock, ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import type { CycleType, Priority, TaskItem } from "../types/task";
import { TaskItemRow } from "./TaskItemRow";

interface TaskListProps {
  activeCycle: CycleType;
  tasks: TaskItem[];
  subtasksMap: Map<number, TaskItem[]>;
  yesterdayPendingCount: number;
  onRolloverYesterday: () => void;
  onToggleComplete: (id: number) => void;
  onCyclePriority: (id: number, explicit?: Priority) => void;
  onTogglePromoteToday: (id: number) => void;
  onUpdateTitle: (id: number, title: string) => void;
  onDelete: (id: number) => void;
  onAddSubtask: (parentId: number, title: string) => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  activeCycle,
  tasks,
  subtasksMap,
  yesterdayPendingCount,
  onRolloverYesterday,
  onToggleComplete,
  onCyclePriority,
  onTogglePromoteToday,
  onUpdateTitle,
  onDelete,
  onAddSubtask,
}) => {
  const [completedOpen, setCompletedOpen] = useState(false);

  const pendingTasks = tasks.filter((t) => t.is_completed === 0);
  const completedTasks = tasks.filter((t) => t.is_completed === 1);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar px-2.5 pb-2.5 space-y-1.5">
      {/* 隔日未完成顺延横幅（仅当日 Tab 显示） */}
      {activeCycle === 1 && yesterdayPendingCount > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>昨日有 {yesterdayPendingCount} 项未完成</span>
          </div>
          <button
            type="button"
            onClick={onRolloverYesterday}
            className="rounded-md bg-amber-500/20 px-2 py-0.5 font-medium text-amber-700 hover:bg-amber-500/30 dark:text-amber-200 transition-colors"
          >
            一键顺延至今日
          </button>
        </div>
      )}

      {/* 未完成列表 */}
      {pendingTasks.length > 0 ? (
        <div className="space-y-1.5">
          {pendingTasks.map((task) => (
            <TaskItemRow
              key={task.id}
              task={task}
              viewCycle={activeCycle}
              subtasks={subtasksMap.get(task.id)}
              onToggleComplete={onToggleComplete}
              onCyclePriority={onCyclePriority}
              onTogglePromoteToday={onTogglePromoteToday}
              onUpdateTitle={onUpdateTitle}
              onDelete={onDelete}
              onAddSubtask={activeCycle === 3 ? onAddSubtask : undefined}
            />
          ))}
        </div>
      ) : (
        completedTasks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 dark:text-slate-500">
            <Sparkles className="h-6 w-6 mb-2 opacity-50" />
            <p className="text-xs">暂无任务，在上方输入一条开始吧</p>
          </div>
        )
      )}

      {/* 已完成折叠区 */}
      {completedTasks.length > 0 && (
        <div className="pt-1.5">
          <button
            type="button"
            onClick={() => setCompletedOpen((v) => !v)}
            className="flex w-full items-center gap-1 px-1 py-1 text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300 transition-colors"
          >
            {completedOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <span>已完成 ({completedTasks.length})</span>
          </button>

          {completedOpen && (
            <div className="mt-1 space-y-1">
              {completedTasks.map((task) => (
                <TaskItemRow
                  key={task.id}
                  task={task}
                  viewCycle={activeCycle}
                  subtasks={subtasksMap.get(task.id)}
                  onToggleComplete={onToggleComplete}
                  onCyclePriority={onCyclePriority}
                  onTogglePromoteToday={onTogglePromoteToday}
                  onUpdateTitle={onUpdateTitle}
                  onDelete={onDelete}
                  onAddSubtask={activeCycle === 3 ? onAddSubtask : undefined}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
