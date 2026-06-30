const path = require('path');
const dotenv = require('dotenv');

let envLoaded = false;

const PLACEHOLDER_PATTERNS = [
  /^your[_-]/i,
  /^replace[_-]?/i,
  /^change[_-]?me$/i,
  /placeholder/i,
  /dummy/i,
  /example/i,
  /^rzp_(live|test)_(x{4,}|y{4,}|z{4,}|sample.*|demo.*)$/i,
  /(?:^|[_-])(x{4,}|y{4,}|z{4,})(?:$|[_-])/i,
  /^(x{5,}|y{5,}|z{5,})$/i
];

const loadEnv = () => {
  if (envLoaded) {
    return;
  }

  dotenv.config({
    path: path.join(__dirname, '..', '.env'),
    quiet: true
  });

  envLoaded = true;
};

const isConfiguredValue = (value) => {
  const normalized = String(value || '').trim();

  if (!normalized) {
    return false;
  }

  return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(normalized));
};

module.exports = {
  loadEnv,
  isConfiguredValue
};
