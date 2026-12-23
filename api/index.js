
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import esimRouter from './routes/esim.js';
import authRouter from './routes/auth.js';
// import errorMiddleware from '../api/middleware/errorMiddleware.js';

// import authRouter from './routes/authRouter.js';
// import parserRouter from './routes/parserRouter.js';
// import aiRouter from './routes/aiRouter.js';

function start() {
    const app = express();
    const port = process.env.PORT || 3001;

    app.use(cors({
        origin: [process.env.CLIENT_URL, process.env.CLIENT_URL_2].filter(Boolean),
    }));
    app.use(express.json());
    app.use(cookieParser());

    app.use('/api/v1/esim', esimRouter);
    app.use('/api/v1/auth', authRouter);

    app.use((error, req, res, next) => {
        const status = error.status || 500;
        return res.status(status).json({ success: false, message: error.message });
    });

    app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
}

export default start;