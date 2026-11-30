import { Person } from '../models/Person';
import { Transaction } from '../models/Transaction';
import { AppError } from '../utils/AppError';
import { createTransaction } from './transaction.service';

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

export const listPeople = async (userId: string) => {
  return Person.find({ userId }).sort({ name: 1 });
};

export const createPerson = async (
  userId: string,
  input: CreatePersonInput
) => {
  return Person.create({
    userId,
    name: input.name,
    phone: input.phone,
    note: input.note,
    netBalance: 0,
  });
};

export const updatePerson = async (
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
    throw new AppError('Person not found', 404);
  }
  return person;
};

export const deletePerson = async (userId: string, personId: string) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError('Person not found', 404);
  }

  const txCount = await Transaction.countDocuments({ userId, personId });
  if (txCount > 0) {
    throw new AppError(
      'Cannot delete person with existing ledger transactions',
      400
    );
  }

  await Person.deleteOne({ _id: personId, userId });
};

export const getPersonLedger = async (userId: string, personId: string) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError('Person not found', 404);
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

export const settlePerson = async (
  userId: string,
  personId: string,
  input: SettlePersonInput
) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError('Person not found', 404);
  }

  if (person.netBalance === 0) {
    throw new AppError('Person balance is already settled', 400);
  }

  const settleAmount = input.amount ?? Math.abs(person.netBalance);
  const txType = person.netBalance > 0 ? 'repayment_in' : 'repayment_out';

  const transaction = await createTransaction(userId, {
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

export const offsetPersonDebt = async (
  userId: string,
  personId: string,
  input: DebtOffsetInput
) => {
  const person = await Person.findOne({ _id: personId, userId });
  if (!person) {
    throw new AppError('Person not found', 404);
  }

  if (input.counterpartyPersonId) {
    if (input.counterpartyPersonId === personId) {
      throw new AppError(
        'Counterparty person must be different for mutual debt offset',
        400
      );
    }

    const counterparty = await Person.findOne({
      _id: input.counterpartyPersonId,
      userId,
    });
    if (!counterparty) {
      throw new AppError('Counterparty person not found', 404);
    }

    const primaryDirection = input.direction ?? 'reduce_receivable';
    const counterDirection =
      primaryDirection === 'reduce_receivable'
        ? 'reduce_payable'
        : 'reduce_receivable';

    const primaryTx = await createTransaction(userId, {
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

    const counterTx = await createTransaction(userId, {
      txType: 'debt_offset',
      amount: input.amount,
      personId: counterparty._id.toString(),
      parentTxId: primaryTx?._id.toString(),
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

  const transaction = await createTransaction(userId, {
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

