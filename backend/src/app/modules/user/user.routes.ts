import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { UserController } from './user.controller';
import { ROLE } from './user.interface';
import {
  idParamSchema,
  toggleBlockUserSchema,
  updateProfileSchema,
  updateUserRoleSchema,
} from './user.validation';

const router = Router();

router.get(
  '/me',
  checkAuth(ROLE.user, ROLE.admin),
  UserController.getMe
);
router.patch(
  '/me',
  checkAuth(ROLE.user, ROLE.admin),
  validateRequest({ body: updateProfileSchema }),
  UserController.updateMe
);
router.get('/', checkAuth(ROLE.admin), UserController.listAllUsers);
router.patch(
  '/:id/role',
  checkAuth(ROLE.admin),
  validateRequest({ params: idParamSchema, body: updateUserRoleSchema }),
  UserController.updateUserRole
);
router.patch(
  '/:id/block',
  checkAuth(ROLE.admin),
  validateRequest({ params: idParamSchema, body: toggleBlockUserSchema }),
  UserController.setUserBlocked
);

export const UserRoutes = router;
