const mongoose = require('mongoose');

const economyUserSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    guildId: { type: String, required: true },
    coins: { type: Number, default: 1000 },
    bank: { type: Number, default: 0 },
    dailyStreak: { type: Number, default: 0 },
    lastDaily: { type: Date, default: null },
    level: { type: Number, default: 1 },
    xp: { type: Number, default: 0 },
    inventory: { type: Map, of: Number, default: new Map() },
    lastWork: { type: Date, default: null }
});

// Índice compuesto para búsquedas eficientes
economyUserSchema.index({ userId: 1, guildId: 1 }, { unique: true });

module.exports = mongoose.model('EconomyUser', economyUserSchema);