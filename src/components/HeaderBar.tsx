import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Minus,
  Moon,
  Palette,
  Pin,
  Plus,
  SlidersHorizontal,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { AppSettings, Board } from "../types/task";

interface HeaderBarProps {
  boards: Board[];
  activeBoardId: number;
  settings: AppSettings;
  onSwitchBoard: (id: number) => void;
  onAddBoard: (name: string) => void;
  onDeleteBoard: (id: number) => void;
  onUpdateBoardColor: (id: number, color: string, isLight: boolean) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleAutostart: (enabled: boolean) => void;
  onEnterCapsule: () => void;
  onCloseWindow: () => void;
}

const PRESET_COLORS: { name: string; hex: string; isLight: boolean }[] = [
  { name: "深空蓝", hex: "#0F172A", isLight: false },
  { name: "曜石黑", hex: "#18181B", isLight: false },
  { name: "午夜紫", hex: "#1E1B4B", isLight: false },
  { name: "森林绿", hex: "#064E3B", isLight: false },
  { name: "暗酒红", hex: "#4C0519", isLight: false },
  { name: "云朵白", hex: "#F8FAFC", isLight: true },
  { name: "便签黄", hex: "#FEF3C7", isLight: true },
  { name: "天青蓝", hex: "#E0F2FE", isLight: true },
  { name: "薄荷绿", hex: "#DCFCE7", isLight: true },
  { name: "樱花粉", hex: "#FCE7F3", isLight: true },
];

