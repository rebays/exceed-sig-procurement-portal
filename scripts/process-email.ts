/**
 * Delivers due notification emails (new and retries) from the command line —
 * for a Windows Task Scheduler / cron job:   npm run email:process
 *
 * Runs with `--conditions=react-server` so the app's "server-only" modules
 * load, letting this reuse the exact same worker as the web app.
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });

async function main() {
  const { emailService } = await import("../src/server/services/email.service");
  const { emailMode } = await import("../src/server/email/transport");
  if (emailMode() === "disabled") {
    console.error("Email is not configured: set SMTP_HOST (or EMAIL_TRANSPORT=console for testing).");
    process.exit(1);
  }
  let sent = 0;
  let failed = 0;
  // Drain everything that's due, one batch at a time.
  for (;;) {
    const r = await emailService.processDue();
    sent += r.sent;
    failed += r.failed;
    if (r.sent + r.failed === 0) break;
  }
  console.log(`✓ ${sent} sent, ${failed} failed (failures are retried automatically)`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
