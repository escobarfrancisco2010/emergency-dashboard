const db = require('../../database');

class AdminModel {
  static findByUsername(username) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM admins WHERE username = ?';
      db.get(sql, [username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static findById(id) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM admins WHERE id = ?';
      db.get(sql, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static create(username, hashedPassword, role = 'admin') {
    return new Promise((resolve, reject) => {
      const sql = 'INSERT INTO admins (username, password, role) VALUES (?, ?, ?)';
      db.run(sql, [username, hashedPassword, role], function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  }
}

module.exports = AdminModel;
