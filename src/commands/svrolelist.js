const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const path = require('node:path');
const fs = require('node:fs');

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
    console.log(`[LOG] ${message}`);
}

function truncateString(str, num) {
    if (!str) return 'N/A';
    if (str.length <= num) {
        return str;
    }
    return str.slice(0, num - 3) + '...';
}

const ROLES_PER_PAGE = 15;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('svrolelist')
        .setDescription('📜 Muestra la lista paginada de roles del servidor (ordenados por jerarquía).'),

    async execute(interaction) {
        if (!interaction.guild) {
            return interaction.reply({ content: 'Este comando solo puede usarse en un servidor.', ephemeral: true });
        }

        await interaction.deferReply();

        const guild = interaction.guild;
        const user = interaction.user;
        let owner;

        try {
            owner = await guild.fetchOwner();
        } catch (error) {
            logToFile(`Error al obtener el dueño del servidor ${guild.id} en svrolelist: ${error}`);
            console.error('Error fetching owner:', error);
        }

        const roles = guild.roles.cache
            .filter(role => role.id !== guild.id)
            .sort((a, b) => b.position - a.position)
            .map(role => {
                 const colorHex = role.hexColor !== '#000000' ? ` \`(${role.hexColor})\`` : '';
                 return `${role.toString()}${colorHex} (ID: \`${role.id}\`)`;
            });

        if (roles.length === 0) {
            const noRolesEmbed = new EmbedBuilder()
                .setColor('Red')
                .setTitle(`📜 Roles en ${guild.name}`)
                .setDescription('Este servidor no tiene roles configurados (aparte de @everyone).')
                .setTimestamp();
            return interaction.editReply({ embeds: [noRolesEmbed] });
        }

        const totalPages = Math.ceil(roles.length / ROLES_PER_PAGE);
        let currentPage = 0;

        const generateEmbed = (page) => {
            const start = page * ROLES_PER_PAGE;
            const end = start + ROLES_PER_PAGE;
            const currentRoles = roles.slice(start, end);

            return new EmbedBuilder()
                .setTitle(`📜 Roles en ${guild.name} (${roles.length} total)`)
                .setDescription(`Mostrando roles ordenados por jerarquía.\n\n${currentRoles.join('\n')}`)
                .setColor('#FFA500')
                .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
                .setFooter({ text: `Página ${page + 1} de ${totalPages} | Solicitado por ${user.tag}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                .setTimestamp();
        };

        const generateButtons = (page) => {
            return new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('rolelist_prev')
                        .setLabel('◀️ Anterior')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(page === 0),
                    new ButtonBuilder()
                        .setCustomId('rolelist_page')
                        .setLabel(`${page + 1}/${totalPages}`)
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(true),
                    new ButtonBuilder()
                        .setCustomId('rolelist_next')
                        .setLabel('Siguiente ▶️')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(page >= totalPages - 1),
                    new ButtonBuilder()
                        .setCustomId('rolelist_myroles')
                        .setLabel('Mis Roles')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('👤'),
                    new ButtonBuilder()
                        .setCustomId('rolelist_owner')
                        .setLabel('Dueño')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('👑')
                        .setDisabled(!owner)
                );
        };

        let replyMessage;

        try {
            await interaction.editReply({
                embeds: [generateEmbed(currentPage)],
                components: [generateButtons(currentPage)]
            });
            replyMessage = await interaction.fetchReply();
        } catch (error) {
            logToFile(`Error al enviar/obtener respuesta inicial de svrolelist en ${guild.id}: ${error}`);
            console.error("Error sending/fetching initial role list reply:", error);
             try {
                 await interaction.editReply({ content: "Error al generar la lista de roles.", embeds: [], components: [] });
             } catch(e) {}
            return;
        }

        if (!interaction.channel) {
             logToFile(`Error: interaction.channel no disponible en svrolelist para guild ${guild.id}`);
             if (replyMessage) await replyMessage.edit({ components: [] }).catch(()=>{});
             return;
        }

        const filter = i => i.user.id === interaction.user.id && i.customId.startsWith('rolelist_');
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 120000 });

        collector.on('collect', async i => {
            try {
                const action = i.customId.split('_')[1];

                if (action === 'next') {
                    if (currentPage < totalPages - 1) {
                        currentPage++;
                        await i.update({
                            embeds: [generateEmbed(currentPage)],
                            components: [generateButtons(currentPage)]
                        });
                    } else {
                         await i.deferUpdate();
                    }
                } else if (action === 'prev') {
                    if (currentPage > 0) {
                        currentPage--;
                         await i.update({
                            embeds: [generateEmbed(currentPage)],
                            components: [generateButtons(currentPage)]
                        });
                    } else {
                         await i.deferUpdate();
                    }
                 } else if (action === 'myroles') {
                     await i.deferUpdate();
                     const member = i.member;
                     if (!member) {
                         await i.followUp({ content: 'No pude encontrar tu información de miembro.', ephemeral: true });
                         return;
                     }
                     const userRoles = member.roles.cache
                         .filter(role => role.id !== guild.id)
                         .sort((a, b) => b.position - a.position)
                         .map(role => `${role.toString()} (ID: \`${role.id}\`)`);

                     const userRolesEmbed = new EmbedBuilder()
                         .setAuthor({ name: `Roles de ${member.displayName}`, iconURL: user.displayAvatarURL({ dynamic: true }) })
                         .setDescription(userRoles.length > 0 ? truncateString(userRoles.join('\n'), 4000) : 'No tienes roles asignados (aparte de @everyone).')
                         .setColor(member.displayHexColor || '#99aab5')
                         .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
                         .addFields(
                              { name: '👤 Usuario', value: `${user.tag} (\`${user.id}\`)`, inline: true },
                              { name: '🗓️ Cuenta Creada', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>`, inline: true },
                              { name: '📥 Miembro Desde', value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'N/A', inline: true }
                          )
                         .setTimestamp();

                     await i.followUp({ embeds: [userRolesEmbed], ephemeral: true });

                 } else if (action === 'owner') {
                    await i.deferUpdate();
                     if (!owner) {
                         await i.followUp({ content: 'Hubo un problema al obtener la información del dueño anteriormente.', ephemeral: true });
                         return;
                     }

                      let memberOwner;
                      try {
                          memberOwner = await guild.members.fetch(owner.id);
                      } catch (err) {
                          logToFile(`Error fetching owner member data ${owner.id} in guild ${guild.id} (svrolelist): ${err}`);
                          console.error("Error fetching owner member data:", err);
                      }

                      const ownerRoles = memberOwner ? memberOwner.roles.cache
                          .filter(r => r.id !== guild.id)
                          .sort((a, b) => b.position - a.position)
                          .map(r => r.toString())
                          .join(', ') : 'Roles no disponibles';

                      const embedOwner = new EmbedBuilder()
                          .setAuthor({ name: `👑 Dueño: ${owner.user.tag}`, iconURL: owner.user.displayAvatarURL({ dynamic: true }) })
                          .setThumbnail(owner.user.displayAvatarURL({ dynamic: true, size: 256 }))
                          .setColor(memberOwner?.displayHexColor || '#99aab5')
                          .addFields(
                              { name: '👤 Usuario', value: `${owner.user.username} (\`${owner.id}\`)`, inline: true },
                              { name: '#️⃣ Tag', value: `#${owner.user.discriminator === '0' ? '(nuevo)' : owner.user.discriminator}`, inline: true },
                              { name: '🗓️ Cuenta Creada', value: `<t:${Math.floor(owner.user.createdTimestamp / 1000)}:F>`, inline: true },
                              { name: '📥 Se Unió', value: memberOwner?.joinedTimestamp ? `<t:${Math.floor(memberOwner.joinedTimestamp / 1000)}:R>` : 'No disponible', inline: true },
                              { name: '🎭 Roles', value: truncateString(ownerRoles, 1020) || 'Ninguno', inline: false }
                          )
                          .setTimestamp();

                      await i.followUp({ embeds: [embedOwner], ephemeral: true });
                  } else if (action === 'page') {
                      await i.deferUpdate();
                  }

            } catch (error) {
                logToFile(`Error procesando interacción de botón (${i.customId}) en svrolelist en ${guild?.id}: ${error}`);
                console.error('Error during role list button interaction:', error);
                if (!i.replied && !i.deferred) {
                     await i.reply({ content: 'Ocurrió un error al procesar tu acción.', ephemeral: true }).catch(e => logToFile(`Error sending ephemeral error reply: ${e}`));
                 } else {
                     await i.followUp({ content: 'Ocurrió un error al procesar tu acción.', ephemeral: true }).catch(e => logToFile(`Error sending follow-up error message: ${e}`));
                 }
            }
        });

        collector.on('end', collected => {
            logToFile(`Collector de svrolelist finalizado en ${guild.id}. ${collected.size} interacciones recogidas.`);

            if (!replyMessage || !replyMessage.components || replyMessage.components.length === 0) {
                 logToFile(`No hay mensaje de respuesta o componentes para desactivar en svrolelist end (${guild.id}).`);
                 return;
            }

            try {
                 const disabledComponents = replyMessage.components.map(row => {
                     const newRow = ActionRowBuilder.from(row);
                     newRow.components.forEach(component => {
                         if (typeof component.setDisabled === 'function') {
                             component.setDisabled(true);
                         }
                     });
                     return newRow;
                 });

                 replyMessage.edit({ components: disabledComponents }).catch(err => {
                     logToFile(`Error al desactivar botones de svrolelist (message.edit) en ${guild.id} después del timeout: ${err.message}`);
                     console.error("Error disabling buttons after timeout (editing message):", err);
                 });
             } catch(mapError) {
                  logToFile(`Error al mapear/deshabilitar componentes en svrolelist end (${guild.id}): ${mapError.message}`);
                  console.error("Error mapping/disabling components:", mapError);
                   replyMessage.edit({ components: [] }).catch(e => {});
             }
        });
    }
};