function isHexLight(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  boards,
  activeBoardId,
  settings,
  onSwitchBoard,
  onAddBoard,
  onDeleteBoard,
  onUpdateBoardColor,
  onUpdateSettings,
  onToggleAutostart,
  onEnterCapsule,
  onCloseWindow,
}) => {
  const [boardMenuOpen, setBoardMenuOpen] = useState(false);
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");

  const boardMenuRef = useRef<HTMLDivElement>(null);
  const colorMenuRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);

  const activeBoard = boards.find((b) => b.id === activeBoardId) ?? boards[0];
  const currentColor = activeBoard?.theme_color ?? "#0F172A";

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (boardMenuRef.current && !boardMenuRef.current.contains(e.target as Node)) {
        setBoardMenuOpen(false);
      }
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target as Node)) {
        setColorMenuOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    onAddBoard(newBoardName);
    setNewBoardName("");
    setBoardMenuOpen(false);
  };

  return (
    <header
      data-tauri-drag-region
      className="app-drag-region relative z-30 flex h-8 shrink-0 items-center justify-between px-2.5 border-b border-slate-200/70 dark:border-white/10 cursor-grab active:cursor-grabbing"
    >
      {/* 左侧：分组切换 */}
      <div
        ref={boardMenuRef}
        className="app-no-drag relative flex items-center"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => {
            setBoardMenuOpen((v) => !v);
            setColorMenuOpen(false);
            setSettingsOpen(false);
          }}
          className="flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-200/70 dark:text-slate-200 dark:hover:bg-white/10 transition-colors"
          title="切换便签分组"
        >
          <Layers className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
          <span className="max-w-[96px] truncate">{activeBoard?.name ?? "默认工作台"}</span>
          <ChevronDown className="h-3 w-3 opacity-60" />
        </button>

        {boardMenuOpen && (
          <div className="app-no-drag absolute left-0 top-7 w-48 rounded-xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/95">
            <div className="max-h-40 overflow-y-auto custom-scrollbar space-y-0.5">
              {boards.map((b) => (
                <div
                  key={b.id}
                  className={`group flex items-center justify-between rounded-lg px-2 py-1 text-xs cursor-pointer transition-colors ${
                    b.id === activeBoardId
                      ? "bg-sky-500/15 text-sky-600 dark:text-sky-300 font-medium"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                  onClick={() => {
                    onSwitchBoard(b.id);
                    setBoardMenuOpen(false);
                  }}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15 dark:border-white/20"
                      style={{ backgroundColor: b.theme_color }}
                    />
                    <span className="truncate">{b.name}</span>
                  </div>
                  {boards.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBoard(b.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 p-0.5"
                      title="删除分组"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateBoard}
              className="mt-1.5 flex items-center gap-1 border-t border-slate-200/80 pt-1.5 dark:border-white/10"
            >
              <input
                type="text"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder="新建分组..."
                className="w-full rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:bg-white/10 dark:text-slate-100"
              />
              <button
                type="submit"
                className="rounded-md bg-sky-500 p-1 text-white hover:bg-sky-400 transition-colors"
                title="添加分组"
              >
                <Plus className="h-3 w-3" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 中间留白用于窗口拖拽 */}
      <div data-tauri-drag-region className="flex-1 h-full" />

      {/* 右侧：置顶、颜色选择、设置、向上折叠、最小化(贴边胶囊)、关闭 */}
      <div
        className="app-no-drag flex items-center gap-0.5"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* 置顶图钉 */}
        <button
          type="button"
          onClick={() => onUpdateSettings({ alwaysOnTop: !settings.alwaysOnTop })}
          className={`rounded-md p-1 transition-colors ${
            settings.alwaysOnTop
              ? "bg-sky-500/20 text-sky-500 dark:text-sky-400"
              : "text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
          }`}
          title={settings.alwaysOnTop ? "取消置顶" : "窗口置顶"}
        >
          <Pin className={`h-3.5 w-3.5 ${settings.alwaysOnTop ? "rotate-45" : ""} transition-transform`} />
        </button>

        {/* 背景颜色选择 */}
        <div ref={colorMenuRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setColorMenuOpen((v) => !v);
              setBoardMenuOpen(false);
              setSettingsOpen(false);
            }}
            className={`rounded-md p-1 transition-colors ${
              colorMenuOpen
                ? "bg-slate-200/80 text-slate-900 dark:bg-white/15 dark:text-white"
                : "text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
            }`}
            title="切换便签背景色"
          >
            <Palette className="h-3.5 w-3.5" />
          </button>

          {colorMenuOpen && (
            <div className="app-no-drag absolute right-0 top-7 w-48 rounded-xl border border-slate-200 bg-white/95 p-2.5 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/95 space-y-2.5">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                选择便签背景色
              </div>
              <div className="grid grid-cols-5 gap-2">
                {PRESET_COLORS.map((c) => {
                  const selected = currentColor.toUpperCase() === c.hex.toUpperCase();
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      onClick={() => {
                        onUpdateBoardColor(activeBoardId, c.hex, c.isLight);
                        setColorMenuOpen(false);
                      }}
                      className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 ${
                        selected
                          ? "ring-2 ring-sky-500 ring-offset-1 dark:ring-offset-slate-900 border-white"
                          : "border-slate-300/80 dark:border-white/20"
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>

              <label className="flex items-center justify-between border-t border-slate-200/70 pt-2 text-[11px] text-slate-600 dark:border-white/10 dark:text-slate-300 cursor-pointer">
                <span>自定义颜色</span>
                <input
                  type="color"
                  value={currentColor}
                  onChange={(e) => {
                    const hex = e.target.value;
                    onUpdateBoardColor(activeBoardId, hex, isHexLight(hex));
                  }}
                  className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>
          )}
        </div>

        {/* 透明度与偏好设置 */}
        <div ref={settingsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setSettingsOpen((v) => !v);
              setBoardMenuOpen(false);
              setColorMenuOpen(false);
            }}
            className={`rounded-md p-1 transition-colors ${
              settingsOpen
                ? "bg-slate-200/80 text-slate-900 dark:bg-white/15 dark:text-white"
                : "text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10"
            }`}
            title="外观与控制台设置"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>

          {settingsOpen && (
            <div className="app-no-drag absolute right-0 top-7 w-56 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-slate-900/95 space-y-3">
              {/* 透明度滑块 */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 mb-1.5">
                  <span>窗口透明度</span>
                  <span className="font-mono text-sky-500">{Math.round(settings.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={100}
                  value={Math.round(settings.opacity * 100)}
                  onChange={(e) => onUpdateSettings({ opacity: Number(e.target.value) / 100 })}
                  className="compact-slider w-full bg-slate-200 dark:bg-slate-700"
                />
              </div>

              {/* 浅色/深色模式 */}
              <div className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300">
                <span>文字对比模式</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ theme: settings.theme === "dark" ? "light" : "dark" })
                  }
                  className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15"
                >
                  {settings.theme === "dark" ? (
                    <>
                      <Moon className="h-3 w-3 text-sky-400" />
                      <span>深色模式</span>
                    </>
                  ) : (
                    <>
                      <Sun className="h-3 w-3 text-amber-500" />
                      <span>浅色模式</span>
                    </>
                  )}
                </button>
              </div>

              {/* 到期自动入今日 */}
              <label className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>短期到期自动入今日</span>
                <input
                  type="checkbox"
                  checked={settings.autoPromoteDue}
                  onChange={(e) => onUpdateSettings({ autoPromoteDue: e.target.checked })}
                  className="h-3.5 w-3.5 rounded accent-sky-500"
                />
              </label>

              {/* 开机自启动 */}
              <label className="flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Windows 开机自启</span>
                <input
                  type="checkbox"
                  checked={settings.autostart}
                  onChange={(e) => onToggleAutostart(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-sky-500"
                />
              </label>

              <div className="border-t border-slate-200/70 pt-2 text-[10px] text-slate-400 dark:border-white/10 flex justify-between">
                <span>拖动贴边自动变胶囊</span>
                <span>Alt+Space 显隐</span>
              </div>
            </div>
          )}
        </div>

        {/* 向上折叠按钮 */}
        <button
          type="button"
          onClick={() => onUpdateSettings({ collapsed: !settings.collapsed })}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10 transition-colors"
          title={settings.collapsed ? "向下展开便签" : "向上折叠便签"}
        >
          {settings.collapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>

        {/* 最小化（贴边隐藏成胶囊） */}
        <button
          type="button"
          onClick={onEnterCapsule}
          className="rounded-md p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-white/10 transition-colors"
          title="最小化（贴边隐藏成胶囊）"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        {/* 关闭按钮 */}
        <button
          type="button"
          onClick={onCloseWindow}
          className="rounded-md p-1 text-slate-500 hover:bg-rose-500/20 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
          title="关闭便签"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};
