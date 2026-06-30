const { loadEnv } = require('../config/env');
const { verifyEmailConfiguration } = require('../utils/email');

loadEnv();

const run = async () => {
  const result = await verifyEmailConfiguration();

  if (result.ok) {
    console.log(`[email] ${result.message}`);
    console.log('[email] The backend is reading values from backend/.env.');
    process.exit(0);
  }

  const details = result.details ? ` ${result.details}` : '';
  console.error(`[email] ${result.message}${details}`);
  console.error('[email] Update backend/.env, then rerun: npm run email:verify');
  process.exit(1);
};

run().catch((error) => {
  console.error('[email] Unexpected verification failure.', error);
  process.exit(1);
});
