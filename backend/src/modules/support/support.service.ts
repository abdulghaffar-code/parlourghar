import { prisma } from "../../lib/prisma";
import { sendTransactionalEmail } from "../../lib/mail";

export async function submitFeedback(
  clientId: string,
  dto: { serviceId?: string; rating: number; comment: string }
) {
  return prisma.supportTicket.create({ data: { clientId, ...dto } });
}

// Where every "Contact Us" message actually lands — the form on the public
// site (and the "Send an Email" / "Email Us" buttons, which just scroll to
// it) previously only wrote a SupportTicket row for admins to find inside
// the dashboard; nothing ever reached an actual inbox.
const SUPPORT_INBOX = "findparlours@gmail.com";

export async function createTicket(clientId: string, dto: { subject: string; message: string }) {
  const [ticket, client] = await Promise.all([
    prisma.supportTicket.create({
      data: { clientId, comment: `${dto.subject}: ${dto.message}` },
    }),
    prisma.user.findUnique({ where: { id: clientId }, select: { name: true, email: true, phone: true } }),
  ]);

  // Best-effort — a delivery hiccup here should never fail the ticket
  // submission itself (the ticket is already saved either way).
  sendTransactionalEmail(
    SUPPORT_INBOX,
    `New Contact Us message: ${dto.subject}`,
    `<p><strong>From:</strong> ${client?.name ?? "Unknown"} (${client?.email ?? "no email on file"})</p>` +
      (client?.phone ? `<p><strong>Phone:</strong> ${client.phone}</p>` : "") +
      `<p><strong>Subject:</strong> ${dto.subject}</p>` +
      `<p><strong>Message:</strong></p>` +
      `<p>${dto.message.replace(/\n/g, "<br>")}</p>`
  ).catch((err) => console.error("[SUPPORT] Failed to send Contact Us notification email:", err));

  return ticket;
}
