const { Events } = require('discord.js');
const UserLevel = require('../models/userLevel');

module.exports = {
    name: Events.VoiceStateUpdate,
    async execute(oldState, newState) {
        // Ignorar bots
        if (newState.member.user.bot) return;

        try {
            const nivelModule = require('../commands/nivel');
            
            // Si el usuario se unió a un canal de voz
            if (!oldState.channelId && newState.channelId) {
                // Iniciar timer para tiempo en voz
                newState.member.voiceStartTime = Date.now();
            }
            
            // Si el usuario salió de un canal de voz
            if (oldState.channelId && !newState.channelId) {
                if (newState.member.voiceStartTime) {
                    const tiempoEnVoz = Math.floor((Date.now() - newState.member.voiceStartTime) / 60000); // en minutos
                    if (tiempoEnVoz > 0) {
                        await nivelModule.otorgarXP(newState.member.id, newState.guild.id, tiempoEnVoz * 2, 'voice');
                    }
                }
            }
        } catch (error) {
            console.error('Error manejando tiempo en voz:', error);
        }
    }
};