import sql from 'mssql';
import { databaseConfigs } from '../config/databases';
import * as crypto from 'crypto';

export interface User {
  id: number;
  nome: string;
  ultimoLogin: string | null;
  senha: string;
  status: number;
  email: string | null;
  idTipoUsuario: number;
  idVendedor: number | null;
  obsU: string | null;
  senhaNB: string | null;
  heartbeat: string | null;
  idRepresentante: number | null;
  receberAvisosMaisEntregas: boolean | null;
  idCompradorU: number | null;
  dataUltimaTrocaSenha: string | null;
  senhaWebsite: string | null;
  idEmpresaPadrao: number | null;
}

export class SqlServerService {
  private static pools: { [key: string]: sql.ConnectionPool } = {};

  static async getConnection(databaseKey: string): Promise<sql.ConnectionPool> {
    const config = databaseConfigs[databaseKey];
    
    if (!config) {
      throw new Error(`Configuração de banco não encontrada para: ${databaseKey}`);
    }

    if (!this.pools[databaseKey]) {
      const sqlConfig: sql.config = {
        server: config.server,
        port: config.port,
        database: config.database,
        user: config.user,
        password: config.password,
        options: {
          encrypt: false,
          trustServerCertificate: true,
          connectTimeout: config.connectionTimeout,
          requestTimeout: config.requestTimeout
        },
        pool: {
          max: 10,
          min: 0,
          idleTimeoutMillis: 30000
        }
      };

      this.pools[databaseKey] = new sql.ConnectionPool(sqlConfig);
    }

    try {
      return await this.pools[databaseKey].connect();
    } catch (error) {
      console.error(`Erro ao conectar com ${databaseKey}:`, error);
      throw error;
    }
  }

  static async validateUser(databaseKey: string, username: string, password: string): Promise<User | null> {
    const pool = await this.getConnection(databaseKey);
    
    try {
        const query = `
            SELECT 
                id, nome, ultimoLogin, senha, status, email, 
                idTipoUsuario, idVendedor, obsU, senhaNB, heartbeat, 
                idRepresentante, receberAvisosMaisEntregas, idCompradorU, 
                dataUltimaTrocaSenha, senhaWebsite, idEmpresaPadrao
            FROM dbo.Usuarios
            WHERE nome = @username COLLATE SQL_Latin1_General_CP1_CI_AS
        `;
        const result = await pool.request()
            .input('username', sql.VarChar(100), username)
            .query(query);
        if (result.recordset.length === 0) return null;
        const user = result.recordset[0] as User;

        const hashBuffer = crypto.createHash('sha512').update(password).digest();
        const storedPasswordHash = user.senha as string;

        const storedBuffer = Buffer.from(storedPasswordHash, 'binary');

        if (storedBuffer.length !== hashBuffer.length) {
            console.log('Hashes têm comprimentos diferentes');
            return null;
        }

        let senhaValida = true;
        for (let i = 0; i < storedBuffer.length; i++) {
            if (!senhaValida) break;
            senhaValida = storedBuffer[i] === 63 ? true : storedBuffer[i] === hashBuffer[i];
        }
        console.log('Senha válida:', senhaValida);
        return senhaValida ? user : null;

    } catch (error) {
      console.error('Erro ao validar usuário:', error);
      throw error;
    }
  }

  static async updateLastLogin(databaseKey: string, userId: number): Promise<void> {
    const pool = await this.getConnection(databaseKey);
    
    try {
      await pool.request()
        .input('userId', sql.Int, userId)
        .query(`
          UPDATE dbo.Usuarios 
          SET ultimoLogin = GETDATE() 
          WHERE id = @userId
        `);
    } catch (error) {
      console.error('Erro ao atualizar último login:', error);
    }
  }

  static async createEntity(databaseKey: string | undefined, tableName: string, entity: any): Promise<any> {
    if(databaseKey === undefined)
      throw new Error('Usuário sem conexão no banco de dados.');
    console.log('Entidade a ser inserida:', JSON.stringify(entity, null, 2));
    const connection = await this.getConnection(databaseKey);
    const columns = Object.keys(entity).join(', ');
    const values = Object.keys(entity).map(key => `@${key}`).join(', ');
    
    const query = `INSERT INTO ${tableName} (${columns}) OUTPUT INSERTED.* VALUES (${values})`;
    const request = connection.request();
    Object.keys(entity).forEach(key => {
      request.input(key, entity[key]);
    });

    const result = await request.query(query);
    return result.recordset[0];
  }

