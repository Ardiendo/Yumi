
const { SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,PermissionsBitField, ChannelType,RoleSelectMenuBuilder} = require('discord.js');
const autoroleConfig = require('../autoroleConfig.js');

function logToFile(message) { console.log(`[LOG] ${message}`); } 


module.exports = {
    data: new SlashCommandBuilder()
        .setName('autoroles')
        .setDescription('🔧 Configura el sistema de asignación automática de roles.')
        .setDefaultMemberPermissions(PermissionsBitField.Flags.Administrator)
        .setDMPermission(false),

    async execute(interaction) {
        if (!interaction.inGuild()) {
            return interaction.reply({ content: "Este comando solo funciona en servidores.", ephemeral: true });
        }

        if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return interaction.reply({ content: "Necesitas permisos de Administrador para usar este comando.", ephemeral: true });
        }

        const guildId = interaction.guild.id;
        let currentConfig = autoroleConfig.getConfig(guildId);

        const generateMainEmbed = (config) => {
            const userRole = config.userRoleId ? interaction.guild.roles.cache.get(config.userRoleId) : null;
            const botRole = config.botRoleId ? interaction.guild.roles.cache.get(config.botRoleId) : null;

            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle('⚙️ Configuración de Autoroles')
                .setDescription('Aquí puedes configurar los roles que se asignarán automáticamente a los nuevos miembros.')
                .addFields(
                    {
                        name: '👤 Autorol para Usuarios',
                        value: `**Estado:** ${config.userAutoroleEnabled ? '✅ Activado' : '❌ Desactivado'}\n` +
                               `**Rol Asignado:** ${userRole ? userRole.toString() : '`Ninguno`'}`,
                        inline: true
                    },
                    {
                        name: '🤖 Autorol para Bots',
                        value: `**Estado:** ${config.botAutoroleEnabled ? '✅ Activado' : '❌ Desactivado'}\n` +
                               `**Rol Asignado:** ${botRole ? botRole.toString() : '`Ninguno`'}`,
                        inline: true
                    },
                    {
                        name: '\u200B',
                        value: 'Usa los botones y menús de abajo para modificar la configuración.'
                    }
                )
                .setFooter({ text: `Servidor: ${interaction.guild.name}`, iconURL: interaction.guild.iconURL({ dynamic: true }) })
                .setTimestamp();
            return embed;
        };

        const generateMainButtons = () => {
            return new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('autorole_toggle_user')
                        .setLabel('Usuarios On/Off')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('👤'),
                    new ButtonBuilder()
                        .setCustomId('autorole_toggle_bot')
                        .setLabel('Bots On/Off')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('🤖'),
                    new ButtonBuilder()
                        .setCustomId('autorole_set_user_role')
                        .setLabel('Elegir Rol Usuario')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🔧'),
                    new ButtonBuilder()
                        .setCustomId('autorole_set_bot_role')
                        .setLabel('Elegir Rol Bot')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🔧'),
                     new ButtonBuilder()
                        .setCustomId('autorole_reset')
                        .setLabel('Resetear')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🗑️'),
                );
        };

        const generateRoleSelect = (type) => {
             return new ActionRowBuilder()
                .addComponents(
                    new RoleSelectMenuBuilder()
                        .setCustomId(`autorole_select_${type}_role_menu`)
                        .setPlaceholder(`Selecciona el rol para ${type === 'user' ? 'usuarios' : 'bots'}...`)
                        .setMinValues(0)
                        .setMaxValues(1),
                );
        };

        await interaction.reply({
            embeds: [generateMainEmbed(currentConfig)],
            components: [generateMainButtons()],
            ephemeral: true
        });

        const filter = i => i.user.id === interaction.user.id && i.customId.startsWith('autorole_');

        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 300000 });

        collector.on('collect', async i => {
            await i.deferUpdate();

            currentConfig = autoroleConfig.getConfig(guildId);
            let configChanged = false;
            let feedbackMessage = "";
            let showRoleSelect = null;

            try {
                if (i.isButton()) {
                    const action = i.customId.split('_')[2];
                    const target = i.customId.split('_')[3];

                    if (action === 'toggle') {
                        if (target === 'user') {
                            currentConfig.userAutoroleEnabled = !currentConfig.userAutoroleEnabled;
                            feedbackMessage = `✅ Sistema de autorol para usuarios ${currentConfig.userAutoroleEnabled ? 'activado' : 'desactivado'}.`;
                        } else if (target === 'bot') {
                            currentConfig.botAutoroleEnabled = !currentConfig.botAutoroleEnabled;
                            feedbackMessage = `✅ Sistema de autorol para bots ${currentConfig.botAutoroleEnabled ? 'activado' : 'desactivado'}.`;
                        }
                        configChanged = true;
                    } else if (action === 'set') {
                        showRoleSelect = target;
                        feedbackMessage = `Selecciona el rol deseado para ${target === 'user' ? 'usuarios' : 'bots'} usando el menú de abajo. Puedes deseleccionar para quitar el rol.`

                    } else if (action === 'reset') {
                        autoroleConfig.deleteConfig(guildId);
                        currentConfig = autoroleConfig.getConfig(guildId);
                         feedbackMessage = '🗑️ ¡Configuración de autoroles reseteada para este servidor!';
                    }
                }

                if (i.isRoleSelectMenu()) {
                    const type = i.customId.includes('_user_') ? 'user' : 'bot';
                    const selectedRoleId = i.values.length > 0 ? i.values[0] : null;

                     if(selectedRoleId) {
                         const selectedRole = interaction.guild.roles.cache.get(selectedRoleId);
                         const botMember = await interaction.guild.members.fetch(interaction.client.user.id);
                         const botHighestRole = botMember.roles.highest;

                         if (!selectedRole) {
                             feedbackMessage = '❌ Error: El rol seleccionado ya no existe.';
                         } else if (selectedRole.managed) {
                              feedbackMessage = '❌ Error: No puedes asignar roles gestionados por integraciones (como bots).';
                         } else if (selectedRole.position >= botHighestRole.position) {
                             feedbackMessage = `❌ Error: No puedo asignar el rol "${selectedRole.name}" porque es igual o más alto que mi rol más alto (${botHighestRole.name}).`;
                         } else {
                             if (type === 'user') {
                                currentConfig.userRoleId = selectedRoleId;
                                feedbackMessage = selectedRoleId ? `✅ Rol para usuarios establecido a ${selectedRole.toString()}.` : `✅ Rol para usuarios quitado.`;
                            } else {
                                currentConfig.botRoleId = selectedRoleId;
                                feedbackMessage = selectedRoleId ? `✅ Rol para bots establecido a ${selectedRole.toString()}.` : `✅ Rol para bots quitado.`;
                            }
                            configChanged = true;
                         }
                     } else {
                          if (type === 'user') {
                            currentConfig.userRoleId = null;
                            feedbackMessage = `✅ Rol para usuarios quitado.`;
                          } else {
                            currentConfig.botRoleId = null;
                            feedbackMessage = `✅ Rol para bots quitado.`;
                          }
                          configChanged = true;
                     }
                }

                if (configChanged) {
                    autoroleConfig.setConfig(guildId, currentConfig);
                }

                const mainEmbed = generateMainEmbed(currentConfig);
                const mainButtons = generateMainButtons();
                const components = [mainButtons];
                 if(showRoleSelect){
                    components.push(generateRoleSelect(showRoleSelect));
                 }

                await interaction.editReply({
                    embeds: [mainEmbed],
                    components: components,
                    ephemeral: true
                });

                 if (feedbackMessage) {
                    await i.followUp({ content: feedbackMessage, ephemeral: true });
                 }

            } catch (error) {
                console.error('[Autorole Command] Error en collector:', error);
                logToFile(`[Autorole Command] Error en collector para guild ${guildId}: ${error}`);
                try {
                    await i.followUp({ content: '❌ Ocurrió un error al procesar tu acción.', ephemeral: true });
                } catch (e) {
                     console.error('[Autorole Command] Error al enviar mensaje de error en collector:', e);
                }
            }
        });

        collector.on('end', collected => {
            logToFile(`Collector de autoroles finalizado para guild ${guildId}. ${collected.size} interacciones recogidas.`);
            const expiredEmbed = generateMainEmbed(currentConfig);
            expiredEmbed.setFooter({ text: `Servidor: ${interaction.guild.name} | Sesión de configuración expirada. Ejecuta /autoroles de nuevo si necesitas cambios.`, iconURL: interaction.guild.iconURL({ dynamic: true }) });

             const disabledComponents = interaction.message.components.map(row => {
                 const newRow = ActionRowBuilder.from(row);
                 newRow.components.forEach(component => {
                      if (component instanceof ButtonBuilder || component instanceof RoleSelectMenuBuilder) {
                         component.setDisabled(true);
                      }
                 });
                 return newRow;
             });

            interaction.editReply({ embeds: [expiredEmbed], components: disabledComponents }).catch(err => {
                 logToFile(`[Autorole Command] Error al editar mensaje tras expirar collector en guild ${guildId}: ${err}`);
            });
        });
    },
};