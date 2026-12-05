import 'dotenv/config';

import app from './src/app.js';
import connectDB from './src/config/database.js';

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`🚀 API running on http://localhost:${PORT}`);
      console.log(`❤️ Health check: http://localhost:${PORT}/health`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use.`);
        console.error('Close the other SmartTravel backend process, or set a different PORT in backend/.env and update the frontend API port to match.');
      } else {
        console.error('❌ HTTP server error:', err.message);
      }
      process.exitCode = 1;
    });

  } catch (err) {
    console.error('❌ Server start failed:', err.message);
    process.exit(1);
  }
};

start();