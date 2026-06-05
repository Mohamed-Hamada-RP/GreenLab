import { Request, Response } from 'express';
import * as labsService from '../services/labs.service';
import * as overrideService from '../services/override.service';
import { CreateLabRequest } from '../types';

export function overview(_req: Request, res: Response): void {
  res.json(labsService.getLabsOverview());
}

export function list(_req: Request, res: Response): void {
  res.json(labsService.listLabs());
}

export function getById(req: Request, res: Response): void {
  const id = Number(req.params.id);
  const lab = labsService.getLabById(id);
  if (!lab) {
    res.status(404).json({ message: 'Lab not found' });
    return;
  }
  res.json(lab);
}

export function create(req: Request, res: Response): void {
  const body = req.body as CreateLabRequest;
  if (!body.name?.trim()) {
    res.status(400).json({ message: 'Lab name is required' });
    return;
  }
  const lab = labsService.createLab(body);
  res.status(201).json(lab);
}

export function getDevices(req: Request, res: Response): void {
  const labId = Number(req.params.labId);
  const lab = labsService.getLabById(labId);
  if (!lab) {
    res.status(404).json({ message: 'Lab not found' });
    return;
  }
  res.json(labsService.getLabDevices(labId));
}

function controlLight(on: boolean) {
  return (req: Request, res: Response): void => {
    const labId = Number(req.query.LabId);
    const deviceId = Number(req.query.DeviceId ?? 1);
    if (Number.isNaN(labId)) {
      res.status(400).json({ message: 'LabId query parameter is required' });
      return;
    }
    const lab = labsService.getLabById(labId);
    if (!lab) {
      res.status(404).json({ message: 'Lab not found' });
      return;
    }
    overrideService.setForceLight(labId, on);
    res.json({
      success: true,
      message: `Light turned ${on ? 'on' : 'off'} for lab ${labId} (device ${deviceId})`,
    });
  };
}

function controlFan(on: boolean) {
  return (req: Request, res: Response): void => {
    const labId = Number(req.query.LabId);
    const deviceId = Number(req.query.DeviceId ?? 1);
    if (Number.isNaN(labId)) {
      res.status(400).json({ message: 'LabId query parameter is required' });
      return;
    }
    const lab = labsService.getLabById(labId);
    if (!lab) {
      res.status(404).json({ message: 'Lab not found' });
      return;
    }
    overrideService.setForceFan(labId, on);
    res.json({
      success: true,
      message: `Fan turned ${on ? 'on' : 'off'} for lab ${labId} (device ${deviceId})`,
    });
  };
}

export const lightOn = controlLight(true);
export const lightOff = controlLight(false);
export const fanOn = controlFan(true);
export const fanOff = controlFan(false);
