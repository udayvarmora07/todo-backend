import { Router } from 'express';
import {
  getTodos,
  getTodoStats,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  getCategories,
} from '../controllers/todoController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// All routes are protected
router.use(authMiddleware);

// Todo routes
router.get('/', getTodos);
router.get('/stats', getTodoStats);
router.get('/categories', getCategories);
router.get('/:id', getTodoById);
router.post('/', createTodo);
router.put('/:id', updateTodo);
router.delete('/:id', deleteTodo);

export default router;
