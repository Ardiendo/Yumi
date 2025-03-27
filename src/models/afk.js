
const mongoose = require('mongoose');

const afkSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    reason: { type: String, required: true },
    timestamp: { type: Number, required: true },
});

const AFKUser = mongoose.model('AFKUser', afkSchema);

module.exports = AFKUser;