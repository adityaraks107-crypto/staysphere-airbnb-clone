const app = require('./app');
const config = require('./config/env');
const { connectDatabase } = require('./config/database');
require('./models');

async function startServer() {
  try {
    await connectDatabase({
      sync: true,
      alter: config.nodeEnv === 'development' && config.database.dialect === 'postgres',
    });
    console.log('Database connected and models synchronized.');

    const server = app.listen(config.port, () => {
      console.log(`Server running in ${config.nodeEnv} mode on http://localhost:${config.port}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing HTTP server...`);
      server.close(() => {
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
