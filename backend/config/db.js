const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const normalizeEnvValue = (value) => String(value || '').trim();
const hasPlaceholder = (value) => /YOUR_PASSWORD/i.test(normalizeEnvValue(value));

const appendDbNameToMongoUrl = (mongoURL, dbName) => {
  const normalizedUrl = normalizeEnvValue(mongoURL);

  if (!normalizedUrl) {
    return '';
  }

  const [basePart, queryPart] = normalizedUrl.split('?');
  const withoutTrailingSlash = basePart.replace(/\/+$/, '');
  const lastSlashIndex = withoutTrailingSlash.lastIndexOf('/');
  const pathPart = lastSlashIndex >= 0 ? withoutTrailingSlash.slice(lastSlashIndex + 1) : '';
  const hasDatabaseName =
    Boolean(pathPart) && !pathPart.includes('@') && !pathPart.includes(':');

  if (hasDatabaseName) {
    return normalizedUrl;
  }

  const withDbName = `${withoutTrailingSlash}/${dbName}`;
  const queryString = queryPart ? `?${queryPart}` : '?retryWrites=true&w=majority';
  return `${withDbName}${queryString}`;
};

const buildMongoConnectionString = () => {
  const dbName = normalizeEnvValue(process.env.DB_NAME) || 'elite_fashion';
  const explicitMongoUrl = normalizeEnvValue(process.env.MONGO_URL);

  if (explicitMongoUrl && !hasPlaceholder(explicitMongoUrl)) {
    return appendDbNameToMongoUrl(explicitMongoUrl, dbName);
  }

  const clusterUrl = normalizeEnvValue(process.env.MONGO_CLUSTER_URL);
  const username = normalizeEnvValue(process.env.MONGO_USERNAME);
  const password = normalizeEnvValue(process.env.MONGO_PASSWORD);

  if (!clusterUrl || !username || !password || hasPlaceholder(password)) {
    return '';
  }

  const [basePart, queryPart] = clusterUrl.split('?');
  const scheme = basePart.startsWith('mongodb+srv://') ? 'mongodb+srv://' : 'mongodb://';
  const hostPath = basePart
    .replace(/^mongodb(\+srv)?:\/\//, '')
    .replace(/^[^@]+@/, '')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  const host = hostPath.split('/')[0];
  const queryString = queryPart ? `?${queryPart}` : '?retryWrites=true&w=majority';

  if (!host) {
    return '';
  }

  return `${scheme}${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}/${dbName}${queryString}`;
};

const ensureLocalDataFile = () => {
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbFile = path.join(dataDir, 'database.json');
  if (!fs.existsSync(dbFile)) {
    const initialData = {
      users: [],
      products: [],
      categories: [],
      orders: [],
      carts: []
    };
    fs.writeFileSync(dbFile, JSON.stringify(initialData, null, 2));
    console.log('✓ Local database initialized');
  }
};

const connectDB = async () => {
  try {
    const connectionString = buildMongoConnectionString();

    if (connectionString) {
      try {
        const conn = await mongoose.connect(connectionString, {
          serverSelectionTimeoutMS: 10000
        });
        console.log(`✓ MongoDB Connected: ${conn.connection.host}`);
        console.log(`✓ Database: ${conn.connection.name}`);
        return;
      } catch (mongoError) {
        console.warn(`⚠ MongoDB connection failed: ${mongoError.message}`);
        console.warn('↻ Falling back to local file-based database');
      }
    } else {
      console.warn('⚠ MongoDB Atlas credentials are not configured yet.');
    }

    console.log('Using local file-based database for development');
    console.log('Data will be stored in backend/data/ directory');
    ensureLocalDataFile();
  } catch (error) {
    console.error('Database initialization error:', error.message);
  }
};

module.exports = connectDB;
module.exports.buildMongoConnectionString = buildMongoConnectionString;
module.exports.ensureLocalDataFile = ensureLocalDataFile;
