
const os = require('os');
const { EmbedBuilder } = require('discord.js');
const config = require('../config'); 
const logger = require('./logger');

function formatUptime(uptime) {
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatMemoryUsage(usage) {
    return (usage / 1024 / 1024).toFixed(2);
}

async function getCPUUsage() {
    return new Promise((resolve) => {
        const start = cpuAverage();
        setTimeout(() => {
            const end = cpuAverage();
            const idleDifference = end.idle - start.idle;
            const totalDifference = end.total - start.total;
            const percentage = (100 - Math.round((100 * idleDifference) / totalDifference)).toFixed(2);
            resolve(percentage);
        }, 100);
    });
}

function cpuAverage() {
    let totalIdle = 0;
    let totalTick = 0;
    const cpus = os.cpus();
    for (let i = 0; i < cpus.length; i++) {
        const cpu = cpus[i];
        for (const type in cpu.times) {
            totalTick += cpu.times[type];
        }
        totalIdle += cpu.times.idle;
    }
    return { idle: totalIdle / cpus.length, total: totalTick / cpus.length };
}

// Función de manejo de errores centralizada
async function handleInteractionError(interaction, error, customMessage, errorTitle) {
    logger.error(customMessage, error);

    // Debugging: Log the config object to see if it's loaded
    console.log('config:', config);

     const safeCustomMessage = typeof customMessage === 'string' ? customMessage.split(':')[0] : 'An unknown error occurred'; // Provide a default

    const errorEmbed = new EmbedBuilder()
        .setColor(config.colors.error)
        .setTitle(errorTitle)
        .setDescription(
            safeCustomMessage + '\n' +
            'Por favor, revisa los registros para más detalles o contacta al desarrollador.'
        )
        .setTimestamp()
        .setFooter(config.embedFooter(interaction.client || { user: { displayAvatarURL: () => 'https://via.placeholder.com/32x32' } })); // Provide a fallback


    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ embeds: [errorEmbed], components: [] });
        } else {
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    } catch (sendError) {
        logger.error('❌ Error al enviar el embed de error:', sendError);
        if (!interaction.ephemeral) {
            await interaction.followUp({
                content: '❌ Ha ocurrido un error al procesar tu solicitud. Por favor, contacta con el desarrollador.',
                ephemeral: true,
            });
        }
    }
}



module.exports = {
    formatUptime,
    formatBytes,
    formatMemoryUsage,
    getCPUUsage,
    handleInteractionError,
};