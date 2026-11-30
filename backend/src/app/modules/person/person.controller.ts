import { Request, Response } from 'express';
import httpStatus from 'http-status-codes';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { PersonServices } from './person.service';

const listPeople = catchAsync(async (req: Request, res: Response) => {
  const people = await PersonServices.listPeople(req.user.userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'People fetched successfully',
    data: people,
  });
});

const createPerson = catchAsync(async (req: Request, res: Response) => {
  const person = await PersonServices.createPerson(req.user.userId, req.body);
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Person created successfully',
    data: person,
  });
});

const updatePerson = catchAsync(async (req: Request, res: Response) => {
  const person = await PersonServices.updatePerson(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Person updated successfully',
    data: person,
  });
});

const deletePerson = catchAsync(async (req: Request, res: Response) => {
  await PersonServices.deletePerson(req.user.userId, req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Person deleted successfully',
    data: null,
  });
});

const getPersonLedger = catchAsync(async (req: Request, res: Response) => {
  const result = await PersonServices.getPersonLedger(
    req.user.userId,
    req.params.id
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Person ledger fetched successfully',
    data: result,
  });
});

const settlePerson = catchAsync(async (req: Request, res: Response) => {
  const result = await PersonServices.settlePerson(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Settlement recorded successfully',
    data: result,
  });
});

const offsetPersonDebt = catchAsync(async (req: Request, res: Response) => {
  const result = await PersonServices.offsetPersonDebt(
    req.user.userId,
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Debt offset applied successfully',
    data: result,
  });
});

export const PersonController = {
  listPeople,
  createPerson,
  updatePerson,
  deletePerson,
  getPersonLedger,
  settlePerson,
  offsetPersonDebt,
};
