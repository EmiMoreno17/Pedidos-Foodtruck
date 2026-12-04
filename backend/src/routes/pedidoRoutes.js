import { Router } from 'express';
import { crear, listar } from '../controllers/pedidoController.js';

const router = Router();

router.get('/', listar);
router.post('/', crear);

export default router;
