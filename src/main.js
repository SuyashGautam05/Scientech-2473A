const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let serialPort = null;
let logStream = null;
let logFilePath = null;
let isLogging = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    frame: false,
    backgroundColor: '#0a0e1a',
    icon: path.join(__dirname, 'assets', 'icon.png')
  });

  mainWindow.loadFile('src/index.html');
//   mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => {
    if (serialPort && serialPort.isOpen) {
      serialPort.close();
    }
    if (logStream) {
      logStream.end();
    }
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── Window Controls ──────────────────────────────────────────
ipcMain.on('window-minimize', () => mainWindow.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('window-close', () => mainWindow.close());

// ── List COM Ports ────────────────────────────────────────────
ipcMain.handle('list-ports', async () => {
  try {
    const { SerialPort } = require('serialport');
    const ports = await SerialPort.list();
    return ports.map(p => p.path);
  } catch (e) {
    return [];
  }
});

// ── Connect to COM Port ───────────────────────────────────────
ipcMain.handle('connect-port', async (event, portPath, baudRate) => {
  try {
    if (serialPort && serialPort.isOpen) {
      await new Promise((res, rej) => serialPort.close(err => err ? rej(err) : res()));
    }
    const { SerialPort } = require('serialport');
    const { ReadlineParser } = require('@serialport/parser-readline');

    serialPort = new SerialPort({ path: portPath, baudRate: parseInt(baudRate) });
    const parser = serialPort.pipe(new ReadlineParser({ delimiter: '\r\n' }));

    parser.on('data', (line) => {
      if (mainWindow) mainWindow.webContents.send('serial-data', line);
      if (isLogging && logStream) {
        logStream.write(`${new Date().toISOString()},${line}\n`);
      }
    });

    serialPort.on('error', (err) => {
      if (mainWindow) mainWindow.webContents.send('serial-error', err.message);
    });

    serialPort.on('close', () => {
      if (mainWindow) mainWindow.webContents.send('port-closed');
    });

    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ── Disconnect ────────────────────────────────────────────────
ipcMain.handle('disconnect-port', async () => {
  try {
    if (serialPort && serialPort.isOpen) {
      await new Promise((res, rej) => serialPort.close(err => err ? rej(err) : res()));
    }
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ── Send Command ──────────────────────────────────────────────
ipcMain.handle('send-command', async (event, cmd) => {
  try {
    if (!serialPort || !serialPort.isOpen) return { success: false, error: 'Not connected' };
    await new Promise((res, rej) => serialPort.write(cmd + '\n', err => err ? rej(err) : res()));
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ── Start Logging ─────────────────────────────────────────────
ipcMain.handle('start-logging', async () => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Log File',
      defaultPath: `scientech_log_${Date.now()}.csv`,
      filters: [{ name: 'CSV Files', extensions: ['csv'] }]
    });
    if (result.canceled) return { success: false };
    logFilePath = result.filePath;
    logStream = fs.createWriteStream(logFilePath, { flags: 'a' });
    logStream.write('Timestamp,Raw Data,Mode,Run,Pump,Solenoid,LevelV,AI1_V,AI2_V,AI3_V,AI4_V\n');
    isLogging = true;
    return { success: true, filePath: logFilePath };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

// ── Stop Logging ──────────────────────────────────────────────
ipcMain.handle('stop-logging', async () => {
  isLogging = false;
  if (logStream) {
    logStream.end();
    logStream = null;
  }
  return { success: true, filePath: logFilePath };
});

// ── Get Log Details ───────────────────────────────────────────
ipcMain.handle('get-log-path', () => logFilePath);