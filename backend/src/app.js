import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import healthRoutes from './routes/health.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import projectRoutes from './routes/project.routes.js';
import addProjectMemberRoutes from './routes/team/addMember.routes.js';
import updateProjectMemberRoleRoutes from './routes/team/updateMemberRole.routes.js';
import removeProjectMemberRoutes from './routes/team/removeMember.routes.js';
import ticketRoutes from './routes/ticket.routes.js';
import commentRoutes from './routes/comment.routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects', addProjectMemberRoutes);
app.use('/api/projects', updateProjectMemberRoleRoutes);
app.use('/api/projects', removeProjectMemberRoutes);
app.use('/api/projects', ticketRoutes);
app.use('/api/projects', commentRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
