import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { connectDB } from './config/db';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import apiV1Routes from './routes';

const app = express();

const corsOptions: cors.CorsOptions = {
  origin:
    env.corsOrigin === '*'
      ? '*'
      : env.corsOrigin.split(',').map((origin) => origin.trim()),
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok', baseUrl: env.baseUrl });
});

app.get('/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok', baseUrl: env.baseUrl });
});

const ensureDbConnected = async (
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
};

app.use('/api/v1', ensureDbConnected, apiV1Routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
