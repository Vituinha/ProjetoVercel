import { Router } from 'express';
import { LogController } from '../controllers/logController';

const router = Router();

/**
 * @route POST /api/logs/create
 * @description Insere um novo log na tabela.
 * @access Public
 * @header {idInstalacao: numeric}
 * @body { Level: numeric, Aplication: string, user: string }
 */
router.post('/create', LogController.create);

/**
 * @route PUT /api/logs/update
 * @description Altera o log já existente na tabela.
 * @access Public
 * @body { Begin: string, EndResult: numeric, EndMessage: string }
 */
router.put('/update', LogController.update);

/**
 * @route POST /api/logs/get
 * @description Pega as informações dos logs na tabela.
 * @access Public
 * @body { idLogs: numeric, DateTime: string, Level: numeric, Aplication: string, user: string, EndResult: numeric }
 */
router.post ('/get', LogController.get);

/**
 * @route POST /api/logs/history/post
 * @description Insere um novo log de histórico na tabela de history ligada aos logs.
 * @access Public
 * @body { idLogs: numeric, message: string }
 */
router.post('/history/post', LogController.insertHistory);

/**
 * @route POST /api/logs/getHistory
 * @description Pega todo o histórico de execução do log.
 * @access Public
 * @body { idLogs: numeric }
 */
router.post('/history/get', LogController.getHistory);

export default router;