import { Router } from 'express';
import * as analyticsController from '../controllers/analytics.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { analyticsSummaryQuerySchema } from '../validators/analytics.validator';

const router = Router();

router.use(authenticate);

router.get(
  '/summary',
  validate({ query: analyticsSummaryQuerySchema }),
  analyticsController.getSummary
);

export default router;

