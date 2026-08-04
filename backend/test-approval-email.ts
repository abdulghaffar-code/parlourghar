/**
 * One-off delivery test for the parlour-approval email.
 *
 * Calls the SAME function the approve() service uses (sendApprovalNotifications)
 * so we verify the real production path end-to-end against Resend.
 *
 * Usage:
 *   npx tsx test-approval-email.ts <recipient-email> [salon-name] [owner-name]
 *
 * NOTE: With the test sender (onboarding@resend.dev), Resend only delivers to
 * the email address of the account that owns the API key.
 */
import "dotenv/config";
import { sendApprovalNotifications } from "./src/modules/approvals/notifications.service";

async function main() {
  const recipient = process.argv[2];
  if (!recipient) {
    console.error("Usage: npx tsx test-approval-email.ts <recipient-email> [salon-name] [owner-name]");
    process.exit(1);
  }
  const salonName = process.argv[3] ?? "Test Parlour Ghar";
  const ownerName = process.argv[4] ?? "Test Owner";

  if (!process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is not set in backend/.env");
    process.exit(1);
  }

  console.log(`Sending approval notification → ${recipient} (from ${process.env.EMAIL_FROM})`);
  const result = await sendApprovalNotifications({
    ownerName,
    ownerEmail: recipient,
    ownerPhone: null,
    salonName,
  });

  console.log("\nResult:", JSON.stringify(result, null, 2));
  if (result.email) {
    console.log("\n✅ EMAIL OK — approval email was accepted by Resend for delivery.");
  } else {
    console.error("\n❌ EMAIL FAILED — check the error above and the Resend dashboard.");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
