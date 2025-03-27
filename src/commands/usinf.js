const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('usinf')
        .setDescription('👤| Muestra información detallada sobre un usuario')
        .addUserOption(option =>
            option.setName('usuario')
                .setDescription('El usuario del que deseas obtener información')
        ),

    async execute(interaction, client) {
        const targetUser = interaction.options.getUser('usuario') || interaction.user;
        const member = await interaction.guild.members.fetch(targetUser.id);

        
        const generateGeneralInfoEmbed = (user, member) => {
            const isBot = user.bot ? 'Sí ✅' : 'No ❌';
            const isVerified = user.flags?.has('VerifiedBot') ? 'Sí ✅' : 'No ❌';

            return new EmbedBuilder()
                .setColor(0x0099ff)
                .setTitle(`👤 | General: ${user.username}`)
                .setDescription('Información general del usuario.')
                .addFields(
                    { name: '🆔 | ID de Usuario', value: user.id, inline: true },
                    { name: '🏷️ | Tag', value: `#${user.discriminator}`, inline: true },
                    { name: '🤖 | ¿Es un Bot?', value: isBot, inline: true },
                    { name: '🌟 | Verificado', value: isVerified, inline: true },
                    { name: '📅 | Cuenta Creada', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F> (<t:${Math.floor(user.createdTimestamp / 1000)}:R>)`, inline: false },
                    { name: '🔗 | Perfil', value: `[Ver Perfil](https://discord.com/users/${user.id})`, inline: true },
                )
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 128 }));
        };

        const generateServerInfoEmbed = (user, member) => {
            return new EmbedBuilder()
                .setColor(0x1c87c9)
                .setTitle(`🏢 | Servidor: ${user.username}`)
                .setDescription('Información del usuario en este servidor.')
                .addFields(
                    { name: '📝 | Apodo', value: member.nickname || 'Ninguno', inline: true },
                    { name: '📅 | Se Unió al Servidor', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:F> (<t:${Math.floor(member.joinedTimestamp / 1000)}:R>)`, inline: false },
                    { name: '👑 | Rol más Alto', value: member.roles.highest.toString(), inline: true },
                    { name: '🎨 | Color del Rol', value: member.displayHexColor, inline: true },
                    { name: '⏰ | Timeout Hasta', value: member.communicationDisabledUntilTimestamp ? `<t:${Math.floor(member.communicationDisabledUntilTimestamp / 1000)}:F> (<t:${Math.floor(member.communicationDisabledUntilTimestamp / 1000)}:R>)` : 'No tiene', inline: false },
                )
                .setThumbnail(member.displayAvatarURL({ dynamic: true, size: 128 }));
        };

        const generateRolesInfoEmbed = (user, member) => {
            const roles = member.roles.cache
                .sort((a, b) => b.position - a.position)
                .map(role => role.toString());

            return new EmbedBuilder()
                .setColor(0xa832a8)
                .setTitle(`🎭 | Roles: ${user.username}`)
                .setDescription(`Roles de ${user.username} en este servidor.`)
                .addFields({ name: `Total Roles (${roles.length})`, value: roles.length > 0 ? roles.join(', ') : 'No tiene roles en este servidor.', inline: false })
                .setFooter({ text: `Yumi - Userinfo | ${user.username}` });
        };

        const generatePresenceInfoEmbed = (user, member) => {
            return new EmbedBuilder()
                .setColor(0xf09900)
                .setTitle(`🚦 | Presencia: ${user.username}`)
                .setDescription('Estado y actividades del usuario.')
                .addFields(
                    { name: 'Status', value: member.presence?.status || 'Desconocido', inline: true },
                    { name: 'Actividades', value: member.presence?.activities.length > 0 ? member.presence.activities.map(act => act.name).join(', ') : 'Ninguna', inline: false },
                    // Puedes añadir más detalles sobre las actividades si es necesario
                )
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 128 }));
        };

        const generateAccountInfoEmbed = (user) => {
            return new EmbedBuilder()
                .setColor(0x43b581)
                .setTitle(`🔒 | Cuenta: ${user.username}`)
                .setDescription('Información adicional de la cuenta.')
                .addFields(
                    { name: '🌐 | Locale', value: user.locale || 'No especificado', inline: true },
                    { name: '🏳️‍🌈 | Flags', value: user.flags?.toArray().join(', ') || 'Ninguno', inline: false },
                    // Puedes añadir más información relevante a la cuenta aquí
                )
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 128 }));
        };

        // --- Main Menu Embed ---
        const mainMenuEmbed = new EmbedBuilder()
            .setColor(0xff00ff)
            .setTitle(`👤 | Información de ${targetUser.username}`)
            .setDescription('Selecciona una sección para ver información detallada.')
            .setThumbnail(targetUser.displayAvatarURL({ dynamic: true, size: 512 }))
            .setFooter({ text: `Yumi - Userinfo | ${targetUser.username}` });

        // --- Main Menu Buttons ---
        const generalButton = new ButtonBuilder()
            .setCustomId('general')
            .setLabel('General')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('👤');

        const serverButton = new ButtonBuilder()
            .setCustomId('server')
            .setLabel('Servidor')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🏢');

        const rolesButton = new ButtonBuilder()
            .setCustomId('roles')
            .setLabel('Roles')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎭');

        const presenceButton = new ButtonBuilder()
            .setCustomId('presence')
            .setLabel('Presencia')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🚦');

        const accountButton = new ButtonBuilder()
            .setCustomId('account')
            .setLabel('Cuenta')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🔒');

        const mainMenuRow = new ActionRowBuilder()
            .addComponents(generalButton, serverButton, rolesButton, presenceButton, accountButton);

        // --- Action Row for Additional Info Buttons ---
        const additionalInfoRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setLabel('Enviar Mensaje')
                    .setStyle(ButtonStyle.Primary)
                    .setCustomId('send-message')
                    .setEmoji('✉️'),
                new ButtonBuilder()
                    .setLabel('Ver Avatar')
                    .setStyle(ButtonStyle.Link)
                    .setURL(targetUser.displayAvatarURL({ dynamic: true, size: 512 }))
                    .setEmoji('🖼️'),
                new ButtonBuilder()
                    .setLabel('Copiar ID')
                    .setStyle(ButtonStyle.Secondary)
                    .setCustomId('copy-id')
                    .setEmoji('🆔')
            );

        const initialReply = await interaction.reply({ embeds: [mainMenuEmbed], components: [mainMenuRow, additionalInfoRow] });

        const filter = i => i.user.id === interaction.user.id;
        const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

        collector.on('collect', async i => {
            if (i.customId === 'general') {
                await i.deferUpdate(); 
                await i.editReply({ embeds: [generateGeneralInfoEmbed(targetUser, member)], components: [createBackButton()] });
            } else if (i.customId === 'server') {
                await i.deferUpdate();
                await i.editReply({ embeds: [generateServerInfoEmbed(targetUser, member)], components: [createBackButton()] });
            } else if (i.customId === 'roles') {
                await i.deferUpdate();
                await i.editReply({ embeds: [generateRolesInfoEmbed(targetUser, member)], components: [createBackButton()] });
            } else if (i.customId === 'presence') {
                await i.deferUpdate();
                await i.editReply({ embeds: [generatePresenceInfoEmbed(targetUser, member)], components: [createBackButton()] });
            } else if (i.customId === 'account') {
                await i.deferUpdate();
                await i.editReply({ embeds: [generateAccountInfoEmbed(targetUser)], components: [createBackButton()] });
            } else if (i.customId === 'send-message') {
                await i.reply({ content: `Puedes enviar un mensaje directo a ${targetUser.username} aquí: [Abrir MD](https://discord.com/channels/@me/${targetUser.id})`, ephemeral: true });
            } else if (i.customId === 'copy-id') {
                await i.reply({ content: `ID de ${targetUser.username} copiado: ${targetUser.id}`, ephemeral: true });
            } else if (i.customId === 'back-to-menu') {
                await i.deferUpdate();
                await i.editReply({ embeds: [mainMenuEmbed], components: [mainMenuRow, additionalInfoRow] });
            }
        });

        collector.on('end', () => {
            mainMenuRow.setDisabled(true);
            additionalInfoRow.setDisabled(true);
            initialReply.editReply({ components: [mainMenuRow, additionalInfoRow] }).catch(() => {});
        });
    }
};

function createBackButton() {
  return new ActionRowBuilder()
      .addComponents(
          new ButtonBuilder()
              .setCustomId('back-to-menu')
              .setLabel('Volver al Menú')
              .setStyle(ButtonStyle.Secondary)
              .setEmoji('⬅️')
      );
}