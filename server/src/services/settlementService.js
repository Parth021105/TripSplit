/**
 * Smart Min-Cash-Flow Debt Settlement Algorithm.
 * Minimizes the number of transactions needed to settle all group balances to zero.
 */

/**
 * @param {Array<{
 *   participantId: string,
 *   name: string,
 *   upiId?: string,
 *   avatarColor?: string,
 *   netBalancePaise: number
 * }>} participantBalances
 * @returns {Array<{
 *   fromParticipantId: string,
 *   fromName: string,
 *   fromAvatarColor: string,
 *   toParticipantId: string,
 *   toName: string,
 *   toUpiId: string,
 *   toAvatarColor: string,
 *   amountPaise: number
 * }>}
 */
export function computeMinCashFlowPlan(participantBalances = []) {
  const creditors = [];
  const debtors = [];

  for (const p of participantBalances) {
    if (p.netBalancePaise > 0) {
      creditors.push({
        participantId: p.participantId,
        name: p.name,
        upiId: p.upiId || '',
        avatarColor: p.avatarColor || '#4F46E5',
        remaining: p.netBalancePaise,
      });
    } else if (p.netBalancePaise < 0) {
      debtors.push({
        participantId: p.participantId,
        name: p.name,
        avatarColor: p.avatarColor || '#4F46E5',
        remaining: Math.abs(p.netBalancePaise),
      });
    }
  }

  const transfers = [];

  while (creditors.length > 0 && debtors.length > 0) {
    // Always pick largest creditor and largest debtor
    creditors.sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
    debtors.sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));

    const creditor = creditors[0];
    const debtor = debtors[0];
    const transferAmount = Math.min(creditor.remaining, debtor.remaining);

    if (transferAmount <= 0) break;

    transfers.push({
      fromParticipantId: debtor.participantId,
      fromName: debtor.name,
      fromAvatarColor: debtor.avatarColor,
      toParticipantId: creditor.participantId,
      toName: creditor.name,
      toUpiId: creditor.upiId,
      toAvatarColor: creditor.avatarColor,
      amountPaise: transferAmount,
    });

    creditor.remaining -= transferAmount;
    debtor.remaining -= transferAmount;

    if (creditor.remaining === 0) creditors.shift();
    if (debtor.remaining === 0) debtors.shift();
  }

  return transfers;
}

