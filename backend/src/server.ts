import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { initDatabase } from './config/database';
import { authMiddleware } from './middleware/auth.middleware';
import { requireRole } from './middleware/role.middleware';

import authRoutes from './routes/auth.routes';
import usersRoutes from './routes/admin/users.routes';
import labsRoutes from './routes/admin/labs.routes';
import sectionsRoutes from './routes/admin/sections.routes';
import staffAdminRoutes from './routes/admin/staff.routes';
import staffMeRoutes from './routes/staff/me.routes';

initDatabase();

const app = express();
const port = Number(process.env.PORT ?? 5076);
const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:4200';

app.use(
  cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'greenlab-backend' });
});

app.use('/api/auth', authRoutes);

app.use('/api/staff/me', authMiddleware, requireRole('Teacher', 'TeacherAssistant'), staffMeRoutes);

app.use('/api/admin/users', authMiddleware, requireRole('Admin'), usersRoutes);
app.use('/api/admin/labs', authMiddleware, requireRole('Admin'), labsRoutes);
app.use('/api/admin/sections', authMiddleware, requireRole('Admin'), sectionsRoutes);
app.use('/api/admin/staff-assignments', authMiddleware, requireRole('Admin'), staffAdminRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.listen(port, () => {
  console.log(`GreenLab API listening on http://localhost:${port}`);
});
