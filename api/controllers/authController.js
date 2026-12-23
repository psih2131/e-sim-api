import { authService } from '../services/authService.js';

class AuthController {
    async signIn(req, res, next) {
        try {
            const data = await authService.signIn(req.body.initData);
            return res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    }

    async refresh(req, res, next) {
        try {
            const data = await authService.refresh(req.body.refreshToken);
            return res.status(200).json({ success: true, data });
        } catch (error) {
            next(error);
        }
    }

    async me(req, res, next) {
        try {
            return res.status(200).json({ success: true, data: req.user });
        } catch (error) {
            next(error);
        }
    }
}

const authController = new AuthController();

export { AuthController, authController };
