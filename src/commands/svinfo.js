const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const LOG_FILE_PATH = path.join(__dirname, '..', 'logs', 'console.log');
const COLOR = '#FFA500';

const logToFile = (message) => {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}\n`;
    fs.appendFile(LOG_FILE_PATH, logEntry, err => {
        if (err) console.error('Error al escribir en el archivo de registro:', err);
    });
};

const createButton = (customId, label, style, emoji) => {
    return new ButtonBuilder()
        .setCustomId(customId)
        .setLabel(label)
        .setStyle(style)
        .setEmoji(emoji || null);
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('svinfo')
        .setDescription('ℹ️ Muestra información detallada sobre el servidor.'),

    async execute(interaction) {
        const guild = interaction.guild;
        if (!guild) {
            return interaction.reply({ content: 'No se pudo obtener la información del servidor.', ephemeral: true });
        }

        try {
            const owner = await guild.fetchOwner();
            const embed = new EmbedBuilder()
                .setTitle(`🏠 Información del Servidor | ${guild.name}`)
                .setThumbnail(guild.iconURL({ dynamic: true }))
                .setDescription(`Aquí tienes información detallada sobre el servidor **${guild.name}**.`)
                .setColor(COLOR)
                .setTimestamp();

            const buttonsRow1 = new ActionRowBuilder()
                .addComponents(
                    createButton('informacion-general', 'Información General', ButtonStyle.Primary),
                    createButton('estadisticas', 'Estadísticas', ButtonStyle.Primary),
                    createButton('canales', 'Canales', ButtonStyle.Primary),
                    createButton('roles', 'Roles', ButtonStyle.Primary),
                    createButton('configuracion', 'Configuración', ButtonStyle.Primary)
                );

            const buttonsRow2 = new ActionRowBuilder()
                .addComponents(
                    createButton('owner-info', 'Dueño', ButtonStyle.Primary),
                    createButton('copyId', 'Copiar ID', ButtonStyle.Primary)
                );

            if (guild.iconURL()) {
                buttonsRow2.addComponents(
                    new ButtonBuilder()
                        .setURL(guild.iconURL({ format: 'png', size: 1024 }))
                        .setLabel('Descargar Foto')
                        .setStyle(ButtonStyle.Link)
                );
            } else {
                logToFile('El servidor no tiene una imagen de icono disponible.');
            }

            await interaction.reply({ embeds: [embed], components: [buttonsRow1, buttonsRow2] });

            const filter = i => ['informacion-general', 'estadisticas', 'configuracion', 'copyId', 'canales', 'roles', 'owner-info'].includes(i.customId);
            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

            collector.on('collect', async i => {
                try {
                    await i.deferUpdate();
                    if (i.customId === 'informacion-general') {
                        const embedGeneral = new EmbedBuilder()
                            .setTitle(`🏠 Información General | ${guild.name}`)
                            .setThumbnail(guild.iconURL({ dynamic: true }))
                            .setDescription(`Aquí tienes información general sobre el servidor **${guild.name}**.`)
                            .addFields(
                                { name: '🏠 Nombre del servidor', value: guild.name || 'No disponible', inline: true },
                                { name: '🔢 ID del servidor', value: guild.id, inline: true },
                                { name: '👑 Dueño del servidor', value: `<@${owner.id}>`, inline: true },
                                { name: '📆 Creación del servidor', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
                                { name: '🌐 Región', value: guild.preferredLocale || 'No especificada', inline: true },
                                { name: '🛡️ Nivel de verificación', value: guild.verificationLevel.toString(), inline: true },
                                { name: '📝 Descripción del servidor', value: guild.description || 'No hay descripción', inline: false }
                            )
                            .setColor(COLOR)
                            .setTimestamp();

                        await i.editReply({ embeds: [embedGeneral] });
                    } else if (i.customId === 'estadisticas') {
                        const embedEstadisticas = new EmbedBuilder()
                            .setTitle(`📊 Estadísticas | ${guild.name}`)
                            .setThumbnail(guild.iconURL({ dynamic: true }))
                            .setDescription(`Aquí tienes estadísticas sobre el servidor **${guild.name}**.`)
                            .setColor(COLOR)
                            .setTimestamp();

                        logToFile(`Guild Member Count: ${guild.memberCount}`);
                        logToFile(`User Count: ${guild.members.cache.filter(member => !member.user.bot).size}`);
                        logToFile(`Bot Count: ${guild.members.cache.filter(member => member.user.bot).size}`);
                        logToFile(`Online Count: ${guild.members.cache.filter(member => member.presence?.status === 'online').size}`);
                        logToFile(`Idle Count: ${guild.members.cache.filter(member => member.presence?.status === 'idle').size}`);
                        logToFile(`DND Count: ${guild.members.cache.filter(member => member.presence?.status === 'dnd').size}`);
                        logToFile(`Offline Count: ${guild.members.cache.filter(member => member.presence?.status === 'offline').size}`);
                        logToFile(`Channel Count: ${guild.channels.cache.size}`);
                        logToFile(`Text Channel Count: ${guild.channels.cache.filter(channel => channel.type === 0).size}`);
                        logToFile(`Voice Channel Count: ${guild.channels.cache.filter(channel => channel.type === 2).size}`);
                        logToFile(`Role Count: ${guild.roles.cache.size}`);
                        logToFile(`Emoji Count: ${guild.emojis.cache.size}`);
                        logToFile(`Boost Level: ${guild.premiumTier}`);
                        logToFile(`Boost Count: ${guild.premiumSubscriptionCount}`);

                        embedEstadisticas.addFields(
                            { name: '👥 Miembros', value: guild.memberCount.toString(), inline: true },
                            { name: '👤 Usuarios', value: guild.members.cache.filter(member => !member.user.bot).size.toString(), inline: true },
                            { name: '🤖 Bots', value: guild.members.cache.filter(member => member.user.bot).size.toString(), inline: true },
                            { name: '🟢 En línea', value: guild.members.cache.filter(member => member.presence?.status === 'online').size.toString(), inline: true },
                            { name: '🌙 Ausente', value: guild.members.cache.filter(member => member.presence?.status === 'idle').size.toString(), inline: true },
                            { name: '🔴 No molestar', value: guild.members.cache.filter(member => member.presence?.status === 'dnd').size.toString(), inline: true },
                            { name: '⚪️ Desconectado', value: guild.members.cache.filter(member => member.presence?.status === 'offline').size.toString(), inline: true },
                            { name: '📣 Canales', value: guild.channels.cache.size.toString(), inline: true },
                            { name: '💬 Canales de texto', value: guild.channels.cache.filter(channel => channel.type === 0).size.toString(), inline: true },
                            { name: '🔊 Canales de voz', value: guild.channels.cache.filter(channel => channel.type === 2).size.toString(), inline: true },
                            { name: '🎭 Roles', value: guild.roles.cache.size.toString(), inline: true },
                            { name: '😂 Emojis', value: guild.emojis.cache.size.toString(), inline: true },
                            { name: '🚀 Boost Level', value: guild.premiumTier.toString(), inline: true },
                            { name: '💎 Boosts', value: guild.premiumSubscriptionCount.toString(), inline: true }
                        );

                        await i.editReply({ embeds: [embedEstadisticas] });
                    } else if (i.customId === 'canales') {
                        const embedCanales = new EmbedBuilder()
                            .setTitle(`#️⃣ Canales | ${guild.name}`)
                            .setThumbnail(guild.iconURL({ dynamic: true }))
                            .setDescription(`Información sobre los canales del servidor **${guild.name}**.`)
                            .addFields(
                                { name: 'Total de canales', value: guild.channels.cache.size.toString(), inline: true },
                                { name: '💬 Canales de texto', value: guild.channels.cache.filter(channel => channel.type === 0).size.toString(), inline: true },
                                { name: '🔊 Canales de voz', value: guild.channels.cache.filter(channel => channel.type === 2).size.toString(), inline: true },
                                { name: '📢 Canales de anuncios', value: guild.channels.cache.filter(channel => channel.type === 5).size.toString(), inline: true },
                                { name: '🎭 Canales de escenario', value: guild.channels.cache.filter(channel => channel.type === 13).size.toString(), inline: true },
                                { name: '📁 Categorías', value: guild.channels.cache.filter(channel => channel.type === 4).size.toString(), inline: true },
                                { name: '🔗 Canales de enlace', value: guild.channels.cache.filter(channel => channel.type === 10).size.toString(), inline: true },
                                { name: '🧵 Hilos activos', value: guild.threads.cache.filter(thread => !thread.archived).size.toString(), inline: true }
                            )
                            .setColor(COLOR)
                            .setTimestamp();

                        await i.editReply({ embeds: [embedCanales] });
                    } else if (i.customId === 'roles') {
                        const roles = guild.roles.cache.sort((a, b) => b.position - a.position).map(role => role.toString());
                        const embedRoles = new EmbedBuilder()
                            .setTitle(`🎭 Roles | ${guild.name}`)
                            .setThumbnail(guild.iconURL({ dynamic: true }))
                            .setDescription(`Lista de roles del servidor **${guild.name}** (${guild.roles.cache.size} roles).\n\n${roles.join(', ')}`)
                            .setColor(COLOR)
                            .setTimestamp()
                            .setFooter({ text: `Mostrando todos los roles. Puede haber limitaciones en la visualización si hay demasiados roles.` });

                        await i.editReply({ embeds: [embedRoles] });
                    } else if (i.customId === 'configuracion') {
                        const embedConfiguracion = new EmbedBuilder()
                            .setTitle(`🔧 Configuración | ${guild.name}`)
                            .setThumbnail(guild.iconURL({ dynamic: true }))
                            .setDescription(`Aquí tienes configuración sobre el servidor **${guild.name}**.`)
                            .addFields(
                                { name: '🔒 Nivel de verificación', value: guild.verificationLevel.toString(), inline: true },
                                { name: '📢 Notificaciones predeterminadas', value: guild.defaultMessageNotifications.toString(), inline: true },
                                { name: '🔞 Filtro de contenido explícito', value: guild.explicitContentFilter.toString(), inline: true },
                                { name: '⏰ Tiempo de inactividad del AFK', value: `${guild.afkTimeout / 60} minutos`, inline: true },
                                { name: '📍 Canal de AFK', value: guild.afkChannel ? `<#${guild.afkChannel.id}>` : 'Ninguno', inline: true },
                                { name: '📜 Canal de reglas', value: guild.rulesChannel ? `<#${guild.rulesChannel.id}>` : 'Ninguno', inline: true },
                                { name: '📣 Canal de actualizaciones públicas', value: guild.publicUpdatesChannel ? `<#${guild.publicUpdatesChannel.id}>` : 'Ninguno', inline: true },
                                { name: '👋 Canal de bienvenida del sistema', value: guild.systemChannel ? `<#${guild.systemChannel.id}>` : 'Ninguno', inline: true },
                                { name: '✨ Funciones del sistema', value: guild.systemChannelFlags.toArray().join(', ') || 'Ninguna', inline: false },
                                { name: '🤝 Es Partner', value: guild.partnered ? 'Sí' : 'No', inline: true },
                                { name: '✅ Está verificado', value: guild.verified ? 'Sí' : 'No', inline: true },
                                { name: ' vanityURL', value: guild.vanityURL || 'Ninguno', inline: true }
                            )
                            .setColor(COLOR)
                            .setTimestamp();

                        await i.editReply({ embeds: [embedConfiguracion] });
                    } else if (i.customId === 'owner-info') {
                        const memberOwner = await guild.members.fetch(owner.id);
                        const embedOwner = new EmbedBuilder()
                            .setTitle(`👑 Información del Dueño | ${owner.username}`)
                            .setThumbnail(owner.displayAvatarURL({ dynamic: true, size: 1024 }))
                            .setDescription(`Información sobre el dueño del servidor **${guild.name}**: **${owner.tag}**.`)
                            .addFields(
                                { name: '👤 Nombre de usuario', value: owner.username, inline: true },
                                { name: '#️⃣ Tag', value: owner.discriminator, inline: true },
                                { name: '🆔 ID', value: owner.id, inline: false },
                                { name: '🗓️ Cuenta creada', value: `<t:${Math.floor(owner.createdTimestamp / 1000)}:F>`, inline: true },
                                { name: '📥 Se unió al servidor', value: memberOwner.joinedTimestamp ? `<t:${Math.floor(memberOwner.joinedTimestamp / 1000)}:F>` : 'No disponible', inline: true },
                                { name: '✨ Nitro Booster', value: memberOwner.premiumSinceTimestamp ? `<t:${Math.floor(memberOwner.premiumSinceTimestamp / 1000)}:R>` : 'No', inline: true },
                                { name: '🎨 Color del rol', value: memberOwner.displayHexColor !== '#000000' ? memberOwner.displayHexColor : 'Ninguno', inline: true },
                                { name: '🎭 Roles', value: memberOwner.roles.cache.size > 1 ? memberOwner.roles.cache.filter(r => r.id !== guild.id).map(r => r.toString()).join(', ') : 'Ninguno', inline: false }
                            )
                            .setColor(COLOR)
                            .setTimestamp();

                        await i.editReply({ embeds: [embedOwner] });
                    } else if (i.customId === 'copyId') {
                        await i.user.send(`La ID del servidor es: ${guild.id}`);
                        await i.reply({ content: '¡La ID del servidor ha sido enviada a tus mensajes directos!', ephemeral: true });
                    }
                } catch (error) {
                    console.error('Error handling button interaction:', error);
                    await i.reply({ content: 'Hubo un error al procesar tu solicitud.', ephemeral: true });
                }
            });
        } catch (error) {
            console.error('Error fetching guild owner:', error);
            await interaction.reply({ content: 'Hubo un error al obtener la información del dueño del servidor.', ephemeral: true });
        }
    }
};