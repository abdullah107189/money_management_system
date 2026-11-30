import app from './app';
import { connectDB } from './app/config/db';
import { envVars } from './app/config/env';

const startServer = async (): Promise<void> => {
  await connectDB();
  app.listen(envVars.port, '0.0.0.0', () => {
    console.log(`Server listening on ${envVars.base_url} (port ${envVars.port})`);
  });
};

if (!process.env.VERCEL) {
  startServer().catch((error: unknown) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}

export default app;
