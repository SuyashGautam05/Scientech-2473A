const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Window controls
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close:    () => ipcRenderer.send('window-close'),

  // Serial port
  listPorts:      ()           => ipcRenderer.invoke('list-ports'),
  connectPort:    (port, baud) => ipcRenderer.invoke('connect-port', port, baud),
  disconnectPort: ()           => ipcRenderer.invoke('disconnect-port'),
  sendCommand:    (cmd)        => ipcRenderer.invoke('send-command', cmd),

  // Logging
  startLogging: () => ipcRenderer.invoke('start-logging'),
  stopLogging:  () => ipcRenderer.invoke('stop-logging'),
  getLogPath:   () => ipcRenderer.invoke('get-log-path'),

  // Events
  onSerialData:  (cb) => ipcRenderer.on('serial-data',  (_e, d) => cb(d)),
  onSerialError: (cb) => ipcRenderer.on('serial-error', (_e, d) => cb(d)),
  onPortClosed:  (cb) => ipcRenderer.on('port-closed',  () => cb()),
  removeAllListeners: (ch) => ipcRenderer.removeAllListeners(ch)
});