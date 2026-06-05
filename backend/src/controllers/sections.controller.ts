import { Request, Response } from 'express';
import * as sectionsService from '../services/sections.service';
import { LabSectionSlot } from '../types';

export function list(_req: Request, res: Response): void {
  res.json(sectionsService.listSections());
}

export function addToLab(req: Request, res: Response): void {
  const labId = Number(req.params.labId);
  const body = req.body as { sections?: LabSectionSlot[] };
  if (!Array.isArray(body.sections) || body.sections.length === 0) {
    res.status(400).json({ message: 'sections array is required' });
    return;
  }
  try {
    sectionsService.addSections(labId, body.sections);
    res.status(201).send('Sections created');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to add sections';
    res.status(msg === 'Lab not found' ? 404 : 400).json({ message: msg });
  }
}
