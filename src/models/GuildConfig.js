const { Schema, model } = require('mongoose');

const guildConfigSchema = new Schema({
    guildId: { type: String, required: true, unique: true },
    logsEnabled: { type: Boolean, default: false },
    logChannelId: { type: String, default: null },
    logEvents: {
        type: [String],
        default: [
            "messageDelete",
            "messageUpdate",
            "guildMemberAdd",
            "guildMemberRemove",
            "guildMemberUpdate",
            "voiceStateUpdate",
            "channelCreate",
            "channelDelete",
            "channelUpdate",
            "emojiCreate",
            "emojiDelete",
            "emojiUpdate",
            "roleCreate",
            "roleDelete",
            "roleUpdate",
            "guildBanAdd",
            "guildBanRemove",
            "inviteCreate",
            "inviteDelete",
            "interactionCreate"
        ]
    }
});

module.exports = model('GuildConfig', guildConfigSchema);
