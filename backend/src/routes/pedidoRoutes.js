import { Router } from 'express';
import { cambiarEstado, crear, listar, listarPendientes } from '../controllers/pedidoController.js';

const router = Router();

router.get('/', listar);
router.post('/', crear);
// Las rutas fijas como /pendientes van antes de las que usan /:id.
router.get('/pendientes', listarPendientes);
router.patch('/:id/estado', cambiarEstado);

export default router;
