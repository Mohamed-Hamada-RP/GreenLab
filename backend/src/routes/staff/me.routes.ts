import { Router } from 'express';
import * as staffController from '../../controllers/staff.controller';

const router = Router();

router.get('/current-labs', staffController.currentLabs);

export default router;
