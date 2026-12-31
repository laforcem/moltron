// Run by systemd when a career-ops job fails.
import { telegram } from './openclaw.mjs';

await telegram(`career-ops: ${process.argv[2]} failed on valet.\nLogs: journalctl --user -u ${process.argv[2]}`);
