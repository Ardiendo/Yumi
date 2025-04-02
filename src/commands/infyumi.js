const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, InteractionType } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { REST } = require('@discordjs/rest');
const { Routes } = require('discord-api-types/v9');
const os = require('os');
const logger = require('../utils/logger');

const BOT_VERSION = '1.4.0';
const DEVELOPER = '_.aari._';
const LOG_CHANNEL_ID = '1290516437533986891';
const COLORS = {
    SUCCESS: '#008000',
    ERROR: '#FF0000',
    WARNING: '#FFFF00',
    INFO: '#0000FF'
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('infyumi')
        .setDescription('⚙️ Obtén información detallada sobre el bot Yumi'),

    async execute(interaction) {
        if (interaction.type !== InteractionType.ApplicationCommand) return;

        const client = interaction.client;

        try {
            const yumiEmbed = await createYumiEmbed(client);
            const row = createActionRow(interaction.user.id);

            const reply = await interaction.reply({
                embeds: [yumiEmbed],
                components: [row],
            });
            await handleCollector(interaction, client, reply);
        } catch (error) {
            await handleInfyumiError(interaction, error, client);
        }
    },
};

function isOwner(userId) {
    return userId === process.env.OWNER_ID;
}

function createActionRow(userId) {
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('update_info')
            .setLabel('Actualizar Información')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🔄')
    );

    if (isOwner(userId)) {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId('refresh_command')
                .setLabel('Ejecutar /refresh')
                .setStyle(ButtonStyle.Success)
                .setEmoji('♻️')
        );
    }

    return row;
}

async function handleCollector(interaction, client, reply) {
    const filter = (i) => (i.customId === 'update_info' || i.customId === 'refresh_command') && i.user.id === interaction.user.id;
    const collector = reply.createMessageComponentCollector({ filter, time: 300000 });

    collector.on('collect', async (i) => {
        try {
            if (i.customId === 'update_info') {
                await handleUpdateInfo(i, client);
            } else if (i.customId === 'refresh_command') {
                await handleRefreshCommand(i, interaction, client, reply);
            }
        } catch (error) {
            await handleInteractionError(i, error, client);
        }
    });

    collector.on('end', async () => {
        try {
            await reply.edit({ components: [] });
            logger.info('Collector de /infyumi finalizado.');
        } catch (error) {
            logger.error('❌ Error al finalizar el collector de /infyumi:', error);
        }
    });
}

async function handleUpdateInfo(i, client) {
    const updatedEmbed = await createYumiEmbed(client);
    await i.update({ embeds: [updatedEmbed] });
}

async function handleRefreshCommand(i, originalInteraction, client, reply) {
    await i.deferUpdate();

    const loadingEmbed = new EmbedBuilder()
        .setColor(COLORS.WARNING)
        .setTitle('🔄 Refrescando los comandos... 🔄')
        .setDescription('🚀 Intentando refrescar los comandos y mejorar el ping de Yumi... 🚀\n\nPor favor, espera un momento. 😊')
        .setTimestamp()
        .setFooter({
            text: 'Sistema de Mantenimiento | V1.4.0',
            iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
        });

    const refreshMsg = await i.followUp({ embeds: [loadingEmbed], ephemeral: true });

    try {
        await refreshCommands(client, originalInteraction);
        logger.info('✅ Comandos recargados exitosamente.');

        const successEmbed = new EmbedBuilder()
            .setColor(COLORS.SUCCESS)
            .setTitle('✅ ¡Comandos Refrescados! ✅')
            .setDescription('Los comandos han sido recargados exitosamente.')
            .setTimestamp()
            .setFooter({
                text: 'Sistema de Mantenimiento | V1.4.0',
                iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
            });

        await refreshMsg.edit({ embeds: [successEmbed] });

        const updatedEmbed = await createYumiEmbed(client);
        await reply.edit({ embeds: [updatedEmbed] });

        const changesRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('show-changes')
                .setLabel('Mostrar Cambios Recientes')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🆕')
        );
        await reply.edit({ components: [changesRow] });

        const changesCollector = reply.createMessageComponentCollector({
            filter: (i) => i.customId === 'show-changes' && i.user.id === originalInteraction.user.id,
            time: 60000,
        });

        changesCollector.on('collect', async (i) => {
            await handleShowChanges(i, client);
        });

        changesCollector.on('end', () => {
            logger.info('Collector de cambios recientes finalizado.');
        });

    } catch (error) {
        await handleRefreshError(error, refreshMsg, client);
    }
}

