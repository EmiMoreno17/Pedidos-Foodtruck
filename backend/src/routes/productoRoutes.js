import { Router } from 'express';
import { cambiarPrecio, crear, listar } from '../controllers/productoController.js';

const router = Router();

router.get('/', listar);
router.post('/', crear);
router.patch('/:id', cambiarPrecio);

export default router;
