import 'dotenv/config'

import pool from './db/index.js';
import redis from './db/redis.js';

import start from './api/index.js';

await redis.connect()
console.log('Redis connected')


// pool.query('SELECT NOW()', (err, res) => {
//     if(err) {
//       console.error('Error connecting to the database', err.stack);
//     } else {
//       console.log('Connected to the database:', res.rows);
//       // databaseCheck();
//     }
// });

start();