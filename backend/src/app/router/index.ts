import { Router } from 'express';
import { AccountRoutes } from '../modules/account/account.routes';
import { AnalyticsRoutes } from '../modules/analytics/analytics.routes';
import { AuthRoutes } from '../modules/auth/auth.routes';
import { CategoryRoutes } from '../modules/category/category.routes';
import { PersonRoutes } from '../modules/person/person.routes';
import { RecurringRoutes } from '../modules/recurring/recurring.routes';
import { TransactionRoutes } from '../modules/transaction/transaction.routes';
import { UserRoutes } from '../modules/user/user.routes';

export const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

const moduleRoutes = [
  {
    path: '/auth',
    route: AuthRoutes,
  },
  {
    path: '/user',
    route: UserRoutes,
  },
  {
    path: '/accounts',
    route: AccountRoutes,
  },
  {
    path: '/categories',
    route: CategoryRoutes,
  },
  {
    path: '/transactions',
    route: TransactionRoutes,
  },
  {
    path: '/people',
    route: PersonRoutes,
  },
  {
    path: '/recurring',
    route: RecurringRoutes,
  },
  {
    path: '/analytics',
    route: AnalyticsRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
