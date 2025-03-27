const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField, ActionRowBuilder, StringSelectMenuBuilder, ComponentType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('🔨 Banea a un usuario o bot del servidor.')
        .addUserOption(option =>
            option.setName('usuario')
                .setDescription('Usuario o bot a banear')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('razon')
                .setDescription('Razón del baneo')
                .setRequired(false)),

    async execute(interaction) {
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.BanMembers)) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚫 Permiso Denegado')
                    .setDescription('No tienes permiso para usar este comando. Necesitas el permiso de **Banear Miembros**.')
                    .setColor(0xff0000)
                    .setTimestamp()
                    .setFooter({ text: 'Solicita permisos a un administrador.' })],
                ephemeral: true
            });
        }

        if (!interaction.guild.members.me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚫 Sin Permisos')
                    .setDescription('No tengo permisos para banear usuarios.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

        const user = interaction.options.getUser('usuario');
        const reason = interaction.options.getString('razon') || 'No se proporcionó una razón';
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);

        if (!member) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚨 Usuario no encontrado')
                    .setDescription('El usuario especificado no está en este servidor.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

        if (member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚨 Error')
                    .setDescription('No puedes banear a un administrador.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

        if (member.roles.highest.position >= interaction.guild.members.me.roles.highest.position) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚨 Error')
                    .setDescription('No puedo banear a este usuario porque tiene un rol igual o superior al mío.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

        const banOptions = [
            { label: 'Baneo Permanente', description: 'Banear permanentemente.', value: 'permanent', emoji: '🔨' },
            { label: 'Baneo Temporal (7 días)', description: 'Banear por 7 días.', value: '7days', emoji: '⏳' },
            { label: 'Baneo Temporal (1 día)', description: 'Banear por 1 día.', value: '1day', emoji: '⏱️' },
            { label: 'Cancelar', description: 'Cancelar la acción.', value: 'cancel', emoji: '❌' }
        ];

        const row = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId('ban_options')
                .setPlaceholder('Selecciona una opción de baneo')
                .addOptions(banOptions)
        );

        const initialEmbed = new EmbedBuilder()
            .setTitle('🔨 Opciones de Baneo')
            .setDescription(`Selecciona una opción para el baneo de **${user.tag}**.`)
            .setColor(0x0099ff);

        const response = await interaction.reply({ embeds: [initialEmbed], components: [row], ephemeral: true, fetchReply: true });

        try {
            const collected = await response.awaitMessageComponent({ filter: i => i.customId === 'ban_options' && i.user.id === interaction.user.id, time: 60000, componentType: ComponentType.StringSelect });
            const selectedOption = collected.values[0];

            if (selectedOption === 'cancel') {
                return await collected.update({ content: '✅ Operación de baneo cancelada.', embeds: [], components: [] });
            }

            const banDuration = selectedOption === '7days' ? 7 : selectedOption === '1day' ? 1 : 0;

            await member.ban({ reason, days: banDuration });

            await collected.update({
                embeds: [new EmbedBuilder()
                    .setTitle('🔨 Usuario Baneado')
                    .setDescription(`El usuario **${user.tag}** ha sido baneado del servidor.`)
                    .addFields(
                        { name: 'Razón:', value: `📜 | ${reason}`, inline: false },
                        { name: 'Baneado por:', value: `👤 | ${interaction.user.tag}`, inline: true },
                        { name: 'Duración:', value: banDuration ? `${banDuration} días` : 'Permanente', inline: true }
                    )
                    .setColor(0xff0000)
                    .setTimestamp()
                    .setFooter({ text: `Ban ejecutado correctamente | ${user.tag}`, iconURL: interaction.client.user.displayAvatarURL() })
                ],
                components: []
            });

        } catch (error) {
            await interaction.editReply({ content: '⏳ Tiempo de espera agotado. No se seleccionó ninguna opción.', embeds: [], components: [] });
        }
    }
};
