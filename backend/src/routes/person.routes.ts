import { Router } from 'express';
import * as personController from '../controllers/person.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../validators/common';
import {
  createPersonSchema,
  debtOffsetSchema,
  settlePersonSchema,
  updatePersonSchema,
} from '../validators/person.validator';

const router = Router();

router.use(authenticate);

router.get('/', personController.listPeople);
router.post(
  '/',
  validate({ body: createPersonSchema }),
  personController.createPerson
);
router.get(
  '/:id',
  validate({ params: idParamSchema }),
  personController.getPersonLedger
);
router.get(
  '/:id/ledger',
  validate({ params: idParamSchema }),
  personController.getPersonLedger
);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updatePersonSchema }),
  personController.updatePerson
);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updatePersonSchema }),
  personController.updatePerson
);
router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  personController.deletePerson
);
router.post(
  '/:id/settle',
  validate({ params: idParamSchema, body: settlePersonSchema }),
  personController.settlePerson
);
router.post(
  '/:id/offset',
  validate({ params: idParamSchema, body: debtOffsetSchema }),
  personController.offsetPersonDebt
);
router.post(
  '/:id/debt-offset',
  validate({ params: idParamSchema, body: debtOffsetSchema }),
  personController.offsetPersonDebt
);

export default router;

