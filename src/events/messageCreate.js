const { Events } = require('discord.js');
const UserLevel = require('../models/userLevel');

module.exports = {
    name: Events.MessageCreate,
    async execute(message) {
        // Ignorar mensajes de bots
        if (message.author.bot) return;

        try {
            // Otorgar XP por mensaje
            const nivelModule = require('../commands/nivel');
            await nivelModule.otorgarXP(message.author.id, message.guild.id, 10, 'mensaje');
        } catch (error) {
            console.error('Error otorgando XP por mensaje:', error);
        }
    }
};