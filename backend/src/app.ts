import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { connectDB } from './app/config/db';
import { envVars } from './app/config/env';
import { globalErrorHandler } from './app/middlewares/globalErrorHandler';
import { notFound } from './app/middlewares/notFound';
import router from './app/router';

const app = express();

const corsOptions: cors.CorsOptions = {
  origin:
    envVars.cors_origin === '*'
      ? true
      : envVars.cors_origin.split(',').map((origin) => origin.trim()),
  credentials: true,
};

app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    baseUrl: envVars.base_url,
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    baseUrl: envVars.base_url,
  });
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

app.use('/api/v1', ensureDbConnected, router);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
