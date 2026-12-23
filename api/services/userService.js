import pool from '../../db/index.js';

class UserService {
    async findByTelegramId(telegramId) {
        const result = await pool.query(
            'SELECT * FROM users WHERE telegram_id = $1',
            [telegramId],
        );

        return result.rows[0] || null;
    }

    async findById(id) {
        const result = await pool.query(
            'SELECT * FROM users WHERE id = $1',
            [id],
        );

        return result.rows[0] || null;
    }

    async create(user) {
        const result = await pool.query(
            `INSERT INTO users (telegram_id, username, first_name, last_name, language_code, photo_url, is_premium)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                user.telegram_id,
                user.username,
                user.first_name,
                user.last_name,
                user.language_code,
                user.photo_url,
                user.is_premium,
            ],
        );

        return result.rows[0];
    }

    async update(id, user) {
        const result = await pool.query(
            `UPDATE users
             SET username = $2,
                 first_name = $3,
                 last_name = $4,
                 language_code = $5,
                 photo_url = $6,
                 is_premium = $7,
                 updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [
                id,
                user.username,
                user.first_name,
                user.last_name,
                user.language_code,
                user.photo_url,
                user.is_premium,
            ],
        );

        return result.rows[0];
    }
}

const userService = new UserService();

export { UserService, userService };
