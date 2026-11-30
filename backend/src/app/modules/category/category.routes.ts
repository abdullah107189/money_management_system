import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { idParamSchema } from '../user/user.validation';
import { CategoryController } from './category.controller';
import {
  categoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from './category.validation';

const router = Router();

router.use(checkAuth(ROLE.user, ROLE.admin));

router.get(
  '/',
  validateRequest({ query: categoryQuerySchema }),
  CategoryController.listCategories
);
router.post(
  '/',
  validateRequest({ body: createCategorySchema }),
  CategoryController.createCategory
);
router.put(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateCategorySchema }),
  CategoryController.updateCategory
);
router.patch(
  '/:id',
  validateRequest({ params: idParamSchema, body: updateCategorySchema }),
  CategoryController.updateCategory
);
router.delete(
  '/:id',
  validateRequest({ params: idParamSchema }),
  CategoryController.deleteCategory
);

export const CategoryRoutes = router;
