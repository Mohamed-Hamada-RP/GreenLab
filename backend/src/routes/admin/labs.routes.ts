import { Router } from 'express';
import * as labsController from '../../controllers/labs.controller';
import * as sectionsController from '../../controllers/sections.controller';

const router = Router();

router.get('/overview', labsController.overview);
router.get('/', labsController.list);
router.post('/', labsController.create);

router.post('/light/on', labsController.lightOn);
router.post('/light/off', labsController.lightOff);
router.post('/fan/on', labsController.fanOn);
router.post('/fan/off', labsController.fanOff);

router.get('/:labId/devices', labsController.getDevices);
router.post('/:labId/sections', sectionsController.addToLab);
router.get('/:id', labsController.getById);

export default router;
