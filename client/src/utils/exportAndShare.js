import { formatCurrency } from './currency';

/**
 * Generates a standard UPI deep link for one-tap payment on mobile devices.
 */
export function buildUpiPaymentLink({ upiId, payeeName, amountPaise, tripName }) {
  if (!upiId) return null;
  const amountRupees = (amountPaise / 100).toFixed(2);
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName || 'TripSplit Friend',
    am: amountRupees,
    cu: 'INR',
    tn: `TripSplit: ${tripName || 'Trip Settlement'}`,
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Formats a clean WhatsApp summary of the trip's simplified settlement plan.
 */
export function buildWhatsAppShareUrl({ trip, suggestedPlan = [] }) {
  const cur = trip?.currency || 'INR';
  const lines = [
    `*${trip?.name || 'TripSplit'} — Settlement Summary*`,
    `Total Trip Spend: ${formatCurrency(trip?.totalExpensePaise || 0, cur)}`,
    '',
  ];

  if (suggestedPlan.length === 0) {
    lines.push('All balances are settled! Everyone is at ₹0.');
  } else {
    lines.push('*Who Pays Whom:*');
    suggestedPlan.forEach((t, idx) => {
      lines.push(
        `${idx + 1}. ${t.fromName} -> ${t.toName}: ${formatCurrency(t.amountPaise, cur)}`
      );
    });
  }

  lines.push('', 'Generated via TripSplit');
  return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * Downloads an Excel-compatible CSV export of all trip expenses and balances.
 */
export function exportTripToCsv({ trip, expenses = [], balances = [] }) {
  const cur = trip?.currency || 'INR';
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = [
    ['Trip Name', trip?.name || '', 'Destination', trip?.destination || ''],
    ['Currency', cur, 'Total Expenses', (trip?.totalExpensePaise || 0) / 100],
    [],
    ['EXPENSES'],
    ['Date', 'Title', 'Category', 'Amount', 'Split Type', 'Paid By', 'Participants Involved', 'Notes'],
  ];

  for (const exp of expenses) {
    const dateStr = new Date(exp.expenseDate).toLocaleDateString('en-IN');
    const paidByStr = (exp.payers || [])
      .map((p) => `${p.name} (${(p.amountPaise / 100).toFixed(2)})`)
      .join('; ');
    const splitStr = (exp.splits || [])
      .map((s) => `${s.name}: ${(s.sharePaise / 100).toFixed(2)}`)
      .join('; ');

    rows.push([
      dateStr,
      exp.title,
      exp.category,
      (exp.amountPaise / 100).toFixed(2),
      exp.splitType,
      paidByStr,
      splitStr,
      exp.notes || '',
    ]);
  }

  rows.push([], ['PARTICIPANT BALANCES']);
  rows.push(['Name', 'Paid', 'Share', 'Settlements Paid', 'Settlements Received', 'Net Balance']);
  for (const b of balances) {
    rows.push([
      b.name,
      (b.totalPaidPaise / 100).toFixed(2),
      (b.totalSharePaise / 100).toFixed(2),
      (b.settlementsPaidPaise / 100).toFixed(2),
      (b.settlementsReceivedPaise / 100).toFixed(2),
      (b.netBalancePaise / 100).toFixed(2),
    ]);
  }

  const csvContent = '\uFEFF' + rows.map((r) => r.map(escape).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(trip?.name || 'tripsplit').replace(/\s+/g, '_').toLowerCase()}_report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Opens a clean printable view so the user can save a formatted PDF trip report.
 */
export function printTripPdfReport({ trip, expenses = [], balances = [], suggestedPlan = [] }) {
  const cur = trip?.currency || 'INR';
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) return;

  const expenseRows = expenses
    .map(
      (e) => `
      <tr>
        <td>${new Date(e.expenseDate).toLocaleDateString('en-IN')}</td>
        <td>${e.title}</td>
        <td>${e.category}</td>
        <td>${(e.payers || []).map((p) => p.name).join(', ')}</td>
        <td style="text-align:right">${formatCurrency(e.amountPaise, cur)}</td>
      </tr>`
    )
    .join('');

  const balanceRows = balances
    .map(
      (b) => `
      <tr>
        <td>${b.name}</td>
        <td style="text-align:right">${formatCurrency(b.totalPaidPaise, cur)}</td>
        <td style="text-align:right">${formatCurrency(b.totalSharePaise, cur)}</td>
        <td style="text-align:right;font-weight:bold;color:${
          b.netBalancePaise >= 0 ? '#059669' : '#e11d48'
        }">${formatCurrency(b.netBalancePaise, cur)}</td>
      </tr>`
    )
    .join('');

  const settlementRows =
    suggestedPlan.length === 0
      ? '<p>All balances are settled.</p>'
      : `<ul>${suggestedPlan
          .map(
            (s) =>
              `<li><strong>${s.fromName}</strong> &rarr; Pay <strong>${s.toName}</strong>: <strong>${formatCurrency(
                s.amountPaise,
                cur
              )}</strong></li>`
          )
          .join('')}</ul>`;

  printWindow.document.write(`<!doctype html>
<html>
<head>
  <title>${trip?.name || 'TripSplit'} Report</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 32px; }
    h1 { margin: 0 0 4px; }
    .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; }
    h2 { font-size: 16px; margin-top: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px; text-align: left; }
    th { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>${trip?.name || 'TripSplit'} — Expense Report</h1>
  <div class="meta">${trip?.destination || ''} · Total Spend: ${formatCurrency(
    trip?.totalExpensePaise || 0,
    cur
  )} · ${expenses.length} Expenses</div>

  <h2>Participant Balances</h2>
  <table>
    <thead><tr><th>Member</th><th style="text-align:right">Paid</th><th style="text-align:right">Share</th><th style="text-align:right">Net Balance</th></tr></thead>
    <tbody>${balanceRows}</tbody>
  </table>

  <h2>Simplified Settlement Plan</h2>
  ${settlementRows}

  <h2>Expense History</h2>
  <table>
    <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Paid By</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${expenseRows}</tbody>
  </table>
</body>
</html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

