import { Router } from 'express';
import { EntitiesController } from '../controllers/entitiesController';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();

/**
 * @route POST /api/entities/create
 * @description Cria uma nova entidade passada pelo frontend
 * @access Private
 * @headers { Authorization: Bearer <token> }
 * @body { entity: T }
 */
router.post('/create', authMiddleware, EntitiesController.create);

/**
 * @route PUT /api/entities/update
 * @description Realiza um update na entidade enviada pelo ID do body
 * @access Private
 * @headers { Authorization: Bearer <token> }
 * @body { entity: T, id: number }
 */
router.put('/update', authMiddleware, EntitiesController.update);

/**
 * @route POST /api/entities/get
 * @description Traz a entidade após uma pesquisa do banco de dados tendo os filtros
 * enviados por parametro, assim como a página, quantidade por página e quantidade
 * esperada para o retorno, caso seja um retorno paginado, não deve enviar quantity.
 * @access Private
 * @headers { Authorization: Bearer <token> }
 * @body { entity: T, filters: T, page: number, quantityByPage: number, quantity: number, order: string, fields = [] string}
 */
router.post('/get', authMiddleware, EntitiesController.get);

/**
 * @route DELETE /api/entities/delete
 * @description Deleta a entidade enviada por meio de ID de envio
 * @access Private
 * @headers { Authorization: Bearer <token> }
 * @body { id: number }
 */
router.post('/delete', authMiddleware, EntitiesController.delete);

export default router;