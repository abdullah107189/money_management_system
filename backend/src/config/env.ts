import dotenv from 'dotenv';

dotenv.config();

const parsePort = (value: string | undefined): number => {
  if (!value) {
    return 5000;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 5000;
};

export const env = {
  port: parsePort(process.env.PORT),
  mongoUri: process.env.MONGO_URI ?? '',
  jwtSecret: process.env.JWT_SECRET ?? 'dev_jwt_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '30d',
  baseUrl: (process.env.BASE_URL ?? 'http://localhost:5000').replace(/\/+$/, ''),
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
};
