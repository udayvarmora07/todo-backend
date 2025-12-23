import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { AuthRequest } from '../middleware/auth';
import { validateLogin, validateRegister } from '../utils/validators';
import { RegisterDTO, LoginDTO } from '../types';

const userRepository = AppDataSource.getRepository(User);

export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data: RegisterDTO = req.body;

    // Validate input
    const validationError = validateRegister(data);
    if (validationError) {
      res.status(400).json({ message: validationError });
      return;
    }

    // Check if user exists
    const existingUser = await userRepository.findOne({
      where: { email: data.email.toLowerCase() },
    });

    if (existingUser) {
      res.status(409).json({ message: 'Email already registered' });
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(data.password, 12);

    // Create user
    const user = userRepository.create({
      email: data.email.toLowerCase(),
      password: hashedPassword,
      name: data.name.trim(),
    });

    await userRepository.save(user);

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: 60 * 60 * 24 * 7 } // 7 days in seconds
    );

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data: LoginDTO = req.body;

    // Validate input
    const validationError = validateLogin(data);
    if (validationError) {
      res.status(400).json({ message: validationError });
      return;
    }

    // Find user
    const user = await userRepository.findOne({
      where: { email: data.email.toLowerCase() },
    });

    if (!user) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    // Check password
    const isValidPassword = await bcrypt.compare(data.password, user.password);
    if (!isValidPassword) {
      res.status(401).json({ message: 'Invalid email or password' });
      return;
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'default_secret',
      { expiresIn: 60 * 60 * 24 * 7 } // 7 days in seconds
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const user = await userRepository.findOne({
      where: { id: req.user.userId },
      select: ['id', 'email', 'name', 'createdAt'],
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
