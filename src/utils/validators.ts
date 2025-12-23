import { CreateTodoDTO, UpdateTodoDTO, LoginDTO, RegisterDTO } from '../types';

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): string | null => {
  if (password.length < 6) {
    return 'Password must be at least 6 characters long';
  }
  return null;
};

export const validateRegister = (data: RegisterDTO): string | null => {
  if (!data.email || !validateEmail(data.email)) {
    return 'Valid email is required';
  }
  if (!data.password) {
    return 'Password is required';
  }
  const passwordError = validatePassword(data.password);
  if (passwordError) {
    return passwordError;
  }
  if (!data.name || data.name.trim().length < 2) {
    return 'Name must be at least 2 characters long';
  }
  return null;
};

export const validateLogin = (data: LoginDTO): string | null => {
  if (!data.email || !validateEmail(data.email)) {
    return 'Valid email is required';
  }
  if (!data.password) {
    return 'Password is required';
  }
  return null;
};

export const validateCreateTodo = (data: CreateTodoDTO): string | null => {
  if (!data.title || data.title.trim().length === 0) {
    return 'Title is required';
  }
  if (data.title.length > 200) {
    return 'Title must be less than 200 characters';
  }
  if (data.status && !['pending', 'in_progress', 'completed'].includes(data.status)) {
    return 'Invalid status value';
  }
  if (data.priority && !['low', 'medium', 'high'].includes(data.priority)) {
    return 'Invalid priority value';
  }
  if (data.dueDate && isNaN(Date.parse(data.dueDate))) {
    return 'Invalid due date format';
  }
  return null;
};

export const validateUpdateTodo = (data: UpdateTodoDTO): string | null => {
  if (data.title !== undefined && data.title.trim().length === 0) {
    return 'Title cannot be empty';
  }
  if (data.title && data.title.length > 200) {
    return 'Title must be less than 200 characters';
  }
  if (data.status && !['pending', 'in_progress', 'completed'].includes(data.status)) {
    return 'Invalid status value';
  }
  if (data.priority && !['low', 'medium', 'high'].includes(data.priority)) {
    return 'Invalid priority value';
  }
  if (data.dueDate && isNaN(Date.parse(data.dueDate))) {
    return 'Invalid due date format';
  }
  return null;
};
