const { Schema, model } = require('mongoose');

const avatarSchema = new Schema({
    userId: { type: String, required: true, unique: true },
    avatarURL: { type: String, required: true },
    lastUpdated: { type: Date, default: Date.now }
});

module.exports = model('Avatar', avatarSchema);
