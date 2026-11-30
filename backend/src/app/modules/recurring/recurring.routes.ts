import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { idParamSchema } from '../user/user.validation';
import { RecurringController } from './recurring.controller';
import {
  createRecurringSchema,
  updateRecurringSchema,
} from './recurring.validation';

const router = Router();

router.use(checkAuth(ROLE.user, ROLE.admin));

router.get('/', RecurringController.listRecurringPlans);
router.post(
  '/',
  validateRequest({ body: createRecurringSchema }),
  RecurringController.createRecurringPlan
);
router.post('/process-due', RecurringController.processDueRecurringPlans);
router.put(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateRecurringSchema }),
  RecurringController.updateRecurringPlan
);
router.patch(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateRecurringSchema }),
  RecurringController.updateRecurringPlan
);
router.patch(
  '/:id/toggle',
  validateRequest({ params: idParamSchema }),
  RecurringController.toggleRecurringPlan
);
router.delete(
  '/:id',
  validateRequest({ params: idParamSchema }),
  RecurringController.deleteRecurringPlan
);

export const RecurringRoutes = router;
