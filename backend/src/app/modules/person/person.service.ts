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

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureUniquePersonProfile = async (
  userId: string,
  profile: { name: string; phone?: string; note?: string },
  excludeId?: string
): Promise<void> => {
  const trimmedName = profile.name.trim();
  const trimmedPhone = profile.phone?.trim() || undefined;
  const trimmedNote = profile.note?.trim() || undefined;

  if (trimmedPhone) {
    const phoneQuery: Record<string, unknown> = {
      userId,
      phone: trimmedPhone,
    };
    if (excludeId) {
      phoneQuery._id = { $ne: excludeId };
    }
    const existingPhone = await Person.findOne(phoneQuery);
    if (existingPhone) {
      throw new AppError(
        httpStatus.CONFLICT,
        `Phone number ${trimmedPhone} is already assigned to ${existingPhone.name}`
      );
    }
  }

  const sameNameQuery: Record<string, unknown> = {
    userId,
    name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i'),
  };
  if (excludeId) {
    sameNameQuery._id = { $ne: excludeId };
  }
  const sameNamePeople = await Person.find(sameNameQuery);
  if (sameNamePeople.length === 0) {
    return;
  }

  for (const existing of sameNamePeople) {
    const existingPhone = existing.phone?.trim() || undefined;
    const existingNote = existing.note?.trim() || undefined;

    if (!trimmedPhone && !trimmedNote) {
      throw new AppError(
        httpStatus.CONFLICT,
        `${existing.name} already exists. Add a unique phone number or note to tell them apart.`
      );
    }

    if (
      (trimmedPhone || '') === (existingPhone || '') &&
      (trimmedNote || '') === (existingNote || '')
    ) {
      throw new AppError(
        httpStatus.CONFLICT,
        `A contact named ${existing.name} with the same phone/note already exists.`
      );
    }
  }
};

const listPeople = async (userId: string) => {
  return Person.find({ userId }).sort({ name: 1 });
};

const createPerson = async (userId: string, input: CreatePersonInput) => {
  const cleanName = input.name.trim();
  const cleanPhone = input.phone?.trim() || undefined;
  const cleanNote = input.note?.trim() || undefined;

  await ensureUniquePersonProfile(userId, {
    name: cleanName,
    phone: cleanPhone,
    note: cleanNote,
  });

  return Person.create({
    userId,
    name: cleanName,
    phone: cleanPhone,
    note: cleanNote,
    netBalance: 0,
  });
};

const updatePerson = async (
  userId: string,
  personId: string,
  input: UpdatePersonInput
) => {
  const existing = await Person.findOne({ _id: personId, userId });
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, 'Person not found');
  }

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  const nextPhone =
    input.phone !== undefined ? input.phone.trim() || undefined : existing.phone;
  const nextNote =
    input.note !== undefined ? input.note.trim() || undefined : existing.note;

  await ensureUniquePersonProfile(
    userId,
    { name: nextName, phone: nextPhone, note: nextNote },
    personId
  );

  const person = await Person.findOneAndUpdate(
    { _id: personId, userId },
    {
      $set: {
        name: nextName,
        phone: nextPhone,
        note: nextNote,
      },
    },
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
