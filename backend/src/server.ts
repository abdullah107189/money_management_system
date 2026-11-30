import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  await connectDB();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`Server listening on ${env.baseUrl} (port ${env.port})`);
  });
};

startServer().catch((error: unknown) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
