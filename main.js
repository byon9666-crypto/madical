const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('./database/database');

// Keep a global reference of the window object
let mainWindow;
let database;

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1000,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    icon: path.join(__dirname, 'assets/icons/icon.png'),
    show: false
  });

  // Load the index.html of the app
  mainWindow.loadFile(path.join(__dirname, 'renderer/index.html'));

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open DevTools in development
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }

  // Emitted when the window is closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Initialize database
  database = new Database();
  database.init();

  // Set up menu
  createMenu();
}

function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Backup Database',
          click: () => {
            mainWindow.webContents.send('menu-backup-database');
          }
        },
        {
          label: 'Restore Database',
          click: () => {
            mainWindow.webContents.send('menu-restore-database');
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'User Dashboard',
          click: () => {
            mainWindow.webContents.send('navigate-to', 'user');
          }
        },
        {
          label: 'Developer Panel',
          click: () => {
            mainWindow.webContents.send('navigate-to', 'developer');
          }
        }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About',
              message: 'Pharmacy Management System',
              detail: 'Version 1.0.0\nDesktop application for pharmacy management'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// App event listeners
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers for database operations
ipcMain.handle('db-query', async (event, query, params = []) => {
  try {
    return await database.query(query, params);
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
});

ipcMain.handle('db-run', async (event, query, params = []) => {
  try {
    return await database.run(query, params);
  } catch (error) {
    console.error('Database run error:', error);
    throw error;
  }
});

ipcMain.handle('backup-database', async () => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Backup Database',
      defaultPath: `pharmacy-backup-${new Date().toISOString().split('T')[0]}.db`,
      filters: [
        { name: 'Database Files', extensions: ['db'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (!result.canceled) {
      await database.backup(result.filePath);
      return { success: true, path: result.filePath };
    }
    return { success: false, message: 'Backup cancelled' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});

ipcMain.handle('restore-database', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Restore Database',
      filters: [
        { name: 'Database Files', extensions: ['db'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (!result.canceled && result.filePaths.length > 0) {
      await database.restore(result.filePaths[0]);
      return { success: true, path: result.filePaths[0] };
    }
    return { success: false, message: 'Restore cancelled' };
  } catch (error) {
    return { success: false, message: error.message };
  }
});
