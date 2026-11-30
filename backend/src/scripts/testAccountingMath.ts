import assert from 'node:assert/strict';
import {
  accumulateAccountDeltas,
  computeTransactionEffects,
} from '../app/modules/transaction/accounting.engine';

const roundTwo = (val: number): number => Math.round(val * 100) / 100;

const runAccountingTests = () => {
  const exp = computeTransactionEffects({
    txType: 'expense',
    amount: 78.75,
    feeAmount: 1.25,
    accountId: 'acc1',
  });
  assert.equal(exp.accountDelta, -80);
  assert.equal(exp.personDelta, 0);

  const inc = computeTransactionEffects({
    txType: 'income',
    amount: 1000,
    feeAmount: 15,
    accountId: 'acc1',
  });
  assert.equal(inc.accountDelta, 985);

  const tr = computeTransactionEffects({
    txType: 'transfer',
    amount: 500,
    feeAmount: 10,
    accountId: 'acc1',
    toAccountId: 'acc2',
  });
  assert.equal(tr.accountDelta, -510);
  assert.equal(tr.toAccountDelta, 500);

  const lendTx = computeTransactionEffects({
    txType: 'lend',
    amount: 80,
    feeAmount: 0,
    accountId: 'acc1',
    personId: 'p1',
  });
  assert.equal(lendTx.accountDelta, -80);
  assert.equal(lendTx.personDelta, 80);

  const verbalBaki = computeTransactionEffects({
    txType: 'baki_give',
    amount: 20.67,
    feeAmount: 0,
    personId: 'p1',
  });
  assert.equal(verbalBaki.accountDelta, 0);
  assert.equal(verbalBaki.personDelta, 20.67);

  const repayIn = computeTransactionEffects({
    txType: 'repayment_in',
    amount: 20.67,
    feeAmount: 0,
    accountId: 'acc1',
    personId: 'p1',
  });
  assert.equal(repayIn.accountDelta, 20.67);
  assert.equal(repayIn.personDelta, -20.67);

  const floatPair = computeTransactionEffects({
    txType: 'expense',
    amount: 0.1 + 0.2,
    feeAmount: 0,
    accountId: 'acc1',
  });
  assert.equal(floatPair.accountDelta, -0.3);

  const rollbackDeltas = accumulateAccountDeltas([
    { effects: exp, multiplier: -1 },
    { effects: exp, multiplier: 1 },
  ]);
  assert.equal(rollbackDeltas.get('acc1'), 0);

  const billTotal = 155;
  const part1 = roundTwo((billTotal / 15) * 10);
  const part2 = roundTwo((billTotal / 15) * 2);
  const part3 = roundTwo(billTotal - part1 - part2);
  assert.equal(roundTwo(part1 + part2 + part3), 155);

  const allocEffect = computeTransactionEffects({
    txType: 'expense_allocation',
    amount: 103.33,
    feeAmount: 0,
  });
  assert.equal(allocEffect.accountDelta, 0);
  assert.equal(allocEffect.personDelta, 0);

  console.log('ALL ACCOUNTING MATH TESTS PASSED (10/10 assertions)');
};

runAccountingTests();
