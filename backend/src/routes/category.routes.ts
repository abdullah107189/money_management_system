import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import {
  categoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator';
import { idParamSchema } from '../validators/common';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate({ query: categoryQuerySchema }),
  categoryController.listCategories
);
router.post(
  '/',
  validate({ body: createCategorySchema }),
  categoryController.createCategory
);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateCategorySchema }),
  categoryController.updateCategory
);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateCategorySchema }),
  categoryController.updateCategory
);
router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  categoryController.deleteCategory
);

export default router;

