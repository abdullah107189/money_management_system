import { Router } from 'express';
import accountRoutes from './account.routes';
import analyticsRoutes from './analytics.routes';
import authRoutes from './auth.routes';
import categoryRoutes from './category.routes';
import personRoutes from './person.routes';
import recurringRoutes from './recurring.routes';
import transactionRoutes from './transaction.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/accounts', accountRoutes);
router.use('/categories', categoryRoutes);
router.use('/transactions', transactionRoutes);
router.use('/people', personRoutes);
router.use('/recurring', recurringRoutes);
router.use('/analytics', analyticsRoutes);

export default router;

