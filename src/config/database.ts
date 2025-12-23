import 'reflect-metadata';
import { DataSource } from 'typeorm';
import dotenv from 'dotenv';
import { User } from '../entities/User';
import { Todo } from '../entities/Todo';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'todo_app',
  synchronize: true, // Auto-sync schema in development
  logging: process.env.NODE_ENV === 'development',
  entities: [User, Todo],
  migrations: [],
  subscribers: [],
  charset: 'utf8mb4_unicode_ci',
});
