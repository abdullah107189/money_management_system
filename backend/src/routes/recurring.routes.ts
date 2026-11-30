import { Router } from 'express';
import * as recurringController from '../controllers/recurring.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../validators/common';
import {
  createRecurringSchema,
  updateRecurringSchema,
} from '../validators/recurring.validator';

const router = Router();

router.use(authenticate);

router.get('/', recurringController.listRecurringPlans);
router.post(
  '/',
  validate({ body: createRecurringSchema }),
  recurringController.createRecurringPlan
);
router.post('/process-due', recurringController.processDueRecurringPlans);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateRecurringSchema }),
  recurringController.updateRecurringPlan
);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateRecurringSchema }),
  recurringController.updateRecurringPlan
);
router.patch(
  '/:id/toggle',
  validate({ params: idParamSchema }),
  recurringController.toggleRecurringPlan
);
router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  recurringController.deleteRecurringPlan
);

export default router;

