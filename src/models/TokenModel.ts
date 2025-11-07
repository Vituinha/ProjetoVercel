import { db } from '../database/database';
import { AuthToken } from '../types';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'D41D8CD98F00B204E9800998ECF8427E';
const JWT_EXPIRES_IN = '2h';

export class TokenModel {
  static generateToken(externalUserId: number, externalDatabase: string): string {
    return jwt.sign(
      { 
        externalUserId, 
        externalDatabase,
        type: 'access_token'
      }, 
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );
  }

  static generateRefreshToken(externalUserId: number, externalDatabase: string): string {
    return jwt.sign(
      { 
        externalUserId, 
        externalDatabase,
        type: 'refresh_token'
      }, 
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );
  }

  static async createToken(
    externalUserId: number, 
    externalDatabase: string
  ): Promise<{ accessToken: string, refreshToken: string }> {
    const accessToken = this.generateToken(externalUserId, externalDatabase);
    const refreshToken = this.generateRefreshToken(externalUserId, externalDatabase);
    
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000);
    
    const refreshExpiresAt = new Date(expiresAt.getTime() + 2 * 60 * 60 * 1000);

    return new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO auth_tokens (external_user_id, external_database, token, refresh_token, expires_at, refresh_expires_at) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          externalUserId, 
          externalDatabase, 
          accessToken, 
          refreshToken, 
          expiresAt.toISOString(), 
          refreshExpiresAt.toISOString()
        ],
        function(err) {
          if (err) reject(err);
          else resolve({ accessToken, refreshToken });
        }
      );
    });
  }

  static async getActiveToken(externalUserId: number, externalDatabase: string): Promise<AuthToken | null> {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM auth_tokens 
         WHERE external_user_id = ? 
         AND external_database = ?
         ORDER BY expires_at DESC
         LIMIT 1`,
        [externalUserId, externalDatabase],
        (err, row: AuthToken) => {
          if (err) reject(err);
          else resolve(row || null);
        }
      );
    });
  }

  static async getFullToken(token: string): Promise<AuthToken | null> {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM auth_tokens 
         WHERE token = ?
         AND refresh_expires_at > datetime('now')`,
        [token],
        (err, row: AuthToken) => {
          if (err) reject(err);
          else resolve(row || null);
        }
      );
    });
  }
  
  static async getTokenByRefreshToken(refreshToken: string): Promise<AuthToken | null> {
    return new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM auth_tokens 
         WHERE refresh_token = ?
         AND refresh_expires_at > datetime('now')`,
        [refreshToken],
        (err, row: AuthToken) => {
          if (err) reject(err);
          else resolve(row || null);
        }
      );
    });
  }

  static async deleteTokenById(id: number): Promise<void> {
    return new Promise((resolve, reject) => {
      db.run(
        `DELETE FROM auth_tokens WHERE id = ?`,
        [id],
        function (err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  static async validateToken(token: string): Promise<{
    isValid: boolean;
    externalUserId?: number;
    externalDatabase?: string;
  }> {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      return new Promise((resolve, reject) => {
        db.get(
          `SELECT * FROM auth_tokens 
           WHERE token = ? AND expires_at > datetime('now') 
           AND external_user_id = ? AND external_database = ?`,
          [token, decoded.externalUserId, decoded.externalDatabase],
          (err, row: AuthToken) => {
            if (err) reject(err);
            else if (row) {
              resolve({
                isValid: true,
                externalUserId: row.external_user_id,
                externalDatabase: row.external_database
              });
            } else {
              resolve({ isValid: false });
            }
          }
        );
      });
    } catch (error) {
      return { isValid: false };
    }
  }

  static async validateRefreshToken(refreshToken: string): Promise<{
    isValid: boolean;
    externalUserId?: number;
    externalDatabase?: string;
  }> {
    try {
      const decoded = jwt.verify(refreshToken, JWT_SECRET) as any;
      
      return new Promise((resolve, reject) => {
        db.get(
          `SELECT * FROM auth_tokens 
           WHERE refresh_token = ? AND refresh_expires_at > datetime('now') 
           AND external_user_id = ? AND external_database = ?`,
          [refreshToken, decoded.externalUserId, decoded.externalDatabase],
          (err, row: AuthToken) => {
            if (err) reject(err);
            else if (row) {
              resolve({
                isValid: true,
                externalUserId: row.external_user_id,
                externalDatabase: row.external_database
              });
            } else {
              resolve({ isValid: false });
            }
          }
        );
      });
    } catch (error) {
      return { isValid: false };
    }
  }

  static async revokeToken(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM auth_tokens WHERE token = ?',
        [token],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  static async revokeRefreshToken(refreshToken: string): Promise<void> {
    return new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM auth_tokens WHERE refresh_token = ?',
        [refreshToken],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  static async revokeTokenPair(token: string): Promise<void> {
    return new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM auth_tokens WHERE token = ? OR refresh_token = ?',
        [token, token],
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  static async cleanupExpiredTokens(): Promise<void> {
    return new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM auth_tokens WHERE expires_at <= datetime("now") OR refresh_expires_at <= datetime("now")',
        function(err) {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }
}