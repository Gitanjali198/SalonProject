const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Accept multiple var names so Prisma's DATABASE_URL can also drive Mongoose
    // Priority: explicit MONGO_URI -> MONGODB_URI -> DATABASE_URL -> local fallback
    const uri = process.env.MONGO_URI
      || process.env.MONGODB_URI
      || process.env.DATABASE_URL
      || 'mongodb://localhost:27017/hairstyle_app';

    // Fail fast instead of buffering operations for 10s when DB is down
    mongoose.set('bufferCommands', false);

    const conn = await mongoose.connect(uri, {
      // Mongoose v7+: most old options are defaults; we keep a sane server selection timeout
      serverSelectionTimeoutMS: Number(process.env.MONGO_TIMEOUT_MS || 15000),
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.error('   Ensure Mongo is running and MONGO_URI/MONGODB_URI is correct.');
    throw error; // Let server.js decide whether to exit
  }
};

module.exports = connectDB;
