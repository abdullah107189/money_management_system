import { Router } from 'express';
import { z } from 'zod';
import * as accountController from '../controllers/account.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
  adjustAccountBalanceSchema,
  createAccountSchema,
  updateAccountSchema,
} from '../validators/account.validator';
import { idParamSchema } from '../validators/common';

const router = Router();

const archiveBodySchema = z
  .object({
    isArchived: z.boolean().optional(),
  })
  .optional();

router.use(authenticate);

router.get('/', accountController.listAccounts);
router.post(
  '/',
  validate({ body: createAccountSchema }),
  accountController.createAccount
);
router.get(
  '/:id',
  validate({ params: idParamSchema }),
  accountController.getAccount
);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateAccountSchema }),
  accountController.updateAccount
);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateAccountSchema }),
  accountController.updateAccount
);
router.patch(
  '/:id/archive',
  validate({ params: idParamSchema, body: archiveBodySchema }),
  accountController.archiveAccount
);
router.post(
  '/:id/adjust',
  validate({ params: idParamSchema, body: adjustAccountBalanceSchema }),
  accountController.adjustBalance
);
router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  accountController.deleteAccount
);

export default router;

