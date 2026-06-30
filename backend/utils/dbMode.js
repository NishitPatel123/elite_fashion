const mongoose = require('mongoose');

const useMockDb = () => {
  if (process.env.FORCE_MOCK_DB === 'true') {
    return true;
  }

  return mongoose.connection.readyState !== 1;
};

module.exports = { useMockDb };
