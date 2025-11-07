import { Request, Response, NextFunction } from 'express';
import { TokenModel } from '../models/TokenModel';
import { ApiResponse } from '../types';

export const authMiddleware = async (req: Request, res: Response<ApiResponse>, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Token de autenticação necessário'
      });
    }

    const validation = await TokenModel.validateToken(token);
    
    if (!validation.isValid) {
      return res.status(401).json({
        success: false,
        error: 'Token inválido ou expirado'
      });
    }

    // Adicionar informações do usuário ao request
    (req as any).user = {
      externalUserId: validation.externalUserId,
      externalDatabase: validation.externalDatabase
    };

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Erro na autenticação'
    });
  }
};