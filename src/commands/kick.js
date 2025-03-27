const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField, ActionRowBuilder, StringSelectMenuBuilder, ComponentType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('🚪 Expulsa a un usuario o bot del servidor.')
        .addUserOption(option =>
            option.setName('usuario')
                .setDescription('Usuario o bot a expulsar')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('razon')
                .setDescription('Razón de la expulsión')
                .setRequired(false)),

    async execute(interaction) {
        
        if (!interaction.member.permissions.has(PermissionsBitField.Flags.KickMembers)) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚫 Permiso Denegado')
                    .setDescription('No tienes permiso para usar este comando. Necesitas el permiso de **Expulsar Miembros**.')
                    .setColor(0xff0000)
                    .setTimestamp()
                    .setFooter({ text: 'Solicita permisos a un administrador.' })],
                ephemeral: true
            });
        }

        
        const user = interaction.options.getUser('usuario');
        const reason = interaction.options.getString('razon') || 'No se proporcionó una razón';

       
        if (!interaction.guild.members.me.permissions.has(PermissionsBitField.Flags.KickMembers)) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚫 Sin Permisos')
                    .setDescription('No tengo permisos para expulsar usuarios.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

      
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
                    .setDescription('No puedes expulsar a un administrador.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

        
        if (member.roles.highest.position >= interaction.guild.members.me.roles.highest.position) {
            return await interaction.reply({
                embeds: [new EmbedBuilder()
                    .setTitle('🚨 Error')
                    .setDescription('No puedo expulsar a este usuario porque tiene un rol igual o superior al mío.')
                    .setColor(0xff0000)
                    .setTimestamp()],
                ephemeral: true
            });
        }

        
        const kickOptions = [
            {
                label: 'Expulsar',
                description: 'Expulsar al usuario del servidor.',
                value: 'kick',
                emoji: '🚪',
            },
            {
                label: 'Cancelar',
                description: 'Cancelar la acción de expulsión.',
                value: 'cancel',
                emoji: '❌',
            },
        ];

        const row = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('kick_options')
                    .setPlaceholder('Selecciona una opción')
                    .addOptions(kickOptions)
            );

        
        const initialEmbed = new EmbedBuilder()
            .setTitle('🚪 Confirmación de Expulsión')
            .setDescription(`¿Estás seguro de que quieres expulsar a **${user.tag}**?`)
            .setColor(0x0099ff)
            .setTimestamp();

        const response = await interaction.reply({ embeds: [initialEmbed], components: [row], ephemeral: true, fetchReply: true });

        const filter = i => i.customId === 'kick_options' && i.user.id === interaction.user.id;

        try {
            const collected = await response.awaitMessageComponent({ filter, time: 60000, componentType: ComponentType.StringSelect });

            const selectedOption = collected.values[0];

            if (selectedOption === 'cancel') {
                await collected.update({ content: '✅ Operación de expulsión cancelada.', embeds: [], components: [] });
                return;
            }

            try {
                await member.kick(reason);

                const successEmbed = new EmbedBuilder()
                    .setTitle('🚪 Usuario Expulsado')
                    .setDescription(`El usuario **${user.tag}** ha sido expulsado del servidor.`)
                    .addFields(
                        { name: 'Razón:', value: `📜 | ${reason}`, inline: false },
                        { name: 'Expulsado por:', value: `👤 | ${interaction.user.tag}`, inline: true }
                    )
                    .setColor(0x00ff00)
                    .setTimestamp()
                    .setFooter({ text: `Expulsión ejecutada correctamente | ${user.tag}`, iconURL: interaction.client.user.displayAvatarURL() });

                await collected.update({ embeds: [successEmbed], components: [] });

            } catch (kickError) {
                console.error('Error al expulsar al usuario:', kickError);
                await collected.update({ content: 'Hubo un error al intentar expulsar al usuario.', embeds: [], components: [] });
            }

        } catch (timeoutError) {
            await interaction.editReply({ content: '⏳ Tiempo de espera agotado. No se seleccionó ninguna opción.', embeds: [], components: [] });
        }
    }
};
