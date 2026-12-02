import { orderReference } from '../../lib/format.js';
import { issueLabels, ticketDate } from './tickets.js';

export default function TicketSummary({ ticket }) {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-heading text-2xl font-bold">{issueLabels[ticket.issue]}</h3>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ticket.resolvedAt ? 'bg-paper text-muted' : 'bg-gold text-ink'}`}>
          {ticket.resolvedAt ? 'Resolved' : 'Open'}
        </span>
      </div>
      <p className="text-sm text-muted">
        {ticket.customerName && `${ticket.customerName} · `}{orderReference(ticket.orderId)} · <time dateTime={ticket.createdAt}>{ticketDate.format(new Date(ticket.createdAt))}</time>
      </p>
      <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed">{ticket.message}</p>
      {ticket.reply && <div className="rounded-lg bg-paper p-3 text-sm"><strong className="block">Café reply</strong><p className="mt-1 wrap-anywhere whitespace-pre-wrap">{ticket.reply}</p></div>}
    </>
  );
}
