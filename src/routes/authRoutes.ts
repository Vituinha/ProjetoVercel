import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * @route POST /api/auth/login
 * @description Autentica usuário baseado no formato "usuario@banco"
 * @access Public
 * @body { username: string, password: string }
 */
router.post('/login', AuthController.login);

/**
 * @route POST /api/auth/logout
 * @description Faz logout e revoga o token
 * @access Private
 * @headers { Authorization: Bearer <token> }
 */
router.post('/logout', authMiddleware, AuthController.logout);

/**
 * @route GET /api/auth/validate
 * @description Valida se o token é válido
 * @access Private
 * @headers { Authorization: Bearer <token> }
 */
router.get('/validate', authMiddleware, AuthController.validateToken);

/**
 * @route POST /api/auth/refresh
 * @description Valida se o token é válido, caso seja e esteja próximo a expirar, ele irá recriar
 * @access Public
 * @headers { Authorization: Bearer <token> }
 */
router.post('/refresh', AuthController.refreshToken);

/**
 * @route GET /api/auth/profile
 * @description Obtém informações do usuário autenticado
 * @access Private
 * @headers { Authorization: Bearer <token> }
 */
router.get('/profile', authMiddleware, (req, res) => {
  const user = (req as any).user;
  res.json({
    success: true,
    data: {
      externalUserId: user.externalUserId,
      externalDatabase: user.externalDatabase
    },
    message: 'Perfil obtido com sucesso'
  });
});

export default router;