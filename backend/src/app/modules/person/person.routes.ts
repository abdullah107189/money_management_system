import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { idParamSchema } from '../user/user.validation';
import { PersonController } from './person.controller';
import {
  createPersonSchema,
  debtOffsetSchema,
  settlePersonSchema,
  updatePersonSchema,
} from './person.validation';

const router = Router();

router.use(checkAuth(ROLE.user, ROLE.admin));

router.get('/', PersonController.listPeople);
router.post(
  '/',
  validateRequest({ body: createPersonSchema }),
  PersonController.createPerson
);
router.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  PersonController.getPersonLedger
);
router.get(
  '/:id/ledger',
  validateRequest({ params: idParamSchema }),
  PersonController.getPersonLedger
);
router.put(
  '/:id',
  validateRequest({ params: idParamSchema, body: updatePersonSchema }),
  PersonController.updatePerson
);
router.patch(
  '/:id',
  validateRequest({ params: idParamSchema, body: updatePersonSchema }),
  PersonController.updatePerson
);
router.delete(
  '/:id',
  validateRequest({ params: idParamSchema }),
  PersonController.deletePerson
);
router.post(
  '/:id/settle',
  validateRequest({ params: idParamSchema, body: settlePersonSchema }),
  PersonController.settlePerson
);
router.post(
  '/:id/offset',
  validateRequest({ params: idParamSchema, body: debtOffsetSchema }),
  PersonController.offsetPersonDebt
);
router.post(
  '/:id/debt-offset',
  validateRequest({ params: idParamSchema, body: debtOffsetSchema }),
  PersonController.offsetPersonDebt
);

export const PersonRoutes = router;
