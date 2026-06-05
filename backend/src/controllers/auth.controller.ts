import { Request, Response } from 'express';
import * as authService from '../services/auth.service';

export function login(req: Request, res: Response): void {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email?.trim() || !password) {
    res.status(400).json({ message: 'Email and password are required' });
    return;
  }

  const result = authService.login(email, password);
  if (!result) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  res.json(result);
}