async function handleShowChanges(i, client) {
    try {
        const changesEmbed = new EmbedBuilder()
            .setColor(COLORS.INFO)
            .setTitle('Cambios Recientes 📰')
            .setDescription(
                'Aquí tienes una lista de los cambios más recientes en Yumi: 🚀\n\n' +
                '**Resumen de Mejoras:**\n' +
                '- Se han añadido nuevos comandos para mejorar la interacción y obtener información del servidor.\n' +
                '- Se ha actualizado un comando existente para una mejor experiencia de usuario.\n' +
                '- Se han implementado mejoras en un comando existente para proporcionar información en tiempo real y una mejor visualización.\n' +
                '- Se ha mejorado el manejo de errores para una mayor estabilidad y una depuración más sencilla.\n' +
                '- Se ha añadido un sistema de registro de inicio más completo, con notificaciones al canal de logs y al desarrollador en caso de errores críticos.\n' +
                '- Se ha añadido la visualización de la actividad actual en la consola, junto a los detalles de la misma.'
            )
            .setTimestamp()
            .setFooter({
                text: 'Sistema de Actualizaciones | V1.4.0 ✨',
                iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
            });

        await i.reply({ embeds: [changesEmbed], ephemeral: true });
    } catch (error) {
        await handleShowChangesError(i, error, client);
    }
}

async function refreshCommands(client, interaction) {
    const commands = [];
    const commandsPath = path.join(__dirname, '..', 'commands');
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        delete require.cache[require.resolve(filePath)];
        const command = require(filePath);
        commands.push(command.data.toJSON());
        client.commands.set(command.data.name, command);
    }

    const rest = new REST({ version: '9' }).setToken(process.env.DISCORD_TOKEN);

    await rest.put(
        Routes.applicationGuildCommands(client.user.id, interaction.guildId),
        { body: commands },
    );
}

