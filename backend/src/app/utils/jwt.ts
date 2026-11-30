import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';

export const generateToken = (
  payload: JwtPayload,
  secretCode: string,
  expiresIn: string
): string => {
  return jwt.sign(payload, secretCode, { expiresIn } as SignOptions);
};

export const verifyToken = (
  token: string,
  secretCode: string
): JwtPayload => {
  return jwt.verify(token, secretCode) as JwtPayload;
};
