# Windows 10 桌面便签控制台（单卡多 Tab）开发方案

> **技术栈：** Tauri v2 + React + TypeScript + Tailwind CSS + Lucide Icons + SQLite (`tauri-plugin-sql`)  
> **核心定位：** 面向 Windows 10 的紧凑型桌面随手记与任务控制台，具备**体积小、UI 现代、低资源占用、单卡多 Tab（当日 / 短期 / 长期）、单条四级优先级、跨周期联动**特性。

---

## 一、 技术架构与目录规范

采用前后端职责严格分离的设计：前端负责所有交互状态、视觉渲染与快捷键捕获；Rust 后端仅负责窗口管理、系统托盘与本地 SQLite 读写。

```text
sticky-console/
├── src/                        # 前端代码 (React + TypeScript + Tailwind)
│   ├── components/
│   │   ├── HeaderBar.tsx       # 顶部控制栏 (分组切换、透明度、置顶、折叠、隐藏)
│   │   ├── CycleTabs.tsx       # 三周期切换栏 [当日 / 短期 / 长期] + 角标计数
│   │   ├── QuickInput.tsx      # 快捷录入框 (支持 ! / !! / !!! 优先级解析)
│   │   ├── TaskList.tsx        # 任务列表容器 (自动排序、已完成折叠)
│   │   └── TaskItemRow.tsx     # 单条任务行 (渲染当日/短期倒计时/长期子任务进度)
│   ├── store/
│   │   └── useTaskStore.ts     # 状态管理与后端 IPC 调用封装
│   ├── types/
│   │   └── task.ts             # 核心数据结构定义
│   └── App.tsx                 # 主窗口入口与全局快捷键监听
├── src-tauri/                  # Rust 后端代码 (Tauri v2)
│   ├── src/
│   │   ├── main.rs             # 程序入口
│   │   ├── lib.rs              # 插件注册 (sql, global-shortcut, autostart, window-state)
│   │   ├── db.rs               # SQLite 初始化与建表迁移
│   │   └── tray.rs             # 系统托盘菜单与左键显隐控制
│   └── tauri.conf.json         # 无边框窗口、透明背景、打包体积优化配置
└── package.json
```

---

## 二、 SQLite 数据库设计

使用 `tauri-plugin-sql` 连接本地 `tasks.db`，只需两张核心表即可支撑所有业务逻辑（包括跨 Tab 联动与长期子任务进度）。

```sql
-- 1. 便签分组/主题表 (支持用户建立“工作台”、“个人”等不同便签卡，默认 1 条)
CREATE TABLE IF NOT EXISTS boards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL DEFAULT '默认工作台',
    theme_color TEXT NOT NULL DEFAULT '#1E293B', -- 卡片底色
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);

-- 2. 任务条目核心表
CREATE TABLE IF NOT EXISTS task_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    board_id INTEGER NOT NULL DEFAULT 1,
    parent_id INTEGER DEFAULT NULL,              -- 为 NULL 表示主任务；有值表示长期任务下的子步骤
    title TEXT NOT NULL,
    
    -- 周期维度: 1=当日(Today), 2=短期(Short-term), 3=长期(Long-term)
    cycle_type INTEGER NOT NULL DEFAULT 1,
    
    -- 优先级维度: 0=无, 1=低(蓝), 2=中(黄), 3=高(红)
    priority INTEGER NOT NULL DEFAULT 0,
    
    -- 状态与流转
    is_completed INTEGER NOT NULL DEFAULT 0,     -- 0=未完成, 1=已完成
    promoted_to_today INTEGER NOT NULL DEFAULT 0,-- 短期/长期任务是否已“推入今日”同步执行 (0/1)
    
    -- 时间与排序
    due_date INTEGER DEFAULT NULL,               -- 短期任务截止时间戳 (毫秒)
    target_date TEXT DEFAULT NULL,               -- 所属当日日期 'YYYY-MM-DD'，用于隔日顺延检测
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    completed_at INTEGER DEFAULT NULL,
    
    FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES task_items(id) ON DELETE CASCADE
);

-- 索引优化查询速度
CREATE INDEX IF NOT EXISTS idx_task_cycle ON task_items(board_id, cycle_type, is_completed);
CREATE INDEX IF NOT EXISTS idx_task_parent ON task_items(parent_id);
```

---

## 三、 核心业务流转逻辑设计

### 1. 列表查询与展示规则
* **`[当日]` Tab 查询条件：**
  `(cycle_type = 1) OR (promoted_to_today = 1 AND is_completed = 0)`
  *设计亮点：* 短期或长期子任务点击 `↑ 今日` 后，只需将 `promoted_to_today` 设为 `1`，无需复制冗余数据。在“当日”勾选完成时，直接更新该条记录的 `is_completed = 1`，两边视图实时同步完成状态。
* **`[短期]` Tab 查询条件：**
  `cycle_type = 2 AND parent_id IS NULL`
  *倒计时计算：* 前端根据 `due_date - Date.now()` 动态渲染胶囊标签（`剩 X 天` / `今日截止` / `逾期 X 天`）。若用户开启“到期自动入今日”，每日初始化时将 `due_date <= 今日23:59` 的未完成短期任务自动标记 `promoted_to_today = 1`。
* **`[长期]` Tab 查询条件：**
  `cycle_type = 3 AND parent_id IS NULL`（同时关联查询 `parent_id = 该任务ID` 的子任务）。
  *进度计算：* `已完成子任务数 / 总子任务数 * 100%`，动态驱动卡片底部进度条。

### 2. 自动排序算法（前端内存计算）
每次渲染列表时，按以下权重稳定排序：
1. **完成状态：** `is_completed = 0` 在前，`is_completed = 1` 沉底。
2. **优先级降序：** `priority` 从 `3 (P0红) -> 2 (P1黄) -> 1 (P2蓝) -> 0 (无)`。
3. **时间/手动权重：** 短期任务优先按 `due_date` 升序（越快到期越靠前），其余按 `sort_order` 升序。

### 3. 隔日未完成顺延机制
* 每次启动或系统跨过零点时，查询 `cycle_type = 1 AND is_completed = 0 AND target_date < 今日日期` 的记录。
* 若数量大于 0，在 `[当日]` 列表顶部展示一条轻量提示横幅：`昨日有 N 项未完成 [一键顺延至今日]`，点击后批量将 `target_date` 更新为今日日期。

---

## 四、 窗口与 Windows 10 体验配置 (`tauri.conf.json`)

为实现现代无边框、半透明、记忆位置与防误关，核心窗口配置如下：

* **无边框与透明：** 设置 `"decorations": false`, `"transparent": true`，由前端 CSS 绘制圆角、微阴影与半透明毛玻璃背景，彻底摆脱 Windows 原生厚重标题栏。
* **尺寸锁定：** 默认宽度 `340px`，高度 `480px`，最小宽高 `280px × 320px`，完美贴合屏幕左右边缘。
* **必备官方插件（Tauri v2）：**
  * `tauri-plugin-sql`：本地 SQLite 持久化。
  * `tauri-plugin-window-state`：自动记忆窗口上次关闭时的 `(x, y)` 坐标、宽高与多显示器位置。
  * `tauri-plugin-global-shortcut`：注册全局呼出快捷键（如 `Alt + Space`），一键显示/隐藏便签。
  * `tauri-plugin-autostart`：提供“开机自启动”开关。

---

## 五、 分阶段开发路线图

| 阶段 | 开发目标 | 交付物与验收标准 |
| :--- | :--- | :--- |
| **Phase 1** | **初始化与窗口壳子** | 搭建 Tauri v2 + React + Tailwind 脚手架；实现无边框圆角窗口、顶部拖拽区、置顶切换按钮、透明度调节滑块、托盘图标左键显隐。 |
| **Phase 2** | **高颜值 UI 与纯前端交互** | 完成 `[当日 / 短期 / 长期]` 三 Tab 切换、快捷输入框（识别 `!` 设优先级）、单条四级优先级颜色切换、长期任务子步骤展开与进度条（先用 Mock 数据跑通全部交互手感）。 |
| **Phase 3** | **接入 SQLite 与核心流转** | 接入 `tauri-plugin-sql` 执行建表；替换 Mock 数据为真实持久化；实现“短期/子任务一键推入今日”双向状态联动，以及昨日未完成顺延横幅。 |
| **Phase 4** | **Windows 10 细节打磨与打包** | 接入全局热键唤出、开机自启、窗口状态记忆；开启 Rust Release 编译体积优化（LTO + Strip），输出几 MB 级别的 `.msi` / `.exe` 安装包。 |

---

## 六、 Phase 1 & 2 AI 启动 Prompt

在 AI 编程工具中新建项目后，可将以下 Prompt 发给 AI 生成前端原型：

> 请帮我开发一款面向 Windows 10 的紧凑型桌面便签控制台前端界面（使用 React + TypeScript + Tailwind CSS + Lucide Icons）。
>
> **界面与交互要求：**
> 1. **整体容器：** 宽度自适应（默认约 340px），深色磨砂质感卡片（支持切换浅色模式），顶部 32px 区域带有 `data-tauri-drag-region` 属性以便拖动窗口，包含置顶图钉按钮、透明度调节按钮（60%~100%）、折叠按钮。
> 2. **三周期 Tab 栏：** 顶部核心导航为 `[当日 (计数)]`、`[短期 (计数)]`、`[长期 (计数)]`，支持快捷键 `Alt+1/2/3` 切换。
> 3. **快捷录入框：** 输入任务后回车添加；若文本开头包含 `!!!`、`!!`、`!` 自动解析为高(红)、中(黄)、低(蓝)优先级并剥离感叹号；在“短期”Tab 下额外显示日期选择器。
> 4. **差异化列表渲染：**
>    - 所有未完成任务按 `高 -> 中 -> 低 -> 无` 自动排序，已完成任务自动沉底灰显划除。
>    - 鼠标悬停条目左侧圆点可切换四级优先级。
>    - **短期任务**右侧显示截止倒计时胶囊（如 `剩2天` 橙色、`今日截止` 红色），悬停显示 `↑ 今日` 按钮，点击后同步映射至“当日”Tab。
>    - **长期任务**底部带细进度条与完成比（如 `2/4`），点击可手风琴展开子任务列表，子任务也支持勾选和 `↑ 今日`。
>
> 请先使用完整的 React State 模拟数据实现以上全部 UI 和交互逻辑，确保视觉精致、动画流畅。
