const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('radmin')
        .setDescription('⚙️ Menú de administración del servidor.')
        .setDefaultMemberPermissions(0)
        .setDMPermission(false),

    async execute(interaction) {
        if (!await checkPermissions(interaction)) return;

        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('⚙️ Menú de Administración')
            .setDescription('Selecciona una opción para gestionar el servidor:')
            .addFields(
                { name: '🛠 Roles', value: 'Crear o eliminar roles.', inline: true },
                { name: '📁 Canales', value: 'Crear o eliminar canales.', inline: true }
            )
            .setFooter({ text: 'Sistema de Administración - Yumi Bot', iconURL: interaction.client.user.displayAvatarURL() });

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('admin-menu')
            .setPlaceholder('Selecciona una opción...')
            .addOptions([
                { label: 'Crear Rol', value: 'create_role', emoji: '➕' },
                { label: 'Eliminar Rol', value: 'delete_role', emoji: '➖' },
                { label: 'Crear Canal', value: 'create_channel', emoji: '📂' },
                { label: 'Eliminar Canal', value: 'delete_channel', emoji: '🗑️' }
            ]);

        const cancelButton = new ButtonBuilder()
            .setCustomId('cancel-admin')
            .setLabel('Cancelar')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('❌');

        const row1 = new ActionRowBuilder().addComponents(selectMenu);
        const row2 = new ActionRowBuilder().addComponents(cancelButton);

        const message = await interaction.reply({
            embeds: [embed],
            components: [row1, row2],
            ephemeral: true
        });

        const filter = i => i.user.id === interaction.user.id;
        const collector = message.createMessageComponentCollector({ filter, time: 30000 });

        collector.on('collect', async i => {
            if (i.customId === 'cancel-admin') {
                await i.deferUpdate();
                await interaction.editReply({
                    embeds: [new EmbedBuilder()
                        .setColor('#FF0000')
                        .setTitle('❌ Acción Cancelada')
                        .setDescription('Has cancelado la administración del servidor.')
                    ],
                    components: []
                });
                collector.stop();
                return;
            }

            if (i.customId === 'admin-menu') {
                let modal;
                let modalId;
                let modalTitle;
                let textInputLabel;
                let textInputPlaceholder;

                switch (i.values[0]) {
                    case 'create_role':
                        modalId = 'create-role-modal';
                        modalTitle = 'Crear Nuevo Rol';
                        textInputLabel = 'Nombre del Rol';
                        textInputPlaceholder = 'Ejemplo: Moderador';
                        break;
                    case 'delete_role':
                        modalId = 'delete-role-modal';
                        modalTitle = 'Eliminar Rol';
                        textInputLabel = 'Nombre del Rol a Eliminar';
                        textInputPlaceholder = 'Ejemplo: Moderador';
                        break;
                    case 'create_channel':
                        modalId = 'create-channel-modal';
                        modalTitle = 'Crear Nuevo Canal';
                        textInputLabel = 'Nombre del Canal';
                        textInputPlaceholder = 'Ejemplo: general';
                        break;
                    case 'delete_channel':
                        modalId = 'delete-channel-modal';
                        modalTitle = 'Eliminar Canal';
                        textInputLabel = 'Nombre del Canal a Eliminar';
                        textInputPlaceholder = 'Ejemplo: general';
                        break;
                }

                modal = new ModalBuilder()
                    .setCustomId(modalId)
                    .setTitle(modalTitle)
                    .addComponents(
                        new ActionRowBuilder().addComponents(
                            new TextInputBuilder()
                                .setCustomId('text-input')
                                .setLabel(textInputLabel)
                                .setPlaceholder(textInputPlaceholder)
                                .setStyle(TextInputStyle.Short)
                                .setRequired(true)
                        )
                    );

                try {
                    await i.showModal(modal);
                } catch (error) {
                    console.error('Error al mostrar el modal:', error);
                    await i.reply({
                        content: '❌ Algo ha fallado. Inténtalo de nuevo.',
                        ephemeral: true
                    });
                }
            }
        });

        collector.on('end', () => {
            interaction.editReply({ components: [] }).catch(() => {});
        });

        const modalFilter = i => i.customId.endsWith('-modal') && i.user.id === interaction.user.id;
        interaction.client.on('modalSubmit', async i => {
            if (modalFilter(i)) {
                await i.deferUpdate();
                const roleOrChannelName = i.fields.getTextInputValue('text-input');

                if (!roleOrChannelName || roleOrChannelName.length > 100) {
                    return await i.reply({ content: '❌ El nombre no puede estar vacío o exceder 100 caracteres.', ephemeral: true });
                }

                try {
                    if (i.customId === 'create-role-modal') {
                        if (interaction.guild.me.roles.highest.position <= interaction.guild.roles.cache.find(r => r.name === roleOrChannelName)?.position) {
                            return await i.reply({ content: '❌ No puedo crear este rol debido a la jerarquía.', ephemeral: true });
                        }

                        const role = await interaction.guild.roles.create({
                            name: roleOrChannelName,
                            reason: 'Rol creado por el bot.'
                        });
                        await i.reply({ content: `✅ Rol **${role.name}** creado.`, ephemeral: true });
                    } else if (i.customId === 'delete-role-modal') {
                        const role = interaction.guild.roles.cache.find(r => r.name === roleOrChannelName);
                        if (role) {
                            if (interaction.guild.me.roles.highest.position <= role.position) {
                                return await i.reply({ content: '❌ No puedo eliminar este rol debido a la jerarquía.', ephemeral: true });
                            }

                            await role.delete('Rol eliminado por el bot.');
                            await i.reply({ content: `✅ Rol **${roleOrChannelName}** eliminado.`, ephemeral: true });
                        } else {
                            await i.reply({ content: `❌ Rol **${roleOrChannelName}** no encontrado.`, ephemeral: true });
                        }
                    } else if (i.customId === 'create-channel-modal') {
                        const channel = await interaction.guild.channels.create(roleOrChannelName, {
                            type: 'GUILD_TEXT',
                            reason: 'Canal creado por el bot.'
                        });
                        await i.reply({ content: `✅ Canal **${channel.name}** creado.`, ephemeral: true });
                    } else if (i.customId === 'delete-channel-modal') {
                        const channel = interaction.guild.channels.cache.find(c => c.name === roleOrChannelName);
                        if (channel) {
                            await channel.delete('Canal eliminado por el bot.');
                            await i.reply({ content: `✅ Canal **${roleOrChannelName}** eliminado.`, ephemeral: true });
                        } else {
                            await i.reply({ content: `❌ Canal **${roleOrChannelName}** no encontrado.`, ephemeral: true });
                        }
                    }
                } catch (error) {
                    console.error('Error al gestionar rol/canal:', error);
                    await i.reply({ content: '❌ Ocurrió un error al gestionar el rol/canal. Inténtalo de nuevo.', ephemeral: true });
                }
            }
        });
    }
};

async function checkPermissions(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
        await sendErrorEmbed(interaction, 'Permiso Denegado 🚫', 'No tienes permiso para usar este comando. Necesitas el permiso de **Gestionar Roles** para ejecutar esta acción.', 'Solicita permisos a un administrador.');
        return false;
    }

    if (!interaction.guild.members.me.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
        await sendErrorEmbed(interaction, 'Error 🚨', '❌ No tengo permiso para manipular roles en este servidor.', 'Contacta a un administrador para otorgarme los permisos necesarios.');
        return false;
    }

    return true;
}

function sendErrorEmbed(interaction, title, description, footer) {
    const errorEmbed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(description)
        .setColor(0xFF0000)
        .setTimestamp()
        .setFooter({ text: footer });
    return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
}