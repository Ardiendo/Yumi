const { EmbedBuilder, Colors, DiscordAPIError } = require('discord.js');
const { logChannelId, fallbackChannelId } = require('../config');
const logger = require('./logger');
const { getErrorLevel } = require('./getErrorLevel');

async function sendLogEmbed(client, title, description, color) {
    const logChannel = await client.channels.fetch(logChannelId);

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: `Bot: ${client.user?.username || 'Yumi'} | ID: ${client.user?.id}` })
        .setTimestamp();

    await logChannel.send({ embeds: [embed] });

    logger?.info ? logger.info(`✅ ${title}`) : console.log(`✅ ${title}`);
}

async function sendStartupLogs(client) {
    try {
        const botName = client.user?.username || 'Yumi';
        const botId = client.user?.id || process.env.CLIENT_ID || 'ID no disponible';
        const version = process.env.VERSION || '1.4.0';
        const timestamp = new Date();

        await sendLogEmbed(client, '🚀 Bot Iniciado Exitosamente',
            `**Nombre:** ${botName}\n**ID:** ${botId}\n**Versión:** ${version}\n\nEl bot ha sido iniciado correctamente y está listo para operar.`,
            Colors.Green);

        await sendLogEmbed(client, '🔗 Conectado a Discord',
            `Conexión establecida con éxito a las **${timestamp.toLocaleTimeString()}**.\nWebSocket conectado y listo.`,
            Colors.Blue);

        await sendLogEmbed(client, '📂 Comandos Cargados',
            `Todos los comandos slash han sido registrados correctamente.\nPuedes usar \`/help\` para ver la lista disponible.`,
            Colors.Orange);

        await sendLogEmbed(client, '🎉 Eventos Cargados',
            `Los eventos han sido cargados correctamente. El bot escuchará acciones como mensajes, interacciones, reacciones y más.`,
            Colors.Purple);

        await sendLogEmbed(client, '💾 Base de Datos Cargada',
            `La base de datos fue conectada exitosamente.\nOperaciones de lectura y escritura disponibles.`,
            Colors.Aqua);
    } catch (error) {
        const nivel = getErrorLevel(error);

        if (error instanceof DiscordAPIError) {
            logger.error(`❌ ${nivel} — Error específico de Discord durante el inicio del bot: ${error.message}`);
        } else if (error.message.includes('token') || error.message.includes('login')) {
            logger.error(`❌ ${nivel} — Error al autenticar el bot. Verifica el token: ${error.message}`);
        } else {
            logger.error(`❌ ${nivel} — Error inesperado durante el inicio del bot: ${error.message}`);
        }

        try {
            console.log('📢 logChannelId:', logChannelId);
            console.log('📢 fallbackChannelId:', fallbackChannelId);
            
            if (client?.user) {
                const fallbackChannel = await client.channels.fetch(fallbackChannelId);
                const errorEmbed = new EmbedBuilder()
                    .setColor(Colors.Red)
                    .setTitle(`⚠️ ${nivel} — Error en el Inicio de Yumi`)
                    .setDescription(`Hubo un error durante el inicio de Yumi:\n\`\`\`${error.message}\`\`\``)
                    .setTimestamp();

                await fallbackChannel.send({ embeds: [errorEmbed] });
                logger.info(`⚠️ ${nivel} — Notificación de error enviada al canal alternativo.`);
            }
        } catch (retryError) {
            const retryLevel = getErrorLevel(retryError);
            logger.error(`❌ ${retryLevel} — Además, falló el intento de notificar el error en el canal alternativo: ${retryError.message}`);
        }
    }
}

module.exports = {
    sendStartupLogs
};
