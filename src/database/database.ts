import sqlite3 from 'sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, '../../database.sqlite');

export const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar com SQLite:', err);
  } else {
    console.log('Conectado ao SQLite');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS auth_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        external_user_id INTEGER NOT NULL,
        external_database TEXT NOT NULL,
        token TEXT UNIQUE NOT NULL,
        refresh_token TEXT UNIQUE NOT NULL,
        expires_at DATETIME NOT NULL,
        refresh_expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    db.run(`
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_token 
      ON auth_tokens(token)
    `);

    db.run(`
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_refresh_token 
      ON auth_tokens(refresh_token)
    `);

    db.run(`
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_expires 
      ON auth_tokens(expires_at)
    `);

    db.run(`
      CREATE INDEX IF NOT EXISTS idx_auth_tokens_refresh_expires 
      ON auth_tokens(refresh_expires_at)
    `);

    console.log('Banco SQLite inicializado com sucesso');
  });
}

process.on('SIGINT', async () => {
  console.log('Fechando conexões...');
  
  const { SqlServerService } = require('../services/sqlServerService');
  await SqlServerService.closeAllConnections();
  
  db.close((err) => {
    if (err) {
      console.error('Erro ao fechar SQLite:', err);
    } else {
      console.log('Conexão SQLite fechada');
    }
    process.exit(0);
  });
});