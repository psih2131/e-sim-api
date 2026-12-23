/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
    pgm.createTable('users', {
        id: 'id',
        telegram_id: { type: 'bigint', notNull: true, unique: true },
        username: { type: 'text' },
        first_name: { type: 'text' },
        last_name: { type: 'text' },
        language_code: { type: 'text' },
        photo_url: { type: 'text' },
        is_premium: { type: 'boolean', notNull: true, default: false },
        created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
        updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    });

    pgm.createTable('refresh_tokens', {
        id: 'id',
        user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'cascade' },
        token_hash: { type: 'text', notNull: true, unique: true },
        expires_at: { type: 'timestamptz', notNull: true },
        created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
        revoked_at: { type: 'timestamptz' },
    });
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const down = (pgm) => {
    pgm.dropTable('refresh_tokens');
    pgm.dropTable('users');
};
