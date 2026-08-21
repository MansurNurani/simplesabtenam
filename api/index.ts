import express from 'express';
import { apiRouter } from '../server/api.ts';

const app = express();

app.use(express.json());

// Handle both /api/names and /names (in case of rewrite)
app.use('/api', apiRouter);
app.use(apiRouter);

export default app;
