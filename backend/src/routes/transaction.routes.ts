import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../validators/common';
import {
  createTransactionSchema,
  listTransactionsQuerySchema,
  updateTransactionSchema,
} from '../validators/transaction.validator';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: listTransactionsQuerySchema }),
  transactionController.listTransactions
);
router.post(
  '/',
  validate({ body: createTransactionSchema }),
  transactionController.createTransaction
);
router.get(
  '/:id',
  validate({ params: idParamSchema }),
  transactionController.getTransaction
);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateTransactionSchema }),
  transactionController.updateTransaction
);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateTransactionSchema }),
  transactionController.updateTransaction
);
router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  transactionController.deleteTransaction
);

export default router;

