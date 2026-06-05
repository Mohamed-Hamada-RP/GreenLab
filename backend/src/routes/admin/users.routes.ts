import { Router } from 'express';
import * as usersController from '../../controllers/users.controller';

const router = Router();

router.get('/', usersController.list);
router.post('/', usersController.create);
router.put('/:id', usersController.update);
router.delete('/:id', usersController.remove);

export default router;
