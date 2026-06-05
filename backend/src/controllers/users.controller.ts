import { Request, Response } from 'express';
import * as usersService from '../services/users.service';
import { CreateUserRequest, UpdateUserRequest } from '../types';

export function list(req: Request, res: Response): void {
  res.json(usersService.listUsers());
}

export function create(req: Request, res: Response): void {
  try {
    const body = req.body as CreateUserRequest;
    if (!body.email?.trim() || !body.fullName?.trim() || !body.password) {
      res.status(400).json({ message: 'Missing required fields' });
      return;
    }
    const user = usersService.createUser(body);
    res.status(201).json(user);
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    if (e.code === 'SQLITE_CONSTRAINT_UNIQUE' || e.message?.includes('UNIQUE')) {
      res.status(409).json({ message: 'Email already exists' });
      return;
    }
    const msg = err instanceof Error ? err.message : 'Create failed';
    res.status(400).json({ message: msg });
  }
}

export function update(req: Request, res: Response): void {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ message: 'Invalid user id' });
    return;
  }
  try {
    const user = usersService.updateUser(id, req.body as UpdateUserRequest);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    res.json(user);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Update failed';
    res.status(400).json({ message: msg });
  }
}

export function remove(req: Request, res: Response): void {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) {
    res.status(400).json({ message: 'Invalid user id' });
    return;
  }
  const ok = usersService.deleteUser(id);
  if (!ok) {
    res.status(404).json({ message: 'User not found' });
    return;
  }
  res.status(204).send();
}
