import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const port = process.env.PORT || 5000;
const app = createApp();

connectDB()
  .then(() => {
    app.listen(port, () => {
      console.log(`Watcher API listening on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
