import { Router } from 'express';
import { TokenModel } from '../models/TokenModel';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * @route GET /api/tokens/active
 * @description Lista tokens ativos do usuário
 * @access Private
 */
router.get('/active', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    
    const tokens = await new Promise<any[]>((resolve, reject) => {
      const { db } = require('../database/database');
      db.all(
        `SELECT token, created_at, expires_at 
         FROM auth_tokens 
         WHERE external_user_id = ? AND external_database = ? 
         AND expires_at > datetime('now')
         ORDER BY created_at DESC`,
        [user.externalUserId, user.externalDatabase],
        (err: any, rows: any[]) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({
      success: true,
      data: tokens,
      message: 'Tokens ativos obtidos com sucesso'
    });
  } catch (error) {
    console.error('Erro ao obter tokens ativos:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

/**
 * @route DELETE /api/tokens/revoke-all
 * @description Revoga todos os tokens do usuário
 * @access Private
 */
router.delete('/revoke-all', authMiddleware, async (req, res) => {
  try {
    const user = (req as any).user;
    const currentToken = req.headers.authorization?.replace('Bearer ', '');
    
    const { db } = require('../database/database');
    
    await new Promise<void>((resolve, reject) => {
      db.run(
        `DELETE FROM auth_tokens 
         WHERE external_user_id = ? AND external_database = ?`,
        [user.externalUserId, user.externalDatabase],
        function(err: any) {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({
      success: true,
      message: 'Todos os tokens foram revogados'
    });
  } catch (error) {
    console.error('Erro ao revogar tokens:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor'
    });
  }
});

export default router;