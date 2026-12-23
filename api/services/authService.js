import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import pool from '../../db/index.js';
import { userService } from './userService.js';

class AuthService {
    checkInitData(initData) {
        const botToken = process.env.TELEGRAM_BOT_TOKEN;

        if (!botToken || !initData) {
            return null;
        }

        const params = new URLSearchParams(initData);
        const hash = params.get('hash');
        params.delete('hash');

        const dataCheckString = [...params.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, value]) => `${key}=${value}`)
            .join('\n');

        const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
        const calculatedHash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');

        if (calculatedHash !== hash) {
            return null;
        }

        const authDate = Number(params.get('auth_date'));
        const age = Math.floor(Date.now() / 1000) - authDate;

        if (!authDate || age > 60 * 60 * 24) {
            return null;
        }

        const userRaw = params.get('user');

        if (!userRaw) {
            return null;
        }

        return JSON.parse(userRaw);
    }

    hashToken(token) {
        return crypto.createHash('sha256').update(token).digest('hex');
    }

    createAccessToken(user) {
        return jwt.sign(
            { id: user.id, telegram_id: String(user.telegram_id) },
            process.env.JWT_ACCESS_SECRET,
            { expiresIn: '1h' },
        );
    }

    async createRefreshToken(userId) {
        const refreshToken = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        await pool.query(
            'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
            [userId],
        );

        await pool.query(
            'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
            [userId, this.hashToken(refreshToken), expiresAt],
        );

        return refreshToken;
    }

    publicUser(user) {
        return {
            id: user.id,
            telegram_id: String(user.telegram_id),
            username: user.username,
            first_name: user.first_name,
            last_name: user.last_name,
            language_code: user.language_code,
            photo_url: user.photo_url,
            is_premium: user.is_premium,
        };
    }

    async signIn(initData) {
        const telegramUser = this.checkInitData(initData);

        if (!telegramUser?.id) {
            const error = new Error('Неверные данные Telegram');
            error.status = 401;
            throw error;
        }

        const profile = {
            telegram_id: telegramUser.id,
            username: telegramUser.username || null,
            first_name: telegramUser.first_name || null,
            last_name: telegramUser.last_name || null,
            language_code: telegramUser.language_code || null,
            photo_url: telegramUser.photo_url || null,
            is_premium: Boolean(telegramUser.is_premium),
        };

        let user = await userService.findByTelegramId(profile.telegram_id);

        if (!user) {
            user = await userService.create(profile);
        } else {
            user = await userService.update(user.id, profile);
        }

        return {
            accessToken: this.createAccessToken(user),
            refreshToken: await this.createRefreshToken(user.id),
            user: this.publicUser(user),
        };
    }

    async refresh(refreshToken) {
        if (!refreshToken) {
            const error = new Error('Нет refresh-токена');
            error.status = 401;
            throw error;
        }

        const result = await pool.query(
            `SELECT * FROM refresh_tokens
             WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
            [this.hashToken(refreshToken)],
        );

        const saved = result.rows[0];

        if (!saved) {
            const error = new Error('Refresh-токен недействителен');
            error.status = 401;
            throw error;
        }

        const user = await userService.findById(saved.user_id);

        if (!user) {
            const error = new Error('Пользователь не найден');
            error.status = 401;
            throw error;
        }

        return {
            accessToken: this.createAccessToken(user),
            refreshToken: await this.createRefreshToken(user.id),
            user: this.publicUser(user),
        };
    }

    async getUserByAccessToken(accessToken) {
        try {
            const payload = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
            const user = await userService.findById(payload.id);

            if (!user) {
                const error = new Error('Пользователь не найден');
                error.status = 401;
                throw error;
            }

            return this.publicUser(user);
        } catch (error) {
            if (error.status) throw error;

            const authError = new Error('Нужна авторизация');
            authError.status = 401;
            throw authError;
        }
    }
}

const authService = new AuthService();

export { AuthService, authService };
