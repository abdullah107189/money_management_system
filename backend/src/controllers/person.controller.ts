import { Request, Response } from 'express';
import * as personService from '../services/person.service';
import { asyncHandler } from '../utils/asyncHandler';

export const listPeople = asyncHandler(async (req: Request, res: Response) => {
  const people = await personService.listPeople(req.userId!);
  res.status(200).json({
    success: true,
    data: people,
  });
});

export const createPerson = asyncHandler(
  async (req: Request, res: Response) => {
    const person = await personService.createPerson(req.userId!, req.body);
    res.status(201).json({
      success: true,
      data: person,
    });
  }
);

export const updatePerson = asyncHandler(
  async (req: Request, res: Response) => {
    const person = await personService.updatePerson(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: person,
    });
  }
);

export const deletePerson = asyncHandler(
  async (req: Request, res: Response) => {
    await personService.deletePerson(req.userId!, req.params.id);
    res.status(200).json({
      success: true,
      message: 'Person deleted successfully',
    });
  }
);

export const getPersonLedger = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await personService.getPersonLedger(
      req.userId!,
      req.params.id
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const settlePerson = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await personService.settlePerson(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

export const offsetPersonDebt = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await personService.offsetPersonDebt(
      req.userId!,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

