import { Response } from 'express';
import { LessThan } from 'typeorm';
import { AppDataSource } from '../config/database';
import { Todo } from '../entities/Todo';
import { AuthRequest } from '../middleware/auth';
import { validateCreateTodo, validateUpdateTodo } from '../utils/validators';
import { CreateTodoDTO, UpdateTodoDTO, TodoFilters, TodoStats } from '../types';

const todoRepository = AppDataSource.getRepository(Todo);

// Get all todos with filtering, sorting, and pagination
export const getTodos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const {
      status,
      priority,
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      page = 1,
      limit = 10,
    } = req.query as unknown as TodoFilters;

    const queryBuilder = todoRepository
      .createQueryBuilder('todo')
      .where('todo.userId = :userId', { userId: req.user.userId });

    // Apply filters
    if (status) {
      queryBuilder.andWhere('todo.status = :status', { status });
    }

    if (priority) {
      queryBuilder.andWhere('todo.priority = :priority', { priority });
    }

    if (category) {
      queryBuilder.andWhere('todo.category = :category', { category });
    }

    if (search) {
      queryBuilder.andWhere(
        '(todo.title LIKE :search OR todo.description LIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Apply sorting
    const validSortFields = ['title', 'dueDate', 'priority', 'createdAt', 'status'];
    const sortField = validSortFields.includes(sortBy as string) ? sortBy : 'createdAt';
    const order = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    // Special handling for priority sorting
    if (sortField === 'priority') {
      queryBuilder.addSelect(
        `CASE 
          WHEN todo.priority = 'high' THEN 1 
          WHEN todo.priority = 'medium' THEN 2 
          ELSE 3 
        END`,
        'priority_order'
      );
      queryBuilder.orderBy('priority_order', order);
    } else {
      queryBuilder.orderBy(`todo.${sortField}`, order);
    }

    // Apply pagination
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));

    queryBuilder.skip((pageNum - 1) * limitNum).take(limitNum);

    const [todos, total] = await queryBuilder.getManyAndCount();

    res.json({
      todos,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get todos error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get todo statistics
export const getTodoStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const userId = req.user.userId;

    const [total, pending, inProgress, completed, highPriority, overdue] =
      await Promise.all([
        todoRepository.count({ where: { userId } }),
        todoRepository.count({ where: { userId, status: 'pending' } }),
        todoRepository.count({ where: { userId, status: 'in_progress' } }),
        todoRepository.count({ where: { userId, status: 'completed' } }),
        todoRepository.count({ where: { userId, priority: 'high' } }),
        todoRepository.count({
          where: [
            {
              userId,
              status: 'pending',
              dueDate: LessThan(new Date()),
            },
            {
              userId,
              status: 'in_progress',
              dueDate: LessThan(new Date()),
            },
          ],
        }),
      ]);

    const stats: TodoStats = {
      total,
      pending,
      inProgress,
      completed,
      overdue,
      highPriority,
    };

    res.json({ stats });
  } catch (error) {
    console.error('Get todo stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get single todo
export const getTodoById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const todo = await todoRepository.findOne({
      where: { id, userId: req.user.userId },
    });

    if (!todo) {
      res.status(404).json({ message: 'Todo not found' });
      return;
    }

    res.json({ todo });
  } catch (error) {
    console.error('Get todo by id error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Create todo
export const createTodo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const data: CreateTodoDTO = req.body;

    // Validate input
    const validationError = validateCreateTodo(data);
    if (validationError) {
      res.status(400).json({ message: validationError });
      return;
    }

    const todo = todoRepository.create({
      title: data.title.trim(),
      description: data.description?.trim() || null,
      status: data.status || 'pending',
      priority: data.priority || 'medium',
      category: data.category?.trim() || null,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      userId: req.user.userId,
    });

    await todoRepository.save(todo);

    res.status(201).json({
      message: 'Todo created successfully',
      todo,
    });
  } catch (error) {
    console.error('Create todo error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Update todo
export const updateTodo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { id } = req.params;
    const data: UpdateTodoDTO = req.body;

    // Validate input
    const validationError = validateUpdateTodo(data);
    if (validationError) {
      res.status(400).json({ message: validationError });
      return;
    }

    const todo = await todoRepository.findOne({
      where: { id, userId: req.user.userId },
    });

    if (!todo) {
      res.status(404).json({ message: 'Todo not found' });
      return;
    }

    // Update fields
    if (data.title !== undefined) todo.title = data.title.trim();
    if (data.description !== undefined) todo.description = data.description?.trim() || null;
    if (data.status !== undefined) todo.status = data.status;
    if (data.priority !== undefined) todo.priority = data.priority;
    if (data.category !== undefined) todo.category = data.category?.trim() || null;
    if (data.dueDate !== undefined) {
      todo.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    }

    await todoRepository.save(todo);

    res.json({
      message: 'Todo updated successfully',
      todo,
    });
  } catch (error) {
    console.error('Update todo error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Delete todo
export const deleteTodo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const todo = await todoRepository.findOne({
      where: { id, userId: req.user.userId },
    });

    if (!todo) {
      res.status(404).json({ message: 'Todo not found' });
      return;
    }

    await todoRepository.remove(todo);

    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    console.error('Delete todo error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get unique categories for the user
export const getCategories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const categories = await todoRepository
      .createQueryBuilder('todo')
      .select('DISTINCT todo.category', 'category')
      .where('todo.userId = :userId', { userId: req.user.userId })
      .andWhere('todo.category IS NOT NULL')
      .andWhere('todo.category != :empty', { empty: '' })
      .getRawMany();

    res.json({
      categories: categories.map((c) => c.category).filter(Boolean),
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
