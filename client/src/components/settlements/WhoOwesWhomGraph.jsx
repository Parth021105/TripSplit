import { useState } from 'react';
import { formatCurrency } from '../../utils/currency';

/**
 * Clean SVG Who-Owes-Whom debt flow graph showing Debtors -> Creditors.
 */
export default function WhoOwesWhomGraph({ transfers = [], currency = 'INR' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (transfers.length === 0) return null;

  const debtorsMap = new Map();
  const creditorsMap = new Map();

  for (const t of transfers) {
    if (!debtorsMap.has(t.fromParticipantId)) {
      debtorsMap.set(t.fromParticipantId, {
        id: t.fromParticipantId,
        name: t.fromName,
        color: t.fromAvatarColor || '#E11D48',
        total: 0,
      });
    }
    debtorsMap.get(t.fromParticipantId).total += t.amountPaise;

    if (!creditorsMap.has(t.toParticipantId)) {
      creditorsMap.set(t.toParticipantId, {
        id: t.toParticipantId,
        name: t.toName,
        color: t.toAvatarColor || '#059669',
        total: 0,
      });
    }
    creditorsMap.get(t.toParticipantId).total += t.amountPaise;
  }

  const debtors = Array.from(debtorsMap.values());
  const creditors = Array.from(creditorsMap.values());
  const maxNodes = Math.max(debtors.length, creditors.length);
  const rowHeight = 68;
  const svgHeight = Math.max(180, maxNodes * rowHeight + 48);
  const svgWidth = 680;

  const debtorPositions = new Map();
  debtors.forEach((d, idx) => {
    const y = ((idx + 1) / (debtors.length + 1)) * svgHeight;
    debtorPositions.set(d.id, { x: 140, y, ...d });
  });

  const creditorPositions = new Map();
  creditors.forEach((c, idx) => {
    const y = ((idx + 1) / (creditors.length + 1)) * svgHeight;
    creditorPositions.set(c.id, { x: 540, y, ...c });
  });

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full min-w-[520px] select-none"
        role="img"
        aria-label="Who owes whom visual graph"
      >
        <defs>
          <marker
            id="arrow-indigo"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366F1" />
          </marker>
        </defs>

        {/* Column Headings */}
        <text x="80" y="20" textAnchor="middle" className="fill-rose-500 text-[11px] font-semibold">
          OWES MONEY
        </text>
        <text x="600" y="20" textAnchor="middle" className="fill-emerald-500 text-[11px] font-semibold">
          RECEIVES MONEY
        </text>

        {/* Edges */}
        {transfers.map((t, idx) => {
          const from = debtorPositions.get(t.fromParticipantId);
          const to = creditorPositions.get(t.toParticipantId);
          if (!from || !to) return null;

          const startX = from.x + 12;
          const endX = to.x - 16;
          const midX = (startX + endX) / 2;
          const midY = (from.y + to.y) / 2;
          const isHovered = hoveredIdx === idx;

          return (
            <g
              key={`${t.fromParticipantId}-${t.toParticipantId}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <path
                d={`M ${startX} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${endX} ${to.y}`}
                fill="none"
                stroke={isHovered ? '#4F46E5' : '#818CF8'}
                strokeWidth={isHovered ? 3 : 2}
                strokeOpacity={hoveredIdx !== null && !isHovered ? 0.35 : 0.9}
                markerEnd="url(#arrow-indigo)"
              />
              <rect
                x={midX - 42}
                y={midY - 11}
                width="84"
                height="22"
                rx="11"
                className="fill-white stroke-indigo-200 dark:fill-slate-900 dark:stroke-indigo-800"
              />
              <text
                x={midX}
                y={midY + 4}
                textAnchor="middle"
                className="fill-slate-800 text-[11px] font-bold dark:fill-slate-100"
              >
                {formatCurrency(t.amountPaise, currency, false)}
              </text>
            </g>
          );
        })}

        {/* Debtor Nodes */}
        {debtors.map((d) => {
          const pos = debtorPositions.get(d.id);
          return (
            <g key={d.id}>
              <rect
                x="14"
                y={pos.y - 20}
                width="130"
                height="40"
                rx="12"
                className="fill-rose-50 stroke-rose-200 dark:fill-rose-950/50 dark:stroke-rose-800"
              />
              <text
                x="79"
                y={pos.y - 2}
                textAnchor="middle"
                className="fill-slate-900 text-xs font-semibold dark:fill-white"
              >
                {d.name.slice(0, 14)}
              </text>
              <text
                x="79"
                y={pos.y + 13}
                textAnchor="middle"
                className="fill-rose-600 text-[10px] font-bold dark:fill-rose-400"
              >
                -{formatCurrency(d.total, currency, false)}
              </text>
            </g>
          );
        })}

        {/* Creditor Nodes */}
        {creditors.map((c) => {
          const pos = creditorPositions.get(c.id);
          return (
            <g key={c.id}>
              <rect
                x="536"
                y={pos.y - 20}
                width="130"
                height="40"
                rx="12"
                className="fill-emerald-50 stroke-emerald-200 dark:fill-emerald-950/50 dark:stroke-emerald-800"
              />
              <text
                x="601"
                y={pos.y - 2}
                textAnchor="middle"
                className="fill-slate-900 text-xs font-semibold dark:fill-white"
              >
                {c.name.slice(0, 14)}
              </text>
              <text
                x="601"
                y={pos.y + 13}
                textAnchor="middle"
                className="fill-emerald-600 text-[10px] font-bold dark:fill-emerald-400"
              >
                +{formatCurrency(c.total, currency, false)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

