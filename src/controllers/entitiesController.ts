import { Request, Response } from 'express';
import { SqlServerService } from '../services/sqlServerService';
import { TokenModel } from '../models/TokenModel';
import { ApiResponse } from '../types';
import { decrypt } from '../utils/decrypt';
import { validateSQLInjection } from '../utils/sqlInjectionValidation';

export class EntitiesController {
  static async validateTokenAndGetDatabase(token: string) {
    const validation = await TokenModel.validateToken(token);
    if (!validation.isValid) {
      throw new Error('Token inválido ou expirado');
    }
    if(validation.externalDatabase === undefined)
      throw new Error("Usuário sem acesso ao banco de dados.")
    return validation.externalDatabase;
  }

  static async create(req: Request, res: Response<ApiResponse>) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Token não fornecido'
        });
      }

      const databaseKey = await EntitiesController.validateTokenAndGetDatabase(token);
      const { entity, cryptedTableName } = req.body;

      if (!entity || !cryptedTableName) {
        return res.status(400).json({
          success: false,
          error: 'Entity e tableName são obrigatórios'
        });
      }

      let decryptedTableName = await decrypt(cryptedTableName);
      if(validateSQLInjection(decryptedTableName))
        throw new Error("SQL inválido para from");
      const result = await SqlServerService.createEntity(databaseKey, decryptedTableName, entity);

      res.json({
        success: true,
        data: result,
        message: 'Entidade criada com sucesso'
      });

    } catch (error: any) {
      console.error('Erro ao criar entidade:', error);
      
      if (error.message === 'Token inválido ou expirado') {
        return res.status(401).json({
          success: false,
          error: error.message
        });
      }

      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor ao criar entidade'
      });
    }
  }

  static async update(req: Request, res: Response<ApiResponse>) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Token não fornecido'
        });
      }

      const databaseKey = await EntitiesController.validateTokenAndGetDatabase(token);
      const { entity, id, idName, cryptedTableName } = req.body;

      if (!entity || !cryptedTableName) {
        return res.status(400).json({
          success: false,
          error: 'Entity, id e tableName são obrigatórios'
        });
      }

      let decryptedTableName = await decrypt(cryptedTableName);
      if(validateSQLInjection(decryptedTableName))
        throw new Error("SQL inválido para from");

      const result = await SqlServerService.updateEntity(databaseKey, decryptedTableName, entity, id, idName,);

      if (!result) {
        return res.status(404).json({
          success: false,
          error: 'Entidade não encontrada'
        });
      }

      res.json({
        success: true,
        data: result,
        message: 'Entidade atualizada com sucesso'
      });

    } catch (error: any) {
      console.error('Erro ao atualizar entidade:', error);
      
      if (error.message === 'Token inválido ou expirado') {
        return res.status(401).json({
          success: false,
          error: error.message
        });
      }

      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor ao atualizar entidade'
      });
    }
  }

  static async get(req: Request, res: Response<ApiResponse>) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Token não fornecido'
        });
      }

      const databaseKey = await EntitiesController.validateTokenAndGetDatabase(token);
      const { 
        cryptedTableName,
        fields,
        filters = {},
        order = '', 
        page = 1, 
        quantityByPage = 10, 
        quantity
      } = req.body;
      if (!cryptedTableName) {
        return res.status(400).json({
          success: false,
          error: 'tableName é obrigatório'
        });
      }

      let decryptedTableName = await decrypt(cryptedTableName);
      if(validateSQLInjection(decryptedTableName))
        throw new Error("SQL inválido para from");
      let parsedFields = fields;
      if (typeof fields === 'string') {
        try {
          parsedFields = JSON.parse(fields);
        } catch {
          parsedFields = [];
        }
      }

      const result = await SqlServerService.getEntities(
        databaseKey, 
        decryptedTableName,
        parsedFields,
        order, 
        filters,
        page, 
        quantityByPage, 
        quantity
      );
      const total = result.length > 0 ? result[0].Total : 0;
      res.json({
        success: true,
        data: result,
        message: 'Entidades recuperadas com sucesso',
        total: total
      });

    } catch (error: any) {
      console.error('Erro ao buscar entidades:', error);
      
      if (error.message === 'Token inválido ou expirado') {
        return res.status(401).json({
          success: false,
          error: error.message
        });
      }

      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor ao buscar entidades'
      });
    }
  }

  static async delete(req: Request, res: Response<ApiResponse>) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Token não fornecido'
        });
      }

      const databaseKey = await EntitiesController.validateTokenAndGetDatabase(token);
      const { id, cryptedTableName } = req.body;
      console.log(req)
      console.log(`Id: ${id}, CryptedTableName: ${cryptedTableName}`)
      if (!id || !cryptedTableName) {
        return res.status(400).json({
          success: false,
          error: 'Id e tableName são obrigatórios'
        });
      }

      let decryptedTableName = await decrypt(cryptedTableName);
      if(validateSQLInjection(decryptedTableName))
        throw new Error("SQL inválido para from");

      const result = await SqlServerService.deleteEntity(databaseKey, decryptedTableName, id);

      if (!result) {
        return res.status(404).json({
          success: false,
          error: 'Entidade não encontrada'
        });
      }

      res.json({
        success: true,
        message: 'Entidade deletada com sucesso'
      });

    } catch (error: any) {
      console.error('Erro ao deletar entidade:', error);
      
      if (error.message === 'Token inválido ou expirado') {
        return res.status(401).json({
          success: false,
          error: error.message
        });
      }

      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor ao deletar entidade'
      });
    }
  }
}