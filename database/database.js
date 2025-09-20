const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

class Database {
  constructor() {
    // Create database directory in user data folder
    const userDataPath = app.getPath('userData');
    const dbDir = path.join(userDataPath, 'database');
    
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    
    this.dbPath = path.join(dbDir, 'pharmacy.db');
    this.db = null;
  }

  init() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          console.error('Error opening database:', err);
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  createTables() {
    return new Promise((resolve, reject) => {
      const tables = [
        // Medicines table
        `CREATE TABLE IF NOT EXISTS medicines (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          batch_number TEXT NOT NULL,
          expiry_date DATE NOT NULL,
          stock_quantity INTEGER NOT NULL DEFAULT 0,
          purchase_price REAL NOT NULL,
          sale_price REAL NOT NULL,
          manufacturer TEXT,
          category TEXT,
          description TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        // Sales table
        `CREATE TABLE IF NOT EXISTS sales (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          invoice_number TEXT UNIQUE NOT NULL,
          customer_name TEXT,
          customer_phone TEXT,
          total_amount REAL NOT NULL,
          discount REAL DEFAULT 0,
          final_amount REAL NOT NULL,
          payment_method TEXT DEFAULT 'Cash',
          sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        // Sale items table
        `CREATE TABLE IF NOT EXISTS sale_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sale_id INTEGER NOT NULL,
          medicine_id INTEGER NOT NULL,
          quantity INTEGER NOT NULL,
          unit_price REAL NOT NULL,
          total_price REAL NOT NULL,
          FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
          FOREIGN KEY (medicine_id) REFERENCES medicines (id)
        )`,
        
        // Activity logs table
        `CREATE TABLE IF NOT EXISTS activity_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          action TEXT NOT NULL,
          details TEXT,
          user_type TEXT DEFAULT 'user',
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        // Settings table
        `CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`
      ];

      let completed = 0;
      const total = tables.length;

      tables.forEach((sql) => {
        this.db.run(sql, (err) => {
          if (err) {
            console.error('Error creating table:', err);
            reject(err);
          } else {
            completed++;
            if (completed === total) {
              this.insertDefaultSettings().then(resolve).catch(reject);
            }
          }
        });
      });
    });
  }

  insertDefaultSettings() {
    return new Promise((resolve, reject) => {
      const defaultSettings = [
        ['pharmacy_name', 'My Pharmacy'],
        ['pharmacy_address', '123 Main Street'],
        ['pharmacy_phone', '+1234567890'],
        ['low_stock_threshold', '10'],
        ['expiry_alert_days', '30']
      ];

      let completed = 0;
      const total = defaultSettings.length;

      defaultSettings.forEach(([key, value]) => {
        this.db.run(
          'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
          [key, value],
          (err) => {
            if (err) {
              console.error('Error inserting default setting:', err);
            }
            completed++;
            if (completed === total) {
              resolve();
            }
          }
        );
      });
    });
  }

  query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  backup(backupPath) {
    return new Promise((resolve, reject) => {
      const readStream = fs.createReadStream(this.dbPath);
      const writeStream = fs.createWriteStream(backupPath);
      
      readStream.pipe(writeStream);
      
      writeStream.on('finish', () => {
        this.logActivity('Database backup created', `Backup saved to: ${backupPath}`, 'developer');
        resolve();
      });
      
      writeStream.on('error', (err) => {
        reject(err);
      });
    });
  }

  restore(restorePath) {
    return new Promise((resolve, reject) => {
      // Close current database connection
      this.db.close((err) => {
        if (err) {
          reject(err);
          return;
        }

        // Copy backup file to current database location
        const readStream = fs.createReadStream(restorePath);
        const writeStream = fs.createWriteStream(this.dbPath);
        
        readStream.pipe(writeStream);
        
        writeStream.on('finish', () => {
          // Reconnect to database
          this.init().then(() => {
            this.logActivity('Database restored', `Restored from: ${restorePath}`, 'developer');
            resolve();
          }).catch(reject);
        });
        
        writeStream.on('error', (err) => {
          reject(err);
        });
      });
    });
  }

  logActivity(action, details = '', userType = 'user') {
    return this.run(
      'INSERT INTO activity_logs (action, details, user_type) VALUES (?, ?, ?)',
      [action, details, userType]
    );
  }

  close() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          } else {
            console.log('Database connection closed');
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

module.exports = Database;
