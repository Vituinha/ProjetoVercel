import { Request, Response } from 'express';
import { SqlServerService } from '../services/sqlServerService';
import { TokenModel } from '../models/TokenModel';
import { LoginRequest, AuthResponse, ApiResponse } from '../types';

export class AuthController {
  static async login(req: Request<{}, {}, LoginRequest>, res: Response<ApiResponse<AuthResponse>>) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          error: 'Username e password são obrigatórios'
        });
      }

      const atIndex = username.indexOf('@');
      if (atIndex === -1) {
        return res.status(400).json({
          success: false,
          error: 'Formato de usuário inválido. Use: usuario@shark'
        });
      }

      const userLogin = username.substring(0, atIndex);
      const databaseKey = username.substring(atIndex + 1).toLowerCase();

      console.log(`Tentativa de login: ${userLogin}@${databaseKey}`);

      const externalUser = await SqlServerService.validateUser(databaseKey, userLogin, password);

      if (!externalUser) {
        return res.status(401).json({
          success: false,
          error: 'Credenciais inválidas ou usuário inativo'
        });
      }

      await SqlServerService.updateLastLogin(databaseKey, externalUser.id);

      const activeToken = await TokenModel.getActiveToken(externalUser.id, databaseKey);

      let accessToken: string;
      let refreshToken: string = '';
      let shouldReturnRefreshToken = false;

      if (activeToken) {
        const expiresAt = new Date(activeToken.expires_at);
        const now = new Date();
        const diffMs = expiresAt.getTime() - now.getTime();
        const diffMinutes = diffMs / (1000 * 60);

        if (diffMinutes > 20) {
          console.log(`Token ativo encontrado, reutilizando. Expira em ${diffMinutes.toFixed(1)} minutos.`);
          accessToken = activeToken.token;
        } else {
          console.log(`Token ativo expira em breve (${diffMinutes.toFixed(1)} min). Renovando...`);
          await TokenModel.revokeTokenPair(activeToken.token);
          const tokens = await TokenModel.createToken(externalUser.id, databaseKey);
          accessToken = tokens.accessToken;
          refreshToken = tokens.refreshToken;
          shouldReturnRefreshToken = true;
        }
      } else {
        console.log('Nenhum token ativo encontrado. Criando novo...');
        const tokens = await TokenModel.createToken(externalUser.id, databaseKey);
        accessToken = tokens.accessToken;
        refreshToken = tokens.refreshToken;
        shouldReturnRefreshToken = true;
      }

      await TokenModel.cleanupExpiredTokens();

      const responseData: AuthResponse = {
        token: accessToken,
        refreshToken: shouldReturnRefreshToken ? refreshToken : '',
        user: {
          id: externalUser.id,
          nome: externalUser.nome,
          email: externalUser.email,
          database: databaseKey,
          idTipoUsuario: externalUser.idTipoUsuario,
          ultimoLogin: externalUser.ultimoLogin
        }
      };

      return res.json({
        success: true,
        data: responseData,
        message: 'Login realizado com sucesso'
      });

    } catch (error: any) {
      console.error('Erro no login:', error);

      if (error.message?.includes('Configuração de banco não encontrada')) {
        return res.status(400).json({
          success: false,
          error: 'Banco de dados não configurado'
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
        error: 'Erro interno do servidor'
      });
    }
  }

  static async logout(req: Request, res: Response<ApiResponse>) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (token) {
        await TokenModel.revokeTokenPair(token);
      }

      res.json({
        success: true,
        message: 'Logout realizado com sucesso'
      });

    } catch (error) {
      console.error('Erro no logout:', error);
      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor'
      });
    }
  }

  static async validateToken(req: Request, res: Response<ApiResponse>) {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return res.status(401).json({
          success: false,
          error: 'Token não fornecido'
        });
      }

      const validation = await TokenModel.validateToken(token);
      
      if (!validation.isValid) {
        return res.status(401).json({
          success: false,
          error: 'Token inválido ou expirado'
        });
      }

      res.json({
        success: true,
        data: {
          externalUserId: validation.externalUserId,
          externalDatabase: validation.externalDatabase
        },
        message: 'Token válido'
      });

    } catch (error) {
      console.error('Erro na validação do token:', error);
      res.status(500).json({
        success: false,
        error: 'Erro interno do servidor'
      });
    }
  }

  static async refreshToken(req: Request, res: Response<ApiResponse<{ token: string, refreshToken: string }>>) {
    try {
      const { token, refreshToken } = req.body;

      if (!token) {
        return res.status(400).json({
          success: false,
          error: 'Token é obrigatório'
        });
      }

      const fullToken = await TokenModel.getFullToken(token);
      const expiresAt = new Date(fullToken?.expires_at || '' );
      const now = new Date();
      const diffMs = expiresAt.getTime() - now.getTime();
      const diffMinutes = diffMs / (1000 * 60);
      if (diffMinutes > 20) {
        const returnMessage =  `Token válido e ainda longe de expiração. Expira em ${diffMinutes.toFixed(1)} minutos.`;
        return res.status(200).json({
          success: false,
          error: returnMessage
        });
      } else {
        if(!refreshToken){
          return res.status(204).json({
            success: true,
            data: {
              token: fullToken?.token || '',
              refreshToken: fullToken?.refresh_token || ''
            },
            message: 'Token enviado para realizar nova requisição'
          });
        }
      }

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          error: 'Refresh token é obrigatório'
        });
      }

      const refreshValidation = await TokenModel.validateRefreshToken(refreshToken);
      
      if (!refreshValidation.isValid) {
        return res.status(401).json({
          success: false,
          error: 'Refresh token inválido ou expirado'
        });
      }

      const storedToken = await TokenModel.getTokenByRefreshToken(refreshToken);
      
      if (!storedToken) {
        return res.status(401).json({
          success: false,
          error: 'Refresh token não encontrado'
        });
      }

      await TokenModel.revokeTokenPair(storedToken.token);
      const tokens = await TokenModel.createToken(
        storedToken.external_user_id, 
        storedToken.external_database
      );
      
      return res.json({
        success: true,
        data: {
          token: tokens.accessToken,
          refreshToken: tokens.refreshToken
        },
        message: 'Token renovado com sucesso'
      });

    } catch (error: any) {
      console.error('Erro no refresh token:', error);
      return res.status(500).json({
        success: false,
        error: 'Erro interno do servidor'
      });
    }
  }
}