import { Router } from 'express';
import { checkAuth } from '../../middlewares/checkAuth';
import { validateRequest } from '../../middlewares/validationRequest';
import { ROLE } from '../user/user.interface';
import { AuthController } from './auth.controller';
import {
  changePasswordValidation,
  loginValidation,
  refreshTokenValidation,
  registerValidation,
} from './auth.validation';

const router = Router();

router.post(
  '/register',
  validateRequest({ body: registerValidation }),
  AuthController.register
);
router.post(
  '/login',
  validateRequest({ body: loginValidation }),
  AuthController.login
);
router.post(
  '/refresh-token',
  validateRequest({ body: refreshTokenValidation }),
  AuthController.refreshToken
);
router.post('/logout', AuthController.logout);
router.post(
  '/change-password',
  checkAuth(ROLE.user, ROLE.admin),
  validateRequest({ body: changePasswordValidation }),
  AuthController.changePassword
);
router.get('/me', checkAuth(ROLE.user, ROLE.admin), AuthController.me);

export const AuthRoutes = router;
