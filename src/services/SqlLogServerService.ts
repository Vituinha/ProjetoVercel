import sql from 'mssql';
import { SqlServerService } from './sqlServerService';

export interface GetLogsRequest {
  idLogs?: number;
  DateTime?: string;
  DateTimeBegin?: string;
  DateTimeEnd?: string;
  Level?: number;
  Aplication?: string;
  user?: string;
  EndResult?: number;
  idInstalacao?: number;
  page?: number;
  pageSize?: number;
}

export interface GetLogsResponse {
  success: boolean;
  data?: any[];
  totalCount?: number;
  currentPage?: number;
  totalPages?: number;
  message?: string;
}

export class LogService {
  private static readonly DEFAULT_PAGE_SIZE = 50;
  private static readonly MAX_PAGE_SIZE = 1000;

  static async createLog(params: any): Promise<{ idLogs: number }> {
    const pool = await SqlServerService.getConnection('log');
    const request = pool.request();
    
    request.input('idInstalacao', sql.Int, params.idInstalacao);
    request.input('Level', sql.Int, params.Level);
    request.input('Aplication', sql.VarChar(255), params.Aplication);
    request.input('user', sql.VarChar(100), params.user);
    request.input('Begin', sql.VarChar(500), params.Begin || null);
    console.log('Inserindo log com Begin:', params.Begin);

    const query = `
      INSERT INTO LOGS (idInstalacao, Level, DateTime, Aplication, [user], [Begin])
      OUTPUT INSERTED.idLogs
      VALUES (@idInstalacao, @Level, GETDATE(), @Aplication, @user, @Begin)
    `;

    const result = await request.query(query);
    return { idLogs: result.recordset[0].idLogs };
  }

  static async updateLog(params: any): Promise<void> {
    const pool = await SqlServerService.getConnection('log');
    const request = pool.request();
    request.input('idLogs', sql.Int, params.idLogs);
    
    let query = 'UPDATE LOGS SET ';
    const updates: string[] = [];

    if (params.Begin) {
      request.input('Begin', sql.VarChar(500), params.Begin);
      updates.push('[Begin] = @Begin');
    }

    if (params.EndResult !== undefined) {
      request.input('EndResult', sql.Int, params.EndResult);
      updates.push('EndResult = @EndResult');
    }

    if (params.EndMessage) {
      request.input('EndMessage', sql.VarChar(500), params.EndMessage);
      updates.push('EndMessage = @EndMessage');
    }

    if (updates.length === 0) {
      throw new Error('Nenhum campo fornecido para atualização');
    }

    query += updates.join(', ') + ' WHERE idLogs = @idLogs';
    await request.query(query);
  }

  static async getLogs(params: GetLogsRequest): Promise<GetLogsResponse> {
    try {
      const pool = await SqlServerService.getConnection('log');
      console.log('Conexão estabelecida com o banco de logs');
      const request = pool.request();
      
      const page = Math.max(1, params.page || 1);
      const pageSize = Math.min(
        params.pageSize || this.DEFAULT_PAGE_SIZE, 
        this.MAX_PAGE_SIZE
      );
      const offset = (page - 1) * pageSize;

      let dateTimeBegin = null;
      let dateTimeEnd = null;

      if (params.DateTimeBegin) {
        const date = new Date(params.DateTimeBegin);
        const offsetSP = 3 * 60;
        const localTime = new Date(date.getTime() - offsetSP * 60 * 1000);
        dateTimeBegin = localTime;
      }

      if (params.DateTimeEnd) {
        const date = new Date(params.DateTimeEnd);
        const offsetSP = 3 * 60;
        const localTime = new Date(date.getTime() - offsetSP * 60 * 1000);
        dateTimeEnd = localTime;
      }

      request.input('idInstalacao', sql.Int, params.idInstalacao || null);
      request.input('DateTimeBegin', sql.DateTime, dateTimeBegin);
      request.input('DateTimeEnd', sql.DateTime, dateTimeEnd);
      request.input('Level', sql.Int, params.Level || null);
      request.input('Aplication', sql.VarChar(255), params.Aplication || null);
      request.input('user', sql.VarChar(100), params.user || null);
      request.input('EndResult', sql.Int, params.EndResult || null);
      request.input('idLogs', sql.Int, params.idLogs || null);

      const countQuery = this.buildCountQuery(params);
      const countResult = await request.query(countQuery);
      const totalCount = countResult.recordset[0]?.TotalCount || 0;

      if (totalCount === 0) {
        return {
          success: true,
          data: [],
          totalCount: 0,
          currentPage: page,
          totalPages: 0
        };
      }

      const dataQuery = this.buildDataQuery(params, pageSize, offset);
      const dataResult = await request.query(dataQuery);

      const adjustedData = dataResult.recordset.map((log) => {
        if (log.DateTime) {
        const date = new Date(log.DateTime);
        const offsetSP = 3 * 60;
        const localTime = new Date(date.getTime() + offsetSP * 60 * 1000);
        log.DateTime = localTime;
      }
      return log;
      });

      const totalPages = Math.ceil(totalCount / pageSize);

      return {
        success: true,
        data: adjustedData,
        totalCount,
        currentPage: page,
        totalPages
      };

    } catch (error) {
      console.error('Erro ao buscar logs:', error);
      return {
        success: false,
        message: this.handleError(error)
      };
    }
  }

