import express from 'express';
import { authController } from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/signin', authController.signIn.bind(authController));
router.post('/refresh', authController.refresh.bind(authController));
router.get('/me', authMiddleware, authController.me.bind(authController));

export default router;
