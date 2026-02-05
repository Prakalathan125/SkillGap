/**
 * MongoDB connection (localhost by default).
 * Uses mongoose; connection string can be overridden via MONGODB_URI.
 */

const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/curriculens';

let isConnected = false;

async function connectMongo() {
  if (isConnected) return mongoose.connection;
  mongoose.set('strictQuery', true);
  await mongoose.connect(MONGODB_URI, {
    autoIndex: false,
  });
  isConnected = true;
  return mongoose.connection;
}

module.exports = {
  connectMongo,
};

