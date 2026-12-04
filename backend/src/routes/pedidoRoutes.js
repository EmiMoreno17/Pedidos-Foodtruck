import { Router } from 'express';
import { crear } from '../controllers/pedidoController.js';

const router = Router();

router.post('/', crear);

export default router;
