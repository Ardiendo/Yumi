const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const { createTicketChannel, sendTicketWelcome } = require('../utils/ticketManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('tickets')
        .setDescription('Administra el sistema de tickets (crear, cerrar, panel, añadir/eliminar usuarios).'),

    async execute(interaction) {
        const config = interaction.client.config || {};
        const cfg = {
            rolSoporte: config.rolSoporte || null,
            categoriaTickets: config.categoriaTickets || null,
            mensajeBienvenida: config.mensajeBienvenida || null,
        };

        try {
            const mainEmbed = new EmbedBuilder()
                .setColor(0x5865F2)
                .setTitle('🎫 Sistema de Tickets')
                .setDescription('Selecciona una acción del menú desplegable.')
                .setThumbnail(interaction.client.user.displayAvatarURL())
                .setTimestamp();

            const menu = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('ticket-menu')
                    .setPlaceholder('Selecciona una acción')
                    .addOptions([
                        { label: 'Crear Ticket', description: 'Crea un nuevo ticket de soporte', value: 'create', emoji: '📩' },
                        { label: 'Cerrar Ticket', description: 'Cierra el ticket actual', value: 'close', emoji: '🔒' },
                        { label: 'Añadir Usuario', description: 'Añade un usuario al ticket', value: 'add', emoji: '➕' },
                        { label: 'Eliminar Usuario', description: 'Elimina un usuario del ticket', value: 'remove', emoji: '➖' },
                        { label: 'Panel de Tickets', description: 'Crea un panel de tickets en este canal', value: 'panel', emoji: '📋' },
                    ])
            );

            const response = await interaction.reply({
                embeds: [mainEmbed],
                components: [menu],
                flags: 64,
            });

            const collector = response.createMessageComponentCollector({
                componentType: ComponentType.StringSelect,
                time: 60000,
            });

            collector.on('collect', async (i) => {
                if (i.user.id !== interaction.user.id) {
                    await i.reply({ content: '❌ No puedes usar este menú.', flags: 64 }).catch(() => {});
                    return;
                }
                switch (i.values[0]) {
                    case 'create': {
                        const ticketChannel = await createTicketChannel(interaction.guild, interaction.user, cfg);
                        await sendTicketWelcome(ticketChannel, interaction.user, cfg.mensajeBienvenida);
                        await i.update({ content: `✅ Ticket creado: ${ticketChannel}`, embeds: [], components: [] });
                        break;
                    }
                    case 'close':
                        if (!interaction.channel.name.startsWith('ticket-')) {
                            await i.update({ content: '❌ Este comando solo puede usarse en un canal de ticket.', embeds: [], components: [] });
                            return;
                        }
                        const closeEmbed = new EmbedBuilder()
                            .setColor(0xED4245)
                            .setTitle('🔒 Ticket Cerrado')
                            .setDescription(`Ticket cerrado por ${interaction.user}`)
                            .setTimestamp();
                        await interaction.channel.send({ embeds: [closeEmbed] });
                        setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
                        await i.update({ content: 'Cerrando ticket en 5 segundos...', embeds: [], components: [] });
                        break;

                    case 'add':
                        if (!interaction.channel.name.startsWith('ticket-')) {
                            await i.update({ content: '❌ Solo en un canal de ticket.', embeds: [], components: [] });
                            return;
                        }
                        const members = interaction.guild.members.cache.filter(m => !m.user.bot).first(25);
                        if (members.size === 0) {
                            await i.update({ content: '❌ No hay usuarios disponibles.', embeds: [], components: [] });
                            return;
                        }
                        const userSelect = new ActionRowBuilder().addComponents(
                            new StringSelectMenuBuilder()
                                .setCustomId('add-user')
                                .setPlaceholder('Selecciona un usuario')
                                .addOptions(members.map(m => ({ label: m.user.username, value: m.id, emoji: '👤' })))
                        );
                        await i.update({ content: 'Selecciona el usuario a añadir:', components: [userSelect] });
                        break;

                    case 'remove':
                        if (!interaction.channel.name.startsWith('ticket-')) {
                            await i.update({ content: '❌ Solo en un canal de ticket.', embeds: [], components: [] });
                            return;
                        }
                        const allowed = interaction.channel.permissionOverwrites.cache.filter(p => p.type === 1);
                        if (allowed.size === 0) {
                            await i.update({ content: '❌ No hay usuarios que eliminar del ticket.', embeds: [], components: [] });
                            return;
                        }
                        const removeSelect = new ActionRowBuilder().addComponents(
                            new StringSelectMenuBuilder()
                                .setCustomId('remove-user')
                                .setPlaceholder('Selecciona un usuario')
                                .addOptions(
                                    allowed.first(25).map(p => ({
                                        label: interaction.guild.members.cache.get(p.id)?.user.username || 'Usuario',
                                        value: p.id,
                                        emoji: '👤',
                                    }))
                                )
                        );
                        await i.update({ content: 'Selecciona el usuario a eliminar:', components: [removeSelect] });
                        break;

                    case 'panel':
                        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
                            await i.update({ content: '❌ No tienes permisos para crear paneles.', embeds: [], components: [] });
                            return;
                        }
                        const panelEmbed = new EmbedBuilder()
                            .setColor(0x5865F2)
                            .setTitle('🎫 Sistema de Tickets')
                            .setDescription('Haz clic en el botón de abajo para abrir un ticket. Un miembro del equipo te atenderá.')
                            .addFields(
                                { name: '📝 Uso', value: 'Consulta, reporte o solicitud de ayuda.' },
                                { name: '⚠️ Importante', value: 'No abuses del sistema.' }
                            )
                            .setTimestamp();
                        const createButton = new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setCustomId('create-ticket')
                                .setLabel('Crear Ticket')
                                .setStyle(ButtonStyle.Primary)
                                .setEmoji('📩')
                        );
                        await interaction.channel.send({ embeds: [panelEmbed], components: [createButton] });
                        await i.update({ content: '✅ Panel de tickets creado.', embeds: [], components: [] });
                        break;
                }
            });

            collector.on('end', () => {
                menu.components[0].setDisabled(true);
                interaction.editReply({ components: [menu] }).catch(() => {});
            });
        } catch (error) {
            console.error(error);
            await interaction.reply({ content: 'Hubo un error al ejecutar el comando.', flags: 64 }).catch(() => {});
        }
    },
};
