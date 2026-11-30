import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { idParamSchema } from '../user/user.validation';
import { TransactionController } from './transaction.controller';
import {
  allocateFromExpenseSchema,
  createTransactionSchema,
  listTransactionsQuerySchema,
  updateTransactionSchema,
} from './transaction.validation';

const router = Router();

router.use(checkAuth(ROLE.user, ROLE.admin));

router.get(
  '/',
  validateRequest({ query: listTransactionsQuerySchema }),
  TransactionController.listTransactions
);
router.post(
  '/',
  validateRequest({ body: createTransactionSchema }),
  TransactionController.createTransaction
);
router.get(
  '/:id',
  validateRequest({ params: idParamSchema }),
  TransactionController.getTransaction
);
router.put(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateTransactionSchema }),
  TransactionController.updateTransaction
);
router.patch(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateTransactionSchema }),
  TransactionController.updateTransaction
);
router.delete(
  '/:id',
  validateRequest({ params: idParamSchema }),
  TransactionController.deleteTransaction
);
router.post(
  '/:id/allocations',
  validateRequest({ params: idParamSchema, body: allocateFromExpenseSchema }),
  TransactionController.allocateFromExpense
);

export const TransactionRoutes = router;
