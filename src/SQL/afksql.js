const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('afk.db', (err) => {
  if (err) {
    console.error('Error al conectar con la base de datos:', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite.');
    db.run(`CREATE TABLE IF NOT EXISTS afk_users (
      user_id TEXT PRIMARY KEY,
      reason TEXT,
      timestamp INTEGER
    )`);
  }
});