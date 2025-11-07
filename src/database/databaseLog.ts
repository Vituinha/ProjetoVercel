import sql from 'mssql';
import { databaseConfigs } from '../config/databases';

let pool: sql.ConnectionPool;

export async function getConnection(): Promise<sql.ConnectionPool> {
  try {
    pool = new sql.ConnectionPool(databaseConfigs['log']);
    await pool.connect();
    console.log('✅ Conectado ao banco de logs com pool de conexões');
  return pool;
  } catch (error) {
    console.error('❌ Erro ao conectar ao banco:', error);
    throw error;
  }
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.close();
    console.log('🔌 Conexões do banco fechadas');
  }
}