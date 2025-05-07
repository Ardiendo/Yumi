const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, userMention, PermissionsBitField } = require('discord.js');
const path = require('node:path');
const fs = require('node:fs');

const logDirectory = path.join(__dirname, '..', 'logs');
const logFilePath = path.join(logDirectory, 'bot_log.log');
if (!fs.existsSync(logDirectory)) { fs.mkdirSync(logDirectory, { recursive: true }); }
function logToFile(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}\n`;
    fs.appendFile(logFilePath, logEntry, err => {
        if (err) { console.error('Error al escribir en el archivo de registro:', err); }
    });
    console.log(`[LOG] ${message}`);
}
function truncateString(str, num) {
    if (!str) return 'Ninguno';
    if (str.length <= num) { return str; }
    return str.slice(0, num - 3) + '...';
}

const statusMap = {
    online: '🟢 En línea',
    idle: '🌙 Ausente',
    dnd: '⛔ No molestar',
    offline: '⚪ Desconectado',
    invisible: '⚪ Desconectado'
};

const activityTypeMap = {
    0: 'Jugando a',
    1: 'Transmitiendo',
    2: 'Escuchando',
    3: 'Viendo',
    4: 'Personalizado:',
    5: 'Compitiendo en'
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('usinf')
        .setDescription('👤 | Muestra información detallada sobre un usuario')
        .addUserOption(option =>
            option.setName('usuario')
                .setDescription('El usuario del que deseas obtener información')
                .setRequired(false)
        ),

    async execute(interaction) {
        if (!interaction.inGuild()) {
            return interaction.reply({ content: "Este comando solo funciona en servidores.", ephemeral: true });
        }

        await interaction.deferReply();

        const targetUser = interaction.options.getUser('usuario') || interaction.user;
        let member;

        try {
            member = await interaction.guild.members.fetch({ user: targetUser.id, force: true });
        } catch (error) {
            logToFile(`Error al hacer fetch del miembro ${targetUser.id} en guild ${interaction.guild.id}: ${error}`);
            console.error("Error fetching member:", error);
            const errorEmbed = new EmbedBuilder()
               .setColor('Red')
               .setTitle('❌ Error')
               .setDescription(`No se pudo obtener la información del miembro ${userMention(targetUser.id)} en este servidor. Es posible que ya no esté aquí.`);
            return interaction.editReply({ embeds: [errorEmbed] });
        }

        const userAvatarURL = targetUser.displayAvatarURL({ dynamic: true, size: 128 });

        const generateGeneralInfoEmbed = (user) => {
            const isBot = user.bot ? 'Sí ✅' : 'No ❌';
            const userFlags = user.flags?.toArray() || [];
            const isVerifiedBot = userFlags.includes('VerifiedBot');
            const isVerifiedDeveloper = userFlags.includes('VerifiedDeveloper');

            return new EmbedBuilder()
                .setColor('#0099ff')
                .setAuthor({ name: `Información General: ${user.tag}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                .setThumbnail(userAvatarURL)
                .addFields(
                    { name: '🆔 ID Usuario', value: `\`${user.id}\``, inline: true },
                    { name: '🏷️ Tag Completo', value: `\`${user.tag}\``, inline: true },
                    { name: '🤖 Bot', value: isBot, inline: true },
                    { name: '✅ Bot Verificado', value: isVerifiedBot ? 'Sí' : 'No', inline: true },
                    { name: '🛠️ Dev Verificado', value: isVerifiedDeveloper ? 'Sí' : 'No', inline: true },
                    { name: '📅 Cuenta Creada', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F> (<t:${Math.floor(user.createdTimestamp / 1000)}:R>)`, inline: false }
                )
                .setTimestamp();
        };

        const generateServerInfoEmbed = (user, member) => {
             const joinedTimestamp = member.joinedTimestamp;
             const timeoutTimestamp = member.communicationDisabledUntilTimestamp;

            return new EmbedBuilder()
                .setColor('#1c87c9')
                .setAuthor({ name: `Información del Servidor: ${user.tag}`, iconURL: member.displayAvatarURL({ dynamic: true }) })
                .setThumbnail(userAvatarURL)
                .addFields(
                    { name: '📝 Apodo', value: member.nickname || '`Ninguno`', inline: true },
                    { name: '🎨 Color Rol', value: `\`${member.displayHexColor}\``, inline: true },
                    { name: '👑 Rol más Alto', value: member.roles.highest?.toString() || '`Ninguno`', inline: true },
                    { name: '📅 Se Unió', value: joinedTimestamp ? `<t:${Math.floor(joinedTimestamp / 1000)}:F> (<t:${Math.floor(joinedTimestamp / 1000)}:R>)` : '`No disponible`', inline: false },
                    { name: '⏰ Silenciado Hasta', value: timeoutTimestamp ? `<t:${Math.floor(timeoutTimestamp / 1000)}:F> (<t:${Math.floor(timeoutTimestamp / 1000)}:R>)` : '`No está silenciado`', inline: false },
                    { name: '🚀 Booster', value: member.premiumSinceTimestamp ? `Desde <t:${Math.floor(member.premiumSinceTimestamp / 1000)}:R>` : '`No`', inline: true }
                )
                .setTimestamp();
        };

        const generateRolesInfoEmbed = (user, member) => {
            const roles = member.roles.cache
                .filter(role => role.id !== interaction.guild.id)
                .sort((a, b) => b.position - a.position)
                .map(role => role.toString());
            const roleCount = roles.length;

            return new EmbedBuilder()
                .setColor('#a832a8')
                .setAuthor({ name: `Roles: ${user.tag}`, iconURL: member.displayAvatarURL({ dynamic: true }) })
                .setThumbnail(userAvatarURL)
                .setTitle(`🎭 Roles (${roleCount})`)
                .setDescription(roleCount > 0 ? truncateString(roles.join(', '), 4000) : '`No tiene roles asignados (aparte de @everyone).`')
                .setTimestamp();
        };

        const generatePresenceInfoEmbed = (user, member) => {
            const presence = member?.presence;
            const status = presence?.status || 'offline';
            const statusText = statusMap[status] || '❓ Desconocido';

            let activitiesText = '`Ninguna`';
            if (presence?.activities?.length > 0) {
                activitiesText = presence.activities.map(act => {
                    const typeText = activityTypeMap[act.type] || 'Actividad';
                    let activityString = `${typeText}: **${act.name || 'N/A'}**`;
                    if (act.details) activityString += `\n*${act.details}*`;
                    if (act.state) activityString += `\n*${act.state}*`;
                     if (act.type === 1 && act.url) activityString += `\n[Ver Stream](${act.url})`;
                    return activityString;
                }).join('\n\n') || '`Ninguna`';
                 activitiesText = truncateString(activitiesText, 1020);
            }

            const clientStatus = presence?.clientStatus;
            const devices = clientStatus ? Object.keys(clientStatus).map(d => d.charAt(0).toUpperCase() + d.slice(1)).join(', ') : '`N/A`';

            return new EmbedBuilder()
                .setColor(status === 'online' ? '#43b581' : status === 'idle' ? '#faa61a' : status === 'dnd' ? '#f04747' : '#747f8d')
                .setAuthor({ name: `Presencia: ${user.tag}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                .setThumbnail(userAvatarURL)
                .addFields(
                    { name: 'Estado', value: statusText, inline: true },
                    { name: 'Dispositivo(s)', value: devices, inline: true },
                    { name: 'Actividades', value: activitiesText, inline: false }
                )
                .setTimestamp();
        };

        const generateAccountInfoEmbed = (user) => {
             const userFlags = user.flags?.toArray() || [];
             const flagString = userFlags.length > 0 ? userFlags.map(flag => `\`${flag}\``).join(', ') : '`Ninguno`';

            return new EmbedBuilder()
                .setColor('#5865f2')
                .setAuthor({ name: `Información de la Cuenta: ${user.tag}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                .setThumbnail(userAvatarURL)
                .addFields(
                    { name: '🌐 Idioma Preferido', value: user.locale ? `\`${user.locale}\`` : '`No especificado`', inline: true },
                    { name: '🔗 Perfil Directo', value: `[discord.com/users/${user.id}](https://discord.com/users/${user.id})`, inline: false},
                    { name: '🏳️ Flags de Usuario', value: truncateString(flagString, 1024), inline: false }
                )
                .setImage(user.bannerURL({ dynamic: true, size: 512 }))
                .setTimestamp();
        };

        const mainMenuEmbed = new EmbedBuilder()
            .setColor('#ff00ff')
            .setAuthor({ name:`Información de: ${targetUser.tag}`, iconURL: targetUser.displayAvatarURL({ dynamic: true })})
            .setDescription(`Información detallada sobre ${userMention(targetUser.id)}. Haz clic en los botones para navegar por las categorías.`)
            .addFields({ name: '\u200B', value: `**ID:** \`${targetUser.id}\``})
            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true, size: 512 }))
            .setTimestamp()
            .setFooter({ text: `Solicitado por: ${interaction.user.tag}` });

        const mainMenuRow = new ActionRowBuilder()
            .addComponents(
                 new ButtonBuilder().setCustomId('usinf_general').setLabel('General').setStyle(ButtonStyle.Primary).setEmoji('👤'),
                 new ButtonBuilder().setCustomId('usinf_server').setLabel('Servidor').setStyle(ButtonStyle.Primary).setEmoji('🏢'),
                 new ButtonBuilder().setCustomId('usinf_roles').setLabel('Roles').setStyle(ButtonStyle.Primary).setEmoji('🎭'),
                 new ButtonBuilder().setCustomId('usinf_presence').setLabel('Presencia').setStyle(ButtonStyle.Primary).setEmoji('🚦'),
                 new ButtonBuilder().setCustomId('usinf_account').setLabel('Cuenta').setStyle(ButtonStyle.Primary).setEmoji('🔒')
            );

        const additionalInfoRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setLabel('Ver Avatar')
                    .setStyle(ButtonStyle.Link)
                    .setURL(targetUser.displayAvatarURL({ dynamic: true, size: 1024 }))
                    .setEmoji('🖼️'),
                new ButtonBuilder()
                    .setLabel('Copiar ID')
                    .setStyle(ButtonStyle.Secondary)
                    .setCustomId('usinf_copyid')
                    .setEmoji('🆔')
            );
        if (targetUser.banner) {
            additionalInfoRow.addComponents(
                new ButtonBuilder()
                    .setLabel('Ver Banner')
                    .setStyle(ButtonStyle.Link)
                    .setURL(targetUser.bannerURL({ dynamic: true, size: 1024 }))
                    .setEmoji('✨')
            );
        }

        const createBackButton = () => new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('usinf_back')
                    .setLabel('Volver al Menú')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⬅️')
            );

        let replyMessage;
         try {
             await interaction.editReply({ embeds: [mainMenuEmbed], components: [mainMenuRow, additionalInfoRow] });
             replyMessage = await interaction.fetchReply();
         } catch (error) {
             logToFile(`Error enviando/obteniendo respuesta inicial usinf: ${error}`);
             console.error("Error sending/fetching initial usinf reply:", error);
              try {
                 await interaction.editReply({ content: "Error al mostrar la información del usuario.", embeds:[], components:[] });
             } catch(e){}
             return;
         }

        if (!interaction.channel) {
            logToFile(`Error: interaction.channel no disponible en usinf`);
            if(replyMessage) await replyMessage.edit({ components: [] }).catch(()=>{});
            return;
        }

        const filter = i => i.user.id === interaction.user.id && i.customId.startsWith('usinf_');
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 120000 });

        collector.on('collect', async i => {
            try {
                await i.deferUpdate();
                const action = i.customId.split('_')[1];

                if (action === 'general') {
                    await i.editReply({ embeds: [generateGeneralInfoEmbed(targetUser)], components: [createBackButton(), additionalInfoRow] });
                } else if (action === 'server') {
                    await i.editReply({ embeds: [generateServerInfoEmbed(targetUser, member)], components: [createBackButton(), additionalInfoRow] });
                } else if (action === 'roles') {
                    await i.editReply({ embeds: [generateRolesInfoEmbed(targetUser, member)], components: [createBackButton(), additionalInfoRow] });
                } else if (action === 'presence') {
                     if (!member.presence && !interaction.guild.members.me?.permissions.has(PermissionsBitField.Flags.Administrator)) {
                         await i.followUp({ content: "⚠️ No puedo ver la presencia detallada. Asegúrate de que el Intent `GUILD_PRESENCES` esté activado para el bot.", ephemeral: true});
                         return;
                     } else if (!member.presence) {
                         await i.followUp({ content: "No se pudo obtener la información de presencia.", ephemeral: true});
                          return;
                     }
                    await i.editReply({ embeds: [generatePresenceInfoEmbed(targetUser, member)], components: [createBackButton(), additionalInfoRow] });
                } else if (action === 'account') {
                    await i.editReply({ embeds: [generateAccountInfoEmbed(targetUser)], components: [createBackButton(), additionalInfoRow] });
                } else if (action === 'copyid') {
                    await i.followUp({ content: `ID Copiado: \`${targetUser.id}\``, ephemeral: true });
                } else if (action === 'back') {
                    await i.editReply({ embeds: [mainMenuEmbed], components: [mainMenuRow, additionalInfoRow] });
                }
            } catch (error) {
                 logToFile(`Error procesando botón ${i.customId} en usinf: ${error}`);
                 console.error("Error handling usinf button:", error);
                 if (!i.replied && !i.deferred) {
                     try { await i.reply({ content: 'Error al cambiar de categoría.', ephemeral: true }); } catch {}
                 } else {
                     try { await i.followUp({ content: 'Error al cambiar de categoría.', ephemeral: true }); } catch {}
                 }
            }
        });

        collector.on('end', async collected => {
            logToFile(`Collector usinf finalizado. Recogidas ${collected.size} interacciones.`);
            if (!replyMessage) return;

            try {
                const message = await interaction.fetchReply().catch(() => null);
                if (!message || !message.components || message.components.length === 0) return;

                const disabledComponents = message.components.map(row => {
                    const newRow = ActionRowBuilder.from(row);
                    newRow.components.forEach(component => {
                         if (component instanceof ButtonBuilder) {
                            component.setDisabled(true);
                         }
                    });
                    return newRow;
                });
                await message.edit({ components: disabledComponents });
            } catch (error) {
                logToFile(`Error desactivando componentes usinf: ${error.message}`);
                console.error("Error disabling components on usinf command end:", error);
                 await replyMessage.edit({ components: [] }).catch(()=>{});
            }
        });
    }
};