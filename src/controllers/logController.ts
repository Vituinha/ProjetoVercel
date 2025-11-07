import { Request, Response } from 'express';
import { LogService, GetLogsRequest } from '../services/SqlLogServerService';

export class LogController {
  
  static async create(req: Request, res: Response) {
    try {
      const { Level, Aplication, user, idInstalacao, Begin } = req.body;

      if (!idInstalacao) {
        return res.status(400).json({
          success: false,
          error: 'Header idInstalacao é obrigatório'
        });
      }

      if (!Level || !Aplication) {
        return res.status(400).json({
          success: false,
          error: 'Campos obrigatórios faltando: Level, Aplication'
        });
      }

      const idInstalacaoNumber = Number(idInstalacao);
      if (isNaN(idInstalacaoNumber)) {
        return res.status(400).json({
          success: false,
          error: 'idInstalacao deve ser um número'
        });
      }

      const result = await LogService.createLog({
        idInstalacao: idInstalacaoNumber,
        Level,
        Aplication,
        user: user || ' ',
        Begin: Begin || null
      });

      return res.status(201).json({
        success: true,
        data: { idLogs: result.idLogs },
        message: 'Log criado com sucesso'
      });

    } catch (error: any) {
      console.error('Erro ao criar log:', error);

      if (error.code === 'ETIMEOUT' || error.code === 'ESOCKET') {
        return res.status(503).json({
          success: false,
          error: 'Erro de conexão com o banco de dados'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Impossível registrar Log.'
      });
    }
  }

  static async update(req: Request, res: Response) {
    try {
      const { idLogs, Begin, EndResult, EndMessage } = req.body;

      if (!idLogs) {
        return res.status(400).json({
          success: false,
          error: 'idLogs é obrigatório para atualização'
        });
      }

      if (!Begin && !EndResult && !EndMessage) {
        return res.status(400).json({
          success: false,
          error: 'Pelo menos um campo deve ser fornecido para atualização: Begin, EndResult ou EndMessage'
        });
      }

      await LogService.updateLog({
        idLogs,
        Begin,
        EndResult,
        EndMessage
      });

      return res.json({
        success: true,
        message: 'Log atualizado com sucesso'
      });

    } catch (error: any) {
      console.error('Erro ao atualizar log:', error);

      if (error.message?.includes('Log não encontrado')) {
        return res.status(404).json({
          success: false,
          error: 'Log não encontrado'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Erro ao atualizar log'
      });
    }
  }

  static async get(req: Request, res: Response) {
    try {
      const {
        idLogs,
        DateTime,
        DateTimeBegin,
        DateTimeEnd,
        Level,
        Aplication,
        user,
        EndResult,
        idInstalacao,
        page,
        pageSize
      } = req.body;

      const filters: GetLogsRequest = {
        idLogs: idLogs ? Number(idLogs) : undefined,
        DateTime: DateTime as string,
        DateTimeBegin: DateTimeBegin as string,
        DateTimeEnd: DateTimeEnd as string,
        Level: Level ? Number(Level) : undefined,
        Aplication: Aplication as string,
        user: user as string,
        EndResult: EndResult ? Number(EndResult) : undefined,
        idInstalacao: idInstalacao ? Number(idInstalacao) : undefined,
        page: page ? Number(page) : 1,
        pageSize: pageSize ? Number(pageSize) : 50
      };

      const result = await LogService.getLogs(filters);

      if (result.success) {
        return res.json({
          success: true,
          data: result.data,
          totalCount: result.totalCount,
          currentPage: result.currentPage,
          totalPages: result.totalPages,
          message: result.data && result.data.length > 0 ? 'Logs encontrados' : 'Nenhum log encontrado'
        });
      } else {
        return res.status(500).json({
          success: false,
          error: result.message
        });
      }

    } catch (error: any) {
      console.error('Erro ao buscar logs:', error);

      if (error.code === 'ETIMEOUT' || error.code === 'ESOCKET') {
        return res.status(503).json({
          success: false,
          error: 'Erro de conexão com o banco de dados'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Erro ao buscar logs'
      });
    }
  }

  static async insertHistory(req: Request, res: Response) {
    try {
      const { idLogs, message } = req.body;

      if (!idLogs || !message) {
        return res.status(400).json({
          success: false,
          error: 'idLogs e message são obrigatórios'
        });
      }

      await LogService.insertLogHistory(idLogs, message);

      return res.status(201).json({
        success: true,
        message: 'Histórico inserido com sucesso'
      });

    } catch (error: any) {
      console.error('Erro ao inserir histórico:', error);

      if (error.message?.includes('Log não encontrado')) {
        return res.status(404).json({
          success: false,
          error: 'Log não encontrado'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Erro ao inserir histórico'
      });
    }
  }

  static async getHistory(req: Request, res: Response) {
    try {
      const { idLogs } = req.body;

      if (!idLogs) {
        return res.status(400).json({
          success: false,
          error: 'idLogs é obrigatório'
        });
      }

      const history = await LogService.getLogHistory(idLogs);

      return res.json({
        success: true,
        data: history,
        message: history.length > 0 ? 'Histórico encontrado' : 'Nenhum histórico encontrado'
      });

    } catch (error: any) {
      console.error('Erro ao buscar histórico:', error);

      if (error.message?.includes('Log não encontrado')) {
        return res.status(404).json({
          success: false,
          error: 'Log não encontrado'
        });
      }

      if (error.code === 'ETIMEOUT' || error.code === 'ESOCKET') {
        return res.status(503).json({
          success: false,
          error: 'Erro de conexão com o banco de dados'
        });
      }

      return res.status(500).json({
        success: false,
        error: 'Erro ao buscar histórico'
      });
    }
  }
}