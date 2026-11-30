import dotenv from 'dotenv';

dotenv.config();

const parsePort = (value: string | undefined): number => {
  if (!value) {
    return 5000;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 5000;
};

const parseSaltRounds = (value: string | undefined): number => {
  if (!value) {
    return 10;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 6 && parsed <= 14 ? parsed : 10;
};

const jwtSecret =
  process.env.JWT_SECRET ?? 'dev_jwt_secret_change_in_production';
const jwtRefreshSecret =
  process.env.JWT_REFRESH_SECRET ?? `${jwtSecret}_refresh`;

export const envVars = {
  port: parsePort(process.env.PORT),
  node_env: process.env.NODE_ENV ?? 'development',
  mongo_uri: process.env.MONGO_URI ?? '',
  jwt_secret: jwtSecret,
  jwt_expires: process.env.JWT_EXPIRES ?? process.env.JWT_EXPIRES_IN ?? '1d',
  jwt_refresh_secret: jwtRefreshSecret,
  jwt_refresh_expires: process.env.JWT_REFRESH_EXPIRES ?? '30d',
  bcrypt_salt_round: parseSaltRounds(process.env.BCRYPT_SALT_ROUND),
  base_url: (process.env.BASE_URL ?? 'http://localhost:5000').replace(
    /\/+$/,
    ''
  ),
  cors_origin: process.env.CORS_ORIGIN ?? '*',
};
