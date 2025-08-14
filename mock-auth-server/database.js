const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

class Database {
  constructor() {
    this.db = new sqlite3.Database(path.join(__dirname, 'auth.db'));
    this.init();
  }

  init() {
    // Create users table matching Django user structure
    this.db.serialize(() => {
      this.db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          first_name TEXT,
          last_name TEXT,
          is_active BOOLEAN DEFAULT 1,
          date_joined DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_login DATETIME,
          subscription_tier TEXT DEFAULT 'free',
          subscription_status TEXT DEFAULT 'active',
          current_cycle_credits_available INTEGER DEFAULT 1000,
          current_cycle_credits_consumed INTEGER DEFAULT 0,
          lifetime_credits_used INTEGER DEFAULT 0
        )
      `);

      // Create some default test users
      // Commented out to start with empty database
      // this.createDefaultUsers();
    });
  }

  async createDefaultUsers() {
    const defaultUsers = [
      {
        email: 'test@example.com',
        password: 'password123',
        first_name: 'Test',
        last_name: 'User',
        subscription_tier: 'free'
      },
      {
        email: 'pro@example.com', 
        password: 'password123',
        first_name: 'Pro',
        last_name: 'User',
        subscription_tier: 'pro',
        current_cycle_credits_available: 10000
      },
      {
        email: 'enterprise@example.com',
        password: 'password123', 
        first_name: 'Enterprise',
        last_name: 'User',
        subscription_tier: 'enterprise',
        current_cycle_credits_available: 100000
      }
    ];

    for (const user of defaultUsers) {
      try {
        await this.createUser(user);
      } catch (error) {
        // User might already exist, ignore
      }
    }
  }

  createUser(userData) {
    return new Promise((resolve, reject) => {
      const hashedPassword = bcrypt.hashSync(userData.password, 10);
      
      this.db.run(
        `INSERT INTO users (email, password_hash, first_name, last_name, subscription_tier, current_cycle_credits_available) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userData.email,
          hashedPassword,
          userData.first_name,
          userData.last_name,
          userData.subscription_tier || 'free',
          userData.current_cycle_credits_available || 1000
        ],
        function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ id: this.lastID, ...userData });
          }
        }
      );
    });
  }

  findUserByEmail(email) {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM users WHERE email = ?',
        [email],
        (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  }

  findUserById(id) {
    return new Promise((resolve, reject) => {
      this.db.get(
        'SELECT * FROM users WHERE id = ?',
        [id],
        (err, row) => {
          if (err) {
            reject(err);
          } else {
            resolve(row);
          }
        }
      );
    });
  }

  updateUserLogin(userId) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?',
        [userId],
        (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }

  updateUserCredits(userId, creditsConsumed) {
    return new Promise((resolve, reject) => {
      this.db.run(
        `UPDATE users SET 
         current_cycle_credits_consumed = current_cycle_credits_consumed + ?,
         lifetime_credits_used = lifetime_credits_used + ?
         WHERE id = ?`,
        [creditsConsumed, creditsConsumed, userId],
        (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        }
      );
    });
  }
}

module.exports = Database;