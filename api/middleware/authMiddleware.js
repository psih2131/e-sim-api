import { authService } from '../services/authService.js';

async function authMiddleware(req, res, next) {
    try {
        const header = req.headers.authorization || '';
        const accessToken = header.startsWith('Bearer ') ? header.slice(7) : '';

        req.user = await authService.getUserByAccessToken(accessToken);
        next();
    } catch (error) {
        next(error);
    }
}

export default authMiddleware;
