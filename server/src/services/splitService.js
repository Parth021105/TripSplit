import ApiError from '../utils/ApiError.js';

/**
 * Distributes integer remainder paise fairly using Largest Remainder (Hamilton) method
 * so the sum of integer shares always equals totalPaise exactly.
 * @param {number} totalPaise
 * @param {Array<{ participantId: string, splitValue: number, exactRaw: number }>} items
 * @returns {Array<{ participantId: string, sharePaise: number, splitValue: number }>}
 */
function distributeByLargestRemainder(totalPaise, items) {
  const floored = items.map((item, idx) => {
    const base = Math.floor(item.exactRaw);
    return {
      idx,
      participantId: item.participantId,
      splitValue: item.splitValue,
      sharePaise: base,
      fraction: item.exactRaw - base,
    };
  });

  const currentSum = floored.reduce((acc, item) => acc + item.sharePaise, 0);
  let remainder = totalPaise - currentSum;

  // Sort indices by largest fractional remainder, breaking ties deterministically by original order
  const sortedForRemainder = [...floored].sort((a, b) => {
    if (Math.abs(b.fraction - a.fraction) > 1e-9) {
      return b.fraction - a.fraction;
    }
    return a.idx - b.idx;
  });

  for (let i = 0; i < remainder; i += 1) {
    sortedForRemainder[i % sortedForRemainder.length].sharePaise += 1;
  }

  return floored.map(({ participantId, sharePaise, splitValue }) => ({
    participantId,
    sharePaise,
    splitValue,
  }));
}

/**
 * Validates payers and ensures sum(payers.amountPaise) === totalAmountPaise.
 * @param {number} totalAmountPaise
 * @param {Array<{ participantId: string, amountPaise: number }>} payers
 * @param {Set<string>} validParticipantIds
 */
export function validatePayers(totalAmountPaise, payers, validParticipantIds) {
  if (!Number.isInteger(totalAmountPaise) || totalAmountPaise <= 0) {
    throw new ApiError(400, 'Expense amount must be a positive integer in paise.');
  }
  if (!Array.isArray(payers) || payers.length === 0) {
    throw new ApiError(400, 'At least one payer is required.');
  }

  const mergedByParticipant = new Map();
  let sumPaid = 0;

  for (const payer of payers) {
    const pid = String(payer.participantId || '');
    if (!validParticipantIds.has(pid)) {
      throw new ApiError(400, 'All payers must be participants of this trip.');
    }
    const amt = Number(payer.amountPaise);
    if (!Number.isInteger(amt) || amt <= 0) {
      throw new ApiError(400, 'Each payer amount must be greater than zero.');
    }
    sumPaid += amt;
    mergedByParticipant.set(pid, (mergedByParticipant.get(pid) || 0) + amt);
  }

  if (sumPaid !== totalAmountPaise) {
    throw new ApiError(
      400,
      `Total paid (${sumPaid} paise) must equal expense amount (${totalAmountPaise} paise).`
    );
  }

  return Array.from(mergedByParticipant.entries()).map(([participantId, amountPaise]) => ({
    participantId,
    amountPaise,
  }));
}

/**
 * Computes exact integer-paise expense splits for equal, unequal, percentage, and shares modes.
 * @param {Object} params
 * @param {number} params.amountPaise
 * @param {'equal'|'unequal'|'percentage'|'shares'} params.splitType
 * @param {Array<{ participantId: string, value?: number }>} params.participants
 * @param {Set<string>} params.validParticipantIds
 * @returns {Array<{ participantId: string, sharePaise: number, splitValue: number }>}
 */
export function computeExpenseSplits({
  amountPaise,
  splitType,
  participants,
  validParticipantIds,
}) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    throw new ApiError(400, 'Expense amount must be a positive integer in paise.');
  }
  if (!['equal', 'unequal', 'percentage', 'shares'].includes(splitType)) {
    throw new ApiError(400, `Unsupported split type: ${splitType}`);
  }
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new ApiError(400, 'Select at least one participant for the expense split.');
  }

  const seen = new Set();
  for (const item of participants) {
    const pid = String(item.participantId || '');
    if (!validParticipantIds.has(pid)) {
      throw new ApiError(400, 'All split participants must belong to this trip.');
    }
    if (seen.has(pid)) {
      throw new ApiError(400, 'Duplicate participant in expense split.');
    }
    seen.add(pid);
  }

  let computed = [];

  if (splitType === 'equal') {
    const count = participants.length;
    const base = Math.floor(amountPaise / count);
    const remainder = amountPaise % count;
    computed = participants.map((item, idx) => {
      const sharePaise = base + (idx < remainder ? 1 : 0);
      return {
        participantId: String(item.participantId),
        sharePaise,
        splitValue: sharePaise,
      };
    });
  } else if (splitType === 'unequal') {
    let total = 0;
    computed = participants.map((item) => {
      const sharePaise = Number(item.value);
      if (!Number.isInteger(sharePaise) || sharePaise < 0) {
        throw new ApiError(400, 'Unequal split amounts must be non-negative integers (paise).');
      }
      total += sharePaise;
      return {
        participantId: String(item.participantId),
        sharePaise,
        splitValue: sharePaise,
      };
    });
    if (total !== amountPaise) {
      throw new ApiError(
        400,
        `Unequal split sum (${total} paise) must equal expense amount (${amountPaise} paise).`
      );
    }
  } else if (splitType === 'percentage') {
    let totalPct = 0;
    const rawItems = participants.map((item) => {
      const pct = Number(item.value);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        throw new ApiError(400, 'Percentages must be between 0 and 100.');
      }
      totalPct += pct;
      return {
        participantId: String(item.participantId),
        splitValue: pct,
        exactRaw: (amountPaise * pct) / 100,
      };
    });
    if (Math.abs(totalPct - 100) > 0.05) {
      throw new ApiError(400, `Percentages must add up to 100% (currently ${totalPct.toFixed(2)}%).`);
    }
    computed = distributeByLargestRemainder(amountPaise, rawItems);
  } else if (splitType === 'shares') {
    let totalShares = 0;
    const rawItems = participants.map((item) => {
      const weight = Number(item.value);
      if (!Number.isFinite(weight) || weight < 0) {
        throw new ApiError(400, 'Share weights must be zero or positive numbers.');
      }
      totalShares += weight;
      return {
        participantId: String(item.participantId),
        splitValue: weight,
        exactRaw: 0,
      };
    });
    if (totalShares <= 0) {
      throw new ApiError(400, 'Total shares must be greater than zero.');
    }
    for (const item of rawItems) {
      item.exactRaw = (amountPaise * item.splitValue) / totalShares;
    }
    computed = distributeByLargestRemainder(amountPaise, rawItems);
  }

  const finalSum = computed.reduce((acc, row) => acc + row.sharePaise, 0);
  if (finalSum !== amountPaise) {
    throw new ApiError(500, 'Split rounding invariant failed.');
  }

  return computed;
}

