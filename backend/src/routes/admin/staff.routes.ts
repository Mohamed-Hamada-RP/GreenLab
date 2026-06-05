import { Router } from 'express';
import * as staffController from '../../controllers/staff.controller';

const router = Router();

router.get('/', staffController.list);
router.post('/', staffController.create);

export default router;
