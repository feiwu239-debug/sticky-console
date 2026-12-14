const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, screen } = require("electron");
const path = require("path");

const FULL_WIDTH = 340;
const FULL_HEIGHT = 480;
const COLLAPSED_HEIGHT = 34;
const CAPSULE_WIDTH = 52;
const CAPSULE_HEIGHT = 148;
const EDGE_THRESHOLD = 14;

// 将所有用户数据保存在绿色版目录内
app.setPath("userData", path.join(__dirname, "profile-data"));

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;
let tray = null;
let isCapsule = false;
let isCollapsed = false;
let dockSide = "right";
let expandedBounds = { width: FULL_WIDTH, height: FULL_HEIGHT };
let preCapsuleBounds = null;
let suppressEdgeSnapUntil = 0;
let moveDebounceTimer = null;

function getWorkAreaForWindow(win) {
  const bounds = win.getBounds();
  const display = screen.getDisplayMatching(bounds);
  return display.workArea;
}

function snapToCapsule(side) {
  if (!mainWindow || mainWindow.isDestroyed() || isCapsule) return;
  const bounds = mainWindow.getBounds();
  const workArea = getWorkAreaForWindow(mainWindow);

  preCapsuleBounds = { ...bounds };
  if (!isCollapsed && bounds.height > 60) {
    expandedBounds.height = bounds.height;
    expandedBounds.width = bounds.width;
  }

  dockSide = side || (bounds.x + bounds.width / 2 < workArea.x + workArea.width / 2 ? "left" : "right");
  isCapsule = true;
  suppressEdgeSnapUntil = Date.now() + 500;

  const targetX =
    dockSide === "left" ? workArea.x : workArea.x + workArea.width - CAPSULE_WIDTH;
  const targetY = Math.max(
    workArea.y,
    Math.min(bounds.y, workArea.y + workArea.height - CAPSULE_HEIGHT)
  );

  mainWindow.setMinimumSize(CAPSULE_WIDTH, CAPSULE_HEIGHT);
  mainWindow.setSkipTaskbar(true);
  mainWindow.setBounds({
    x: targetX,
    y: targetY,
    width: CAPSULE_WIDTH,
    height: CAPSULE_HEIGHT,
  });
  mainWindow.webContents.send("sticky:capsule-changed", { capsuleMode: true, dockSide });
}

function restoreFromCapsule() {
  if (!mainWindow || mainWindow.isDestroyed() || !isCapsule) return;
  const workArea = getWorkAreaForWindow(mainWindow);
  const current = mainWindow.getBounds();

  const width = preCapsuleBounds?.width || FULL_WIDTH;
  const height = isCollapsed ? COLLAPSED_HEIGHT : preCapsuleBounds?.height || expandedBounds.height || FULL_HEIGHT;

  // 展开时稍微离开屏幕边缘，避免立刻再次触发贴边吸附
  const safeOffset = 18;
  let targetX =
    dockSide === "left"
      ? workArea.x + safeOffset
      : workArea.x + workArea.width - width - safeOffset;
  if (preCapsuleBounds) {
    if (dockSide === "left" && preCapsuleBounds.x > workArea.x + EDGE_THRESHOLD) {
      targetX = preCapsuleBounds.x;
    } else if (
      dockSide === "right" &&
      preCapsuleBounds.x + width < workArea.x + workArea.width - EDGE_THRESHOLD
    ) {
      targetX = preCapsuleBounds.x;
    }
  }

  const targetY = Math.max(
    workArea.y,
    Math.min(preCapsuleBounds?.y ?? current.y, workArea.y + workArea.height - height)
  );

  isCapsule = false;
  suppressEdgeSnapUntil = Date.now() + 700;

  mainWindow.setMinimumSize(280, isCollapsed ? COLLAPSED_HEIGHT : 320);
  mainWindow.setSkipTaskbar(false);
  mainWindow.setBounds({ x: targetX, y: targetY, width, height });
  mainWindow.webContents.send("sticky:capsule-changed", { capsuleMode: false, dockSide });
}

function checkEdgeDock() {
  if (!mainWindow || mainWindow.isDestroyed() || isCapsule) return;
  if (Date.now() < suppressEdgeSnapUntil) return;

  const bounds = mainWindow.getBounds();
  const workArea = getWorkAreaForWindow(mainWindow);

  if (bounds.x <= workArea.x + EDGE_THRESHOLD) {
    snapToCapsule("left");
  } else if (bounds.x + bounds.width >= workArea.x + workArea.width - EDGE_THRESHOLD) {
    snapToCapsule("right");
  }
}

function toggleWindowVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createWindow() {
  const primary = screen.getPrimaryDisplay().workArea;
  const startX = primary.x + primary.width - FULL_WIDTH - 24;
  const startY = primary.y + 80;

  mainWindow = new BrowserWindow({
    width: FULL_WIDTH,
    height: FULL_HEIGHT,
    minWidth: 280,
    minHeight: 320,
    x: startX,
    y: startY,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: true,
    minimizable: false,
    maximizable: false,
    skipTaskbar: false,
    icon: path.join(__dirname, "..", "src-tauri", "icons", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  // 拖动结束贴近屏幕边缘时，自动折叠成胶囊贴边
  mainWindow.on("moved", () => {
    checkEdgeDock();
  });

  mainWindow.on("move", () => {
    if (moveDebounceTimer) clearTimeout(moveDebounceTimer);
    moveDebounceTimer = setTimeout(() => {
      checkEdgeDock();
    }, 220);
  });
}

function createTray() {
  const iconPath = path.join(__dirname, "..", "src-tauri", "icons", "32x32.png");
  tray = new Tray(iconPath);
  tray.setToolTip("Sticky Console - 桌面便签控制台 (Alt+Space)");
  const menu = Menu.buildFromTemplate([
    { label: "显示 / 隐藏便签", click: () => toggleWindowVisibility() },
    { type: "separator" },
    { label: "退出程序", click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.on("click", () => toggleWindowVisibility());
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  globalShortcut.register("Alt+Space", toggleWindowVisibility);

  ipcMain.on("sticky:set-always-on-top", (_e, flag) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setAlwaysOnTop(Boolean(flag), "floating");
    }
  });

  ipcMain.on("sticky:set-collapsed", (_e, collapsed) => {
    if (!mainWindow || mainWindow.isDestroyed() || isCapsule) return;
    const bounds = mainWindow.getBounds();
    isCollapsed = Boolean(collapsed);
    suppressEdgeSnapUntil = Date.now() + 400;
    if (isCollapsed) {
      if (bounds.height > 60) {
        expandedBounds.height = bounds.height;
        expandedBounds.width = bounds.width;
      }
      mainWindow.setMinimumSize(280, COLLAPSED_HEIGHT);
      mainWindow.setBounds({
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: COLLAPSED_HEIGHT,
      });
    } else {
      const targetH = expandedBounds.height || FULL_HEIGHT;
      mainWindow.setMinimumSize(280, 320);
      mainWindow.setBounds({
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: targetH,
      });
    }
  });

  ipcMain.on("sticky:enter-capsule", (_e, side) => {
    snapToCapsule(side);
  });

  ipcMain.on("sticky:exit-capsule", () => {
    restoreFromCapsule();
  });

  ipcMain.on("sticky:hide", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.hide();
    }
  });

  ipcMain.on("sticky:close", () => {
    app.quit();
  });
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});
