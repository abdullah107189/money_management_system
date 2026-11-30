import httpStatus from 'http-status-codes';
import AppError from '../../errorHelpers/AppError';
import Transaction from '../transaction/transaction.model';
import { TransactionServices } from '../transaction/transaction.service';
import Person from './person.model';

interface CreatePersonInput {
  name: string;
  phone?: string;
  note?: string;
}

interface UpdatePersonInput {
  name?: string;
  phone?: string;
  note?: string;
}

interface SettlePersonInput {
  accountId: string;
  amount?: number;
  feeAmount?: number;
  note?: string;
  txDate?: Date;
}

interface DebtOffsetInput {
  amount: number;
  counterpartyPersonId?: string;
  direction?: 'reduce_receivable' | 'reduce_payable';
  note?: string;
  txDate?: Date;
}

const listPeople = async (userId: string) => {
  return Person.find({ userId }).sort({ name: 1 });
};

const createPerson = async (userId: string, input: CreatePersonInput) => {
  return Person.create({
    userId,
    name: input.name,
    phone: input.phone,
    note: input.note,
    netBalance: 0,
  });
};

const updatePerson = async (
  userId: string,
  personId: string,
  input: UpdatePersonInput
) => {
  const person = await Person.findOneAndUpdate(
    { _id: personId, userId },
    { $set: input },
    { new: true, runValidators: true }
  );
  if (!person) {
    throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
  }
  return person;
};

const deletePerson = async (userId: string, personId: string) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
  }

  const txCount = await Transaction.countDocuments({ userId, personId });
  if (txCount > 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Cannot delete person with existing ledger transactions'
    );
  }

  await Person.deleteOne({ _id: personId, userId });
};

const getPersonLedger = async (userId: string, personId: string) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
  }

  const transactions = await Transaction.find({ userId, personId })
    .populate('accountId', 'name type color currency')
    .populate('categoryId', 'name type icon color')
    .sort({ txDate: -1, createdAt: -1 });

  return {
    person,
    transactions,
  };
};

const settlePerson = async (
  userId: string,
  personId: string,
  input: SettlePersonInput
) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
  }

  if (person.netBalance === 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'Person balance is already settled'
    );
  }

  const settleAmount = input.amount ?? Math.abs(person.netBalance);
  const txType = person.netBalance > 0 ? 'repayment_in' : 'repayment_out';

  const transaction = await TransactionServices.createTransaction(userId, {
    txType,
    amount: settleAmount,
    feeAmount: input.feeAmount ?? 0,
    accountId: input.accountId,
    personId: person._id.toString(),
    note: input.note ?? `Settlement with ${person.name}`,
    txDate: input.txDate ?? new Date(),
  });

  const updatedPerson = await Person.findById(person._id);
  return {
    person: updatedPerson,
    transaction,
  };
};

const offsetPersonDebt = async (
  userId: string,
  personId: string,
  input: DebtOffsetInput
) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
  }

  if (input.counterpartyPersonId) {
    if (input.counterpartyPersonId === personId) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Counterparty person must be different for mutual debt offset'
      );
    }

    const counterparty = await Person.findOne({
      _id: input.counterpartyPersonId,
      userId,
    });
    if (!counterparty) {
      throw new AppError(httpStatus.NOT_FOUND, 'Counterparty person not found');
    }

    const primaryDirection = input.direction ?? 'reduce_receivable';
    const counterDirection =
      primaryDirection === 'reduce_receivable'
        ? 'reduce_payable'
        : 'reduce_receivable';

    const primaryTx = await TransactionServices.createTransaction(userId, {
      txType: 'debt_offset',
      amount: input.amount,
      personId: person._id.toString(),
      note:
        input.note ??
        `Mutual debt offset between ${person.name} and ${counterparty.name}`,
      txDate: input.txDate ?? new Date(),
      direction: primaryDirection,
      paymentDetails: {
        method: 'mutual_debt_offset',
        extraMeta: {
          direction: primaryDirection,
          counterpartyPersonId: counterparty._id.toString(),
        },
      },
    });

    const counterTx = await TransactionServices.createTransaction(userId, {
      txType: 'debt_offset',
      amount: input.amount,
      personId: counterparty._id.toString(),
      parentTxId: primaryTx?._id?.toString(),
      note:
        input.note ??
        `Mutual debt offset between ${person.name} and ${counterparty.name}`,
      txDate: input.txDate ?? new Date(),
      direction: counterDirection,
      paymentDetails: {
        method: 'mutual_debt_offset',
        extraMeta: {
          direction: counterDirection,
          counterpartyPersonId: person._id.toString(),
        },
      },
    });

    const [updatedPerson, updatedCounterparty] = await Promise.all([
      Person.findById(person._id),
      Person.findById(counterparty._id),
    ]);

    return {
      person: updatedPerson,
      counterparty: updatedCounterparty,
      transactions: [primaryTx, counterTx],
    };
  }

  const resolvedDirection =
    input.direction ??
    (person.netBalance < 0 ? 'reduce_payable' : 'reduce_receivable');

  const transaction = await TransactionServices.createTransaction(userId, {
    txType: 'debt_offset',
    amount: input.amount,
    personId: person._id.toString(),
    note: input.note ?? `Debt offset for ${person.name}`,
    txDate: input.txDate ?? new Date(),
    direction: resolvedDirection,
    paymentDetails: {
      method: 'debt_offset',
      extraMeta: {
        direction: resolvedDirection,
      },
    },
  });

  const updatedPerson = await Person.findById(person._id);
  return {
    person: updatedPerson,
    transactions: [transaction],
  };
};

export const PersonServices = {
  listPeople,
  createPerson,
  updatePerson,
  deletePerson,
  getPersonLedger,
  settlePerson,
  offsetPersonDebt,
};