  static async updateEntity(databaseKey: string, tableName: string, entity: any, id: number, idName: string): Promise<any> {
    const connection = await this.getConnection(databaseKey);
    const setClause = Object.keys(entity)
      .map(key => `${key} = @${key}`)
      .join(', ');
    
    let query = `UPDATE ${tableName} SET ${setClause} OUTPUT INSERTED.*`;
    
    if (id && idName)
      query += ` WHERE ${idName} = ${id}`;

    const request = connection.request();
    request.input('id', id);
    Object.keys(entity).forEach(key => {
      request.input(key, entity[key]);
    });
    
    const result = await request.query(query);
    return result.recordset[0];
  }

  static async getEntities(
    databaseKey: string, 
    tableName: string,
    fields: string[] = [],
    order: string | null,
    filters: any = {}, 
    page: number = 1, 
    quantityByPage: number = 10, 
    quantity?: number
  ): Promise<any> {
    const connection = await this.getConnection(databaseKey);
    console.log(filters)
    if (typeof filters === 'string') {
      try {
        filters = JSON.parse(filters);
      } catch (e) {
        console.error('Erro ao parsear filtros:', filters);
        filters = {};
      }
    }

    const conditions: string[] = [];
    const request = connection.request();

    const filterKeys = Object.keys(filters).filter(key => 
      !key.endsWith('_start') && !key.endsWith('_end')
    );
    
    filterKeys.forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
        conditions.push(`${key} = @${key}`);
        request.input(key, filters[key]);
      }
    });

    const dateFilterKeys = Object.keys(filters).filter(key => 
      key.endsWith('_start') || key.endsWith('_end')
    );
    
    const dateFields = [...new Set(dateFilterKeys.map(key => 
      key.replace(/_start$|_end$/, '')
    ))];
    
    dateFields.forEach(field => {
      const startValue = filters[`${field}_start`];
      const endValue = filters[`${field}_end`];
      
      if (startValue && endValue) {
        conditions.push(`${field} BETWEEN @${field}_start AND @${field}_end`);
        request.input(`${field}_start`, sql.DateTime, new Date(startValue));
        request.input(`${field}_end`, sql.DateTime, new Date(endValue));
      } else if (startValue) {
        conditions.push(`${field} >= @${field}_start`);
        request.input(`${field}_start`, sql.DateTime, new Date(startValue));
      } else if (endValue) {
        conditions.push(`${field} <= @${field}_end`);
        request.input(`${field}_end`, sql.DateTime, new Date(endValue));
      }
    });

    const whereClause = conditions.length > 0
      ? 'WHERE ' + conditions.join(' AND ')
      : '';

    let selectedFields = '*';
    if (Array.isArray(fields) && fields.length > 0) {
      selectedFields = fields
        .map(f => f.replace(/[^a-zA-Z0-9_ ]/g, ''))
        .join(', ');
    }

    let orderFiltered = order === null ? '' : order.replace(/[^a-zA-Z0-9_ ]/g, '');
    
    const totalCount = `(SELECT COUNT(*) FROM ${tableName} ${whereClause}) as Total`;
    let query = `SELECT ${totalCount}, ${selectedFields} FROM ${tableName} ${whereClause}`;
    
    if (quantity) {
      query = `SELECT TOP ${quantity} ${totalCount}, ${selectedFields} FROM ${tableName} ${whereClause}`;
      if(orderFiltered !== '')
        query += ` ORDER BY ${orderFiltered}`;
    } else {
      const offset = (page - 1) * quantityByPage;
      if(orderFiltered !== '')
        query += ` ORDER BY ${orderFiltered} OFFSET ${offset} ROWS FETCH NEXT ${quantityByPage} ROWS ONLY`;
      else
        query += ` ORDER BY id OFFSET ${offset} ROWS FETCH NEXT ${quantityByPage} ROWS ONLY`;
    }
    console.log(query)
    const result = await request.query(query);
    return result.recordset;
  }

  static async deleteEntity(databaseKey: string, tableName: string, id: number): Promise<boolean> {
    const connection = await this.getConnection(databaseKey);
    
    const query = `DELETE FROM ${tableName} WHERE id = @id`;
    const request = connection.request();
    request.input('id', id);
    console.log(`Query: ${query}`)
    const result = await request.query(query);
    return result.rowsAffected[0] > 0;
  }

  static async closeAllConnections(): Promise<void> {
    for (const key in this.pools) {
      try {
        await this.pools[key].close();
      } catch (error) {
        console.error(`Erro ao fechar conexão ${key}:`, error);
      }
    }
    this.pools = {};
  }
}