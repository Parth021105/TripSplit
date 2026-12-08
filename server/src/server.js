import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import Expense from './models/Expense.js';

const startServer = async () => {
  await connectDB();
  await Expense.syncIndexes();

  app.listen(env.port, () => {
    console.log(
      `TripSplit server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
    );
  });
};

startServer();
