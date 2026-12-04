import { Router } from 'express';
import { cambiarEstado, crear, listar } from '../controllers/pedidoController.js';

const router = Router();

router.get('/', listar);
router.post('/', crear);
router.patch('/:id/estado', cambiarEstado);

export default router;
