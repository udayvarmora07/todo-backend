import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AppDataSource } from './config/database';
import authRoutes from './routes/authRoutes';
import todoRoutes from './routes/todoRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize database and start server
const startServer = async () => {
  try {
    await AppDataSource.initialize();
    console.log('✅ Database connected successfully');

    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
      console.log(`📝 API Documentation:`);
      console.log(`   - POST /api/auth/register - Register new user`);
      console.log(`   - POST /api/auth/login - Login user`);
      console.log(`   - GET /api/auth/profile - Get user profile`);
      console.log(`   - GET /api/todos - List todos (with filters)`);
      console.log(`   - GET /api/todos/stats - Get todo statistics`);
      console.log(`   - GET /api/todos/:id - Get single todo`);
      console.log(`   - POST /api/todos - Create todo`);
      console.log(`   - PUT /api/todos/:id - Update todo`);
      console.log(`   - DELETE /api/todos/:id - Delete todo`);
    });
  } catch (error) {
    console.error('❌ Error starting server:', error);
    process.exit(1);
  }
};

startServer();