async function handleInfyumiError(interaction, error, client) {
    logger.error('❌ Error al ejecutar /infyumi:', error);
    const errorEmbed = new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle('❌ Error en /infyumi ❌')
        .setDescription(
            'Ha ocurrido un error al intentar obtener la información del bot.\n' +
            'Por favor, revisa los registros para más detalles.'
        )
        .setTimestamp()
        .setFooter({
            text: `Yumi | Error Handler`,
            iconURL: interaction.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
        });

    try {
        if (interaction.deferred || interaction.replied) {
            await interaction.editReply({ embeds: [errorEmbed], components: [] });
        } else {
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    } catch (sendError) {
        logger.error('❌ Error al enviar el embed de error:', sendError);
        await sendErrorLog(client, sendError);
        await interaction.reply({
            content: '❌ Ha ocurrido un error al ejecutar /infyumi. Por favor, contacta con el desarrollador.',
            ephemeral: true,
        });
    }
}

async function createYumiEmbed(client) {
    const botStatus = client.ws.status === 0 ? '🟢 Online' : '🔴 Desconectado';
    const uptime = formatUptime(process.uptime());
    const totalMemory = formatBytes(os.totalmem());
    const usedMemory = formatMemoryUsage(process.memoryUsage().heapUsed);
    const memoryPercent = ((process.memoryUsage().heapUsed / os.totalmem()) * 100).toFixed(2);
    const latency = client.ws.ping > 0 ? `\`${client.ws.ping} ms\`` : 'Calculando...';
    const serverCount = client.guilds.cache.size;
    const userCount = client.users.cache.size;
    const nodeVersion = process.version;
    const discordJsVersion = require('discord.js').version;
    const systemPlatform = process.platform;
    const systemArch = process.arch;
    const systemUptime = formatUptime(os.uptime());
    const lastUpdate = `<t:${Math.floor(Date.now() / 1000)}:R>`;

    const embed = new EmbedBuilder()
        .addFields(
            { name: '🤖 Estado del Bot', value: botStatus, inline: true },
            { name: '⏳ Último Inicio', value: lastUpdate, inline: true },
            { name: '📅 Versión', value: BOT_VERSION, inline: true },
            { name: '👨‍💻 Desarrollador', value: DEVELOPER, inline: true },
            { name: '🕒 Tiempo Activo', value: `\`${uptime}\``, inline: false },
            {
                name: '📊 Uso de Memoria',
                value: `\`${usedMemory} MB / ${totalMemory} (${memoryPercent}%)\``,
                inline: true,
            },
            { name: '📶 Latencia', value: latency, inline: true },
            { name: '🌐 Servidores', value: `\`${serverCount}\``, inline: true },
            { name: '👥 Usuarios', value: `\`${userCount}\``, inline: true },
            { name: '📚 Node.js', value: `\`${nodeVersion}\``, inline: true },
            { name: '💫 Discord.js', value: `\`${discordJsVersion}\``, inline: true },
            { name: '💻 Sistema', value: `\`${systemPlatform} (${systemArch})\``, inline: true },
            { name: '⏳ Tiempo Activo del Sistema', value: `\`${systemUptime}\``, inline: false }
        )
        .setThumbnail(client.user.displayAvatarURL({ dynamic: true, size: 512 }))
        .setImage(client.user.displayAvatarURL({ dynamic: true, size: 512 }))
        .setTimestamp()
        .setFooter({
            text: `Yumi | Información Completa | ${BOT_VERSION}`,
            iconURL: client.user.displayAvatarURL({ size: 32, format: 'png', dynamic: true }),
        });

    return embed;
}

function formatUptime(uptime) {
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);

    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function formatMemoryUsage(usage) {
    return (usage / 1024 / 1024).toFixed(2);
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function handleInteractionError(i, error, client) {
    logger.error(`❌ Error al manejar la interacción ${i.customId}:`, error);
    const errorEmbed = new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle(`❌ Error en ${i.customId === 'update_info' ? 'Actualizar Información' : 'Ejecutar /refresh'} ❌`)
        .setDescription(
            'Ha ocurrido un error al intentar realizar la acción solicitada.\n' +
            'Por favor, revisa los registros para más detalles.'
        )
        .setTimestamp()
        .setFooter({
            text: `Yumi | Error Handler`,
            iconURL: i.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
        });

    try {
        await i.followUp({ embeds: [errorEmbed], ephemeral: true });
    } catch (sendError) {
        logger.error('❌ Error al enviar el embed de error:', sendError);
        await sendErrorLog(client, sendError);
        await i.followUp({
            content: '❌ Ha ocurrido un error al realizar la acción. Por favor, contacta con el desarrollador.',
            ephemeral: true,
        });
    }
}

async function handleRefreshError(error, refreshMsg, client) {
    logger.error('❌ Error al ejecutar /refresh:', error);
    const errorEmbed = new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle('❌ Error en /refresh ❌')
        .setDescription(
            'Ha ocurrido un error al intentar refrescar los comandos.\n' +
            `\`\`\`js\n${error.message}\`\`\`\n` +
            'Por favor, revisa los registros para más detalles.'
        )
        .setTimestamp()
        .setFooter({
            text: 'Sistema de Mantenimiento | V1.4.0',
            iconURL: refreshMsg.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
        });

    try {
        await refreshMsg.edit({ embeds: [errorEmbed] });
    } catch (sendError) {
        logger.error('❌ Error al enviar el embed de error:', sendError);
        await sendErrorLog(client, sendError);
        await refreshMsg.edit({
            content: '❌ Ha ocurrido un error al ejecutar /refresh. Por favor, contacta con el desarrollador.',
        });
    }
}

async function handleShowChangesError(i, error, client) {
    logger.error('❌ Error al mostrar los cambios recientes:', error);
    const errorEmbed = new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle('❌ Error al Mostrar Cambios ❌')
        .setDescription(
            'Se ha producido un error al intentar mostrar los cambios recientes.\n' +
            'Por favor, contacta con el desarrollador o revisa los registros para más detalles.'
        )
        .setTimestamp()
        .setFooter({
            text: 'Sistema de Actualizaciones | V1.4.0',
            iconURL: i.client.user.displayAvatarURL({ format: 'png', dynamic: true }),
        });

    try {
        await i.reply({ embeds: [errorEmbed], ephemeral: true });
    } catch (sendError) {
        logger.error('❌ Error al enviar el embed de error:', sendError);
        await sendErrorLog(client, sendError);
        await i.reply({
            content: '❌ Error al mostrar los cambios recientes. Por favor, contacta con el desarrollador.',
            ephemeral: true,
        });
    }
}

async function sendErrorLog(client, error) {
    const logChannel = client.channels.cache.get(LOG_CHANNEL_ID);
    if (!logChannel) return;

    const logEmbed = new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle('❌ Error Crítico Detectado ❌')
        .setDescription(`\`\`\`js\n${error.stack}\`\`\``)
        .setTimestamp()
        .setFooter({
            text: 'Sistema de Logs | V1.4.0',
            iconURL: client.user.displayAvatarURL({ format: 'png', dynamic: true }),
        });

    try {
        await logChannel.send({ embeds: [logEmbed] });
    } catch (sendError) {
        logger.error('❌ Error al enviar el log al canal:', sendError);
    }
}