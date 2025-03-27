const mongoose = require('mongoose');

const botAnalysisSchema = new mongoose.Schema({
    botId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    joinedAt: { type: Date, default: Date.now },
    isSuspicious: { type: Boolean, default: false }
});

module.exports = mongoose.model('BotAnalysis', botAnalysisSchema);