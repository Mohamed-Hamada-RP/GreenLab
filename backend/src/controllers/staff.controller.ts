import { Request, Response } from 'express';
import * as staffService from '../services/staff.service';
import * as labsService from '../services/labs.service';
import { CreateStaffAssignmentRequest } from '../types';

export function list(_req: Request, res: Response): void {
  res.json(staffService.listStaffAssignments());
}

export function create(req: Request, res: Response): void {
  try {
    const body = req.body as CreateStaffAssignmentRequest;
    if (!body.staffEmail?.trim() || !body.labId) {
      res.status(400).json({ message: 'staffEmail and labId are required' });
      return;
    }
    const row = staffService.createStaffAssignment(body);
    res.status(201).json(row);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Create failed';
    const status = msg.includes('not found') ? 404 : 400;
    res.status(status).json({ message: msg });
  }
}

export function currentLabs(req: Request, res: Response): void {
  if (!req.user) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
  res.json(labsService.getCurrentLabsForUser(req.user.userId));
}
