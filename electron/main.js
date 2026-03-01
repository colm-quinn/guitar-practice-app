const { app, BrowserWindow, shell } = require("electron");
const path = require("path");

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 780,
    minWidth: 640,
    minHeight: 600,
    title: "Guitar Practice",
    backgroundColor: "#111827",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      // Allow Web Audio API (needed for metronome/drum sounds)
      webSecurity: true,
    },
    // Frameless title bar on macOS for a cleaner look
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    show: false, // show once ready to avoid white flash
  });

  // Open external links (JustinGuitar etc) in the system browser, not Electron
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    // If navigating away from the app, open in system browser
    const appUrl = isDev ? "http://localhost:5173" : `file://${path.join(__dirname, "../dist/index.html")}`;
    if (!url.startsWith(appUrl.replace("index.html", ""))) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  if (isDev) {
    // Development: load from Vite dev server
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    // Production: load built files
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.once("ready-to-show", () => {
    win.show();
    win.focus();
  });
}

app.whenReady().then(() => {
  createWindow();

  // macOS: re-create window when dock icon is clicked and no windows open
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quit when all windows are closed (except macOS)
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