  private static buildCountQuery(params: GetLogsRequest): string {
    let query = `
      SELECT COUNT(*) as TotalCount 
      FROM LOGS 
      WHERE 1=1
    `;

    if (params.idLogs) {
      query += ' AND idLogs = @idLogs';
    }

    if (params.idInstalacao) {
      query += ' AND idInstalacao = @idInstalacao';
    }

    if (params.DateTime) {
      query += ' AND CAST(DateTime AS DATE) = CAST(@DateTime AS DATE)';
    }

    if (params.DateTimeBegin) {
      query += ' AND DateTime >= @DateTimeBegin';
    }

    if (params.DateTimeEnd) {
      query += ' AND DateTime <= @DateTimeEnd';
    }

    if (params.Level) {
      query += ' AND Level = @Level';
    }

    if (params.Aplication) {
      query += ' AND Aplication = @Aplication';
    }

    if (params.user) {
      query += ' AND [user] = @user';
    }

    if (params.EndResult) {
      query += ' AND EndResult = @EndResult';
    }

    return query;
  }

  private static buildDataQuery(params: GetLogsRequest, pageSize: number, offset: number): string {
    let query = `
      SELECT 
        idLogs,
        idInstalacao,
        Level,
        DateTime,
        Aplication,
        [user],
        [Begin],
        EndResult,
        EndMessage
      FROM LOGS 
      WHERE 1=1
    `;

    if (params.idLogs) {
      query += ' AND idLogs = @idLogs';
    }

    if (params.idInstalacao) {
      query += ' AND idInstalacao = @idInstalacao';
    }

    if (params.DateTime) {
      query += ' AND CAST(DateTime AS DATE) = CAST(@DateTime AS DATE)';
    }

    if (params.DateTimeBegin) {
      query += ' AND DateTime >= @DateTimeBegin';
    }

    if (params.DateTimeEnd) {
      query += ' AND DateTime <= @DateTimeEnd';
    }

    if (params.Level) {
      query += ' AND Level = @Level';
    }

    if (params.Aplication) {
      query += ' AND Aplication like %@Aplication%';
    }

    if (params.user) {
      query += ' AND [user] = @user';
    }

    if (params.EndResult) {
      query += ' AND EndResult = @EndResult';
    }

    query += `
      ORDER BY DateTime DESC
      OFFSET ${offset} ROWS
      FETCH NEXT ${pageSize} ROWS ONLY
    `;

    return query;
  }

  private static handleError(error: any): string {
    if (error.code === 'ETIMEOUT') {
      return 'Timeout na conexão com o banco de dados. Tente novamente.';
    } else if (error.code === 'ELOGIN') {
      return 'Erro de autenticação no banco de dados.';
    } else if (error.code === 'ECONNCLOSED') {
      return 'Conexão com o banco fechada. Reconectando...';
    } else {
      return `Erro no servidor: ${error.message}`;
    }
  }

  static async insertLogHistory(idLogs: number, message: string): Promise<void> {
    const pool = await SqlServerService.getConnection('log');
    const request = pool.request();
    request.input('idLogs', sql.Int, idLogs);
    request.input('message', sql.VarChar(1000), message);

    const checkQuery = 'SELECT idLogs FROM LOGS WHERE idLogs = @idLogs';
    const checkResult = await request.query(checkQuery);
    
    if (checkResult.recordset.length === 0) {
      throw new Error('Log não encontrado');
    }

    const insertQuery = `
      INSERT INTO historyLogs (idLogs, Message) -- CORRIGIDO: nome da coluna Message
      VALUES (@idLogs, @message)
    `;

    await request.query(insertQuery);
  }

  static async getLogHistory(idLogs: number): Promise<any[]> {
    const pool = await SqlServerService.getConnection('log');
    const request = pool.request();
    request.input('idLogs', sql.Int, idLogs);

    const checkQuery = 'SELECT idLogs FROM LOGS WHERE idLogs = @idLogs';
    const checkResult = await request.query(checkQuery);
    
    if (checkResult.recordset.length === 0) {
      throw new Error('Log não encontrado');
    }

    const query = `
      SELECT * FROM historyLogs 
      WHERE idLogs = @idLogs 
      ORDER BY idHistory
    `;

    const result = await request.query(query);
    return result.recordset;
  }
}