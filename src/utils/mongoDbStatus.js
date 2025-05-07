const mongoose = require('mongoose');

async function getMongoDbStatus() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    return '🟢 Conectado';
  } catch (error) {
    return '🔴 Desconectado';
  } finally {
    await mongoose.disconnect();
  }
}

module.exports = {
  getMongoDbStatus,
};
