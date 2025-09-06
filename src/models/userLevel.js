const mongoose = require('mongoose');

const userLevelSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    guildId: { type: String, required: true },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    totalMessages: { type: Number, default: 0 },
    voiceTime: { type: Number, default: 0 }, // en minutos
    lastMessage: { type: Date, default: null },
    achievements: [{ type: String }],
    rank: { type: String, default: 'Novato' }
});

// Índice compuesto para búsquedas eficientes
userLevelSchema.index({ userId: 1, guildId: 1 }, { unique: true });

module.exports = mongoose.model('UserLevel', userLevelSchema);