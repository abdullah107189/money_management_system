import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { idParamSchema } from '../user/user.validation';
import { AccountController } from './account.controller';
import {
  adjustAccountBalanceSchema,
  archiveAccountBodySchema,
  createAccountSchema,
  updateAccountSchema,
} from './account.validation';

const router = Router();

router.use(checkAuth(ROLE.user, ROLE.admin));

router.get('/', AccountController.listAccounts);
router.post(
  '/',
  validateRequest({ body: createAccountSchema }),
  AccountController.createAccount
);
router.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  AccountController.getAccount
);
router.put(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateAccountSchema }),
  AccountController.updateAccount
);
router.patch(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateAccountSchema }),
  AccountController.updateAccount
);
router.patch(
  '/:id/archive',
  validateRequest({ params: idParamSchema, body: archiveAccountBodySchema }),
  AccountController.archiveAccount
);
router.post(
  '/:id/adjust',
  validateRequest({ params: idParamSchema, body: adjustAccountBalanceSchema }),
  AccountController.adjustBalance
);
router.delete(
  '/:id',
  validateRequest({ params: idParamSchema }),
  AccountController.deleteAccount
);

export const AccountRoutes = router;
