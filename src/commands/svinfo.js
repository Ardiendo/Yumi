const {SlashCommandBuilder, EmbedBuilder, ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelType, GuildVerificationLevel, GuildExplicitContentFilter,GuildDefaultMessageNotifications,GuildPremiumTier,SystemChannelFlagsBitField } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');


const logDirectory = path.join(__dirname, '..', 'logs');
const logFilePath = path.join(logDirectory, 'bot_log.log'); 


if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory, { recursive: true });
}

function logToFile(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${message}\n`;
    fs.appendFile(logFilePath, logEntry, err => {
        if (err) {
            console.error('Error al escribir en el archivo de registro:', err);
        }
    });
}


const verificationLevels = {
    [GuildVerificationLevel.None]: 'Ninguno',
    [GuildVerificationLevel.Low]: 'Bajo (Email verificado)',
    [GuildVerificationLevel.Medium]: 'Medio (Registrado > 5 min)',
    [GuildVerificationLevel.High]: 'Alto (Miembro > 10 min)',
    [GuildVerificationLevel.VeryHigh]: 'Muy Alto (Teléfono verificado)'
};

const explicitContentFilters = {
    [GuildExplicitContentFilter.Disabled]: 'Desactivado',
    [GuildExplicitContentFilter.MembersWithoutRoles]: 'Miembros sin roles',
    [GuildExplicitContentFilter.AllMembers]: 'Todos los miembros'
};

const defaultMessageNotifications = {
    [GuildDefaultMessageNotifications.AllMessages]: 'Todos los mensajes',
    [GuildDefaultMessageNotifications.OnlyMentions]: 'Solo @menciones'
};

const premiumTiers = {
    [GuildPremiumTier.None]: 'Nivel 0',
    [GuildPremiumTier.Tier1]: 'Nivel 1',
    [GuildPremiumTier.Tier2]: 'Nivel 2',
    [GuildPremiumTier.Tier3]: 'Nivel 3'
};


function truncateString(str, num) {
    if (str.length <= num) {
        return str;
    }
    return str.slice(0, num - 3) + '...';
}


module.exports = {
    data: new SlashCommandBuilder()
        .setName('svinfo')
        .setDescription('ℹ️ Muestra información detallada sobre el servidor.'),

    async execute(interaction) {
        
        if (!interaction.guild) {
            return interaction.reply({ content: 'Este comando solo puede usarse en un servidor.', ephemeral: true });
        }
        const guild = interaction.guild;

     
        let owner;
        try {
            owner = await guild.fetchOwner();
        } catch (error) {
            logToFile(`Error al obtener el dueño del servidor ${guild.id}: ${error}`);
            console.error('Error fetching owner:', error);
            owner = { id: 'Desconocido', user: { tag: 'Desconocido', username: 'Desconocido', displayAvatarURL: () => null, createdTimestamp: Date.now() } }; 
             return interaction.reply({ content: 'No pude obtener la información del dueño del servidor. Inténtalo de nuevo más tarde.', ephemeral: true });
        }

        
        const initialEmbed = new EmbedBuilder()
            .setTitle(`🏠 Información del Servidor | ${guild.name}`)
            .setThumbnail(guild.iconURL({ dynamic: true, size: 512 })) // Tamaño ajustado
            .setDescription(`Haz clic en los botones para ver información detallada sobre **${guild.name}**.`)
            .setColor('#FFA500')
            .setTimestamp()
            .setFooter({ text: `Solicitado por ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });

       
        const buttonsRow1 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId('svinfo_general').setLabel('General').setStyle(ButtonStyle.Primary).setEmoji('🏠'),
                new ButtonBuilder().setCustomId('svinfo_stats').setLabel('Estadísticas').setStyle(ButtonStyle.Secondary).setEmoji('📊'),
                new ButtonBuilder().setCustomId('svinfo_channels').setLabel('Canales').setStyle(ButtonStyle.Secondary).setEmoji('#️⃣'),
                new ButtonBuilder().setCustomId('svinfo_roles').setLabel('Roles').setStyle(ButtonStyle.Secondary).setEmoji('🎭'),
                new ButtonBuilder().setCustomId('svinfo_config').setLabel('Configuración').setStyle(ButtonStyle.Secondary).setEmoji('🔧')
            );

        const buttonsRow2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId('svinfo_owner').setLabel('Dueño').setStyle(ButtonStyle.Success).setEmoji('👑'),
                new ButtonBuilder().setCustomId('svinfo_copyId').setLabel('Copiar ID Servidor').setStyle(ButtonStyle.Danger).setEmoji('📋')
            );

       
        if (guild.iconURL()) {
            buttonsRow2.addComponents(
                new ButtonBuilder()
                    .setURL(guild.iconURL({ format: 'png', size: 1024 }))
                    .setLabel('Icono')
                    .setStyle(ButtonStyle.Link)
                    .setEmoji('🖼️')
            );
        } else {
            logToFile(`El servidor ${guild.name} (${guild.id}) no tiene un icono.`);
        }
         
        if (guild.bannerURL()) {
             buttonsRow2.addComponents(
                new ButtonBuilder()
                    .setURL(guild.bannerURL({ format: 'png', size: 1024 }))
                    .setLabel('Banner')
                    .setStyle(ButtonStyle.Link)
                    .setEmoji(' banners') 
             );
        }


       
        try {
            await interaction.reply({ embeds: [initialEmbed], components: [buttonsRow1, buttonsRow2] });
        } catch (error) {
            logToFile(`Error al enviar la respuesta inicial de svinfo en ${guild.id}: ${error}`);
            console.error("Error replying initially:", error);
           
            return;
        }

       
        const filter = i => i.user.id === interaction.user.id && i.customId.startsWith('svinfo_');
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 120000 }); 

        collector.on('collect', async i => {
            try {
                 
                 await i.deferUpdate();

                const section = i.customId.split('_')[1]; 

                let updatedEmbed = new EmbedBuilder()
                    .setColor('#FFA500')
                    .setTimestamp()
                    .setFooter({ text: `Solicitado por ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
                    .setThumbnail(guild.iconURL({ dynamic: true, size: 512 })); 

                switch (section) {
                    case 'general':
                        updatedEmbed
                            .setTitle(`🏠 Información General | ${guild.name}`)
                            .addFields(
                                { name: '🆔 ID Servidor', value: guild.id, inline: true },
                                { name: '👑 Dueño', value: owner ? `<@${owner.id}> (${owner.user.tag})` : 'Desconocido', inline: true },
                                { name: '📆 Creación', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true },
                                { name: '🌐 Región Preferida', value: guild.preferredLocale || 'No especificada', inline: true },
                                { name: '🛡️ Nivel Verificación', value: verificationLevels[guild.verificationLevel] || 'Desconocido', inline: true },
                                { name: '👥 Miembros (aprox)', value: `${guild.memberCount}`, inline: true }, 
                                { name: '📝 Descripción', value: guild.description || 'Sin descripción', inline: false }
                            );
                        break;

                    case 'stats':
                        const members = await guild.members.fetch();
                        const userCount = members.filter(member => !member.user.bot).size;
                        const botCount = members.filter(member => member.user.bot).size;
                        const onlineCount = members.filter(member => member.presence?.status === 'online').size;
                        const idleCount = members.filter(member => member.presence?.status === 'idle').size;
                        const dndCount = members.filter(member => member.presence?.status === 'dnd').size;
                        const offlineCount = userCount + botCount - (onlineCount + idleCount + dndCount); 

                        updatedEmbed
                            .setTitle(`📊 Estadísticas | ${guild.name}`)
                            .addFields(
                                { name: '👥 Miembros Totales', value: `${guild.memberCount}`, inline: true }, 
                                { name: '👤 Usuarios', value: `${userCount}`, inline: true },
                                { name: '🤖 Bots', value: `${botCount}`, inline: true },
                                { name: '🟢 En línea', value: `${onlineCount}`, inline: true },
                                { name: '🌙 Ausente', value: `${idleCount}`, inline: true },
                                { name: '🔴 No molestar', value: `${dndCount}`, inline: true },
                                { name: '⚪️ Desconectado', value: `${offlineCount}`, inline: true }, 
                                { name: '#️⃣ Canales Totales', value: `${guild.channels.cache.size}`, inline: true },
                                { name: '💬 Texto', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildText).size}`, inline: true },
                                { name: '🔊 Voz', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildVoice).size}`, inline: true },
                                { name: '🎭 Roles', value: `${guild.roles.cache.size}`, inline: true },
                                { name: '😂 Emojis', value: `${guild.emojis.cache.size}`, inline: true },
                                { name: '✨ Stickers', value: `${guild.stickers.cache.size}`, inline: true },
                                { name: '🚀 Nivel Boost', value: premiumTiers[guild.premiumTier] || 'N/A', inline: true },
                                { name: '💎 Boosts', value: `${guild.premiumSubscriptionCount || 0}`, inline: true }
                            )
                            .setFooter({ text: `Recuerda activar Intents para estadísticas precisas. Solicitado por ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });
                        break;

                    case 'channels':
                        updatedEmbed
                            .setTitle(`#️⃣ Canales | ${guild.name}`)
                            .addFields(
                                { name: '💬 Texto', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildText).size}`, inline: true },
                                { name: '🔊 Voz', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildVoice).size}`, inline: true },
                                { name: '📢 Anuncios', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildAnnouncement).size}`, inline: true },
                                { name: '📰 Noticias (Hilos)', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.AnnouncementThread).size}`, inline: true }, // Ejemplo
                                { name: '🧵 Hilos Públicos', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.PublicThread).size}`, inline: true },
                                { name: '🧵 Hilos Privados', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.PrivateThread).size}`, inline: true },
                                { name: '🎤 Escenario', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildStageVoice).size}`, inline: true },
                                { name: '📁 Categorías', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildCategory).size}`, inline: true },
                                { name: '🏛️ Foros', value: `${guild.channels.cache.filter(ch => ch.type === ChannelType.GuildForum).size}`, inline: true }
                                
                            );
                        break;

                    case 'roles':
                        const roles = guild.roles.cache
                            .sort((a, b) => b.position - a.position)
                            .map(role => role.toString());
                        roles.pop(); 

                        const roleList = roles.join(', ');
                        const truncatedRoleList = truncateString(roleList, 4000); 

                        updatedEmbed
                            .setTitle(`🎭 Roles (${guild.roles.cache.size}) | ${guild.name}`)
                            .setDescription(truncatedRoleList || 'No hay roles para mostrar.')
                             .setFooter({ text: `Mostrando roles ordenados por posición. Lista puede estar truncada. Solicitado por ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) });
                        break;

                     case 'config':
                         const systemFlags = new SystemChannelFlagsBitField(guild.systemChannelFlags).toArray();
                         updatedEmbed
                            .setTitle(`🔧 Configuración | ${guild.name}`)
                            .addFields(
                                { name: '🔒 Nivel Verificación', value: verificationLevels[guild.verificationLevel] || 'Desconocido', inline: true },
                                { name: '📢 Notificaciones Msj.', value: defaultMessageNotifications[guild.defaultMessageNotifications] || 'Desconocido', inline: true },
                                { name: '🔞 Filtro Cont. Explícito', value: explicitContentFilters[guild.explicitContentFilter] || 'Desconocido', inline: true },
                                { name: '⏰ Tiempo AFK', value: guild.afkTimeout ? `${guild.afkTimeout / 60} minutos` : 'Desactivado', inline: true },
                                { name: '📍 Canal AFK', value: guild.afkChannel ? `<#${guild.afkChannel.id}>` : 'Ninguno', inline: true },
                                { name: '📜 Canal Reglas', value: guild.rulesChannel ? `<#${guild.rulesChannel.id}>` : 'Ninguno', inline: true },
                                { name: '📣 Canal Actualizaciones Com.', value: guild.publicUpdatesChannel ? `<#${guild.publicUpdatesChannel.id}>` : 'Ninguno', inline: true },
                                { name: '👋 Canal Bienvenida Sistema', value: guild.systemChannel ? `<#${guild.systemChannel.id}>` : 'Ninguno', inline: true },
                                { name: '✨ Flags Canal Sistema', value: systemFlags.length > 0 ? systemFlags.join(', ') : 'Ninguna', inline: false },
                                { name: '🤝 Partner', value: guild.partnered ? 'Sí' : 'No', inline: true },
                                { name: '✅ Verificado', value: guild.verified ? 'Sí' : 'No', inline: true },
                                { name: '🔗 Vanity URL Code', value: guild.vanityURLCode ? `\`${guild.vanityURLCode}\`` : 'Ninguno', inline: true } // Corregido
                            );
                        break;

                    case 'owner':
                         if (!owner) {
                              await i.followUp({ content: 'No se pudo obtener la información del dueño.', ephemeral: true });
                              return; 
                         }
                        
                        let memberOwner;
                        try {
                            memberOwner = await guild.members.fetch(owner.id);
                        } catch (err) {
                             logToFile(`Error fetching owner member data ${owner.id} in guild ${guild.id}: ${err}`);
                             console.error("Error fetching owner member data:", err);
                             memberOwner = null; 
                        }


                        const ownerRoles = memberOwner ? memberOwner.roles.cache
                                .filter(r => r.id !== guild.id) 
                                .sort((a, b) => b.position - a.position)
                                .map(r => r.toString())
                                .join(', ') : 'No disponible';

                        updatedEmbed
                            .setTitle(`👑 Dueño: ${owner.user.tag}`)
                            .setThumbnail(owner.user.displayAvatarURL({ dynamic: true, size: 512 }))
                            .addFields(
                                { name: '👤 Usuario', value: owner.user.username, inline: true },
                                { name: '#️⃣ Tag', value: `#${owner.user.discriminator === '0' ? '(nuevo)' : owner.user.discriminator}`, inline: true }, // Manejo nuevo sistema
                                { name: '🆔 ID', value: owner.id, inline: false },
                                { name: '🗓️ Cuenta Creada', value: `<t:${Math.floor(owner.user.createdTimestamp / 1000)}:F>`, inline: true },
                                { name: '📥 Se Unió', value: memberOwner?.joinedTimestamp ? `<t:${Math.floor(memberOwner.joinedTimestamp / 1000)}:R>` : 'No disponible', inline: true },
                                { name: '✨ Booster', value: memberOwner?.premiumSinceTimestamp ? `<t:${Math.floor(memberOwner.premiumSinceTimestamp / 1000)}:R>` : 'No', inline: true }, // Descomentar si es necesario
                                { name: '🎨 Color Rol', value: memberOwner?.displayHexColor !== '#000000' ? memberOwner.displayHexColor : 'Predeterminado', inline: true },
                                { name: '🎭 Roles', value: truncateString(ownerRoles || 'Ninguno', 1020), inline: false } // Truncar roles del dueño
                            );
                        break;

                    case 'copyId':
                        try {
                            await i.user.send(`🆔 La ID del servidor **${guild.name}** es: \`${guild.id}\``);
                            await i.followUp({ content: '✅ ¡Te he enviado la ID del servidor por mensaje directo!', ephemeral: true });
                        } catch (dmError) {
                            logToFile(`Error al enviar DM a ${i.user.id}: ${dmError}`);
                            await i.followUp({ content: '❌ No pude enviarte un mensaje directo. ¿Tienes los DMs desactivados?', ephemeral: true });
                        }
                       
                        return; 

                    default:
                        
                        logToFile(`CustomId desconocido recibido: ${i.customId}`);
                        await i.followUp({ content: 'Hubo un error procesando tu solicitud.', ephemeral: true });
                        return;

                } 

                
                 await i.editReply({ embeds: [updatedEmbed], components: [buttonsRow1, buttonsRow2] });


            } catch (error) {
                logToFile(`Error procesando interacción de botón (${i.customId}) en ${guild?.id}: ${error}`);
                console.error('Error during button interaction:', error);
                try {
                     
                     if (!i.deferred && !i.replied) {
                         await i.reply({ content: 'Ocurrió un error al procesar tu solicitud.', ephemeral: true });
                     } else {
                        await i.followUp({ content: 'Ocurrió un error al procesar tu solicitud.', ephemeral: true });
                     }
                } catch (followUpError) {
                    logToFile(`Error al enviar mensaje de error de seguimiento a ${i.user.id}: ${followUpError}`);
                }
            }
        });

        collector.on('end', collected => {
            logToFile(`Collector de svinfo finalizado en ${guild.id}. ${collected.size} interacciones recogidas.`);
            
            const disabledRow1 = new ActionRowBuilder().addComponents(
                buttonsRow1.components.map(button => ButtonBuilder.from(button).setDisabled(true))
            );
             const disabledRow2 = new ActionRowBuilder().addComponents(
                buttonsRow2.components.map(button => ButtonBuilder.from(button).setDisabled(true))
             );

            interaction.editReply({ components: [disabledRow1, disabledRow2] }).catch(err => {
                 logToFile(`Error al desactivar botones de svinfo en ${guild.id} después del timeout: ${err}`);
                 console.error("Error disabling buttons after timeout:", err);
            });
        });
    }
};