import { Router } from 'express';
import * as sectionsController from '../../controllers/sections.controller';

const router = Router();

router.get('/', sectionsController.list);

export default router;
