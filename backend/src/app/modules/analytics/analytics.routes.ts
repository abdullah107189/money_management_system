import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { AnalyticsController } from './analytics.controller';
import { analyticsSummaryQuerySchema } from './analytics.validation';

const router = Router();

router.use(checkAuth(ROLE.user, ROLE.admin));

router.get(
  '/summary',
  validateRequest({ query: analyticsSummaryQuerySchema }),
  AnalyticsController.getSummary
);

export const AnalyticsRoutes = router;
