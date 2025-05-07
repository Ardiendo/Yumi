const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Pone a un miembro en aislamiento (Timeout).')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('El usuario a poner en aislamiento')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option.setName('duration')
                .setDescription('Duración del aislamiento en minutos (máximo 28 días)')
                .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Razón del aislamiento')
                .setRequired(false)
        ),

    async execute(interaction) {
        try {
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
                const noPermissionEmbed = new EmbedBuilder()
                    .setTitle('Acceso denegado')
                    .setDescription('No tienes permisos para usar este comando.')
                    .setColor('#ff0000');

                return await interaction.reply({ embeds: [noPermissionEmbed], ephemeral: true });
            }

            const targetUser = interaction.options.getUser('user');
            const duration = interaction.options.getInteger('duration');
            const reason = interaction.options.getString('reason') || 'No especificada';
            const moderator = interaction.user;
            const guild = interaction.guild;

            const targetMember = await guild.members.fetch(targetUser.id);

            if (!targetMember) {
                const notFoundEmbed = new EmbedBuilder()
                    .setTitle('Usuario no encontrado')
                    .setDescription('No se pudo encontrar al usuario especificado en el servidor.')
                    .setColor('#ff0000');

                return await interaction.reply({ embeds: [notFoundEmbed], ephemeral: true });
            }

            if (targetUser.id === moderator.id) {
                const selfTimeoutEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes ponerte en aislamiento a ti mismo.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [selfTimeoutEmbed], ephemeral: true });
            }

            if (targetUser.id === interaction.client.user.id) {
                const botTimeoutEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes ponerme en aislamiento.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [botTimeoutEmbed], ephemeral: true });
            }

            if (targetMember.permissions.has(PermissionsBitField.Flags.Administrator) && moderator.id !== guild.ownerId) {
                const adminTimeoutEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes poner en aislamiento a un administrador.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [adminTimeoutEmbed], ephemeral: true });
            }

            if (targetMember.roles.highest.position >= interaction.member.roles.highest.position && moderator.id !== guild.ownerId) {
                const higherRoleEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes poner en aislamiento a un miembro con un rol igual o superior al tuyo.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [higherRoleEmbed], ephemeral: true });
            }

            if (duration <= 0 || duration > 28 * 24 * 60) {
                const invalidDurationEmbed = new EmbedBuilder()
                    .setTitle('Duración inválida')
                    .setDescription('La duración del aislamiento debe ser mayor que 0 y menor o igual a 28 días.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [invalidDurationEmbed], ephemeral: true });
            }

            const durationMs = duration * 60 * 1000;

            try {
                await targetMember.timeout(durationMs, reason);

                const successEmbed = new EmbedBuilder()
                    .setTitle('Usuario Aislado')
                    .setDescription(`El usuario ${targetUser.tag} ha sido aislado por ${duration} minutos.`)
                    .addFields(
                        { name: 'Razón', value: reason },
                        { name: 'Usuario', value: `${targetUser.tag} (${targetUser.id})` },
                        { name: 'Moderador', value: `${moderator.tag} (${moderator.id})` }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();

                await interaction.reply({ embeds: [successEmbed] });

                console.log(`[Timeout] Usuario ${targetUser.tag} (${targetUser.id}) aislado por ${duration} minutos por ${moderator.tag} (${moderator.id}) con razón: ${reason}`);

            } catch (error) {
                console.error('Error al aplicar el timeout:', error);
                const timeoutFailedEmbed = new EmbedBuilder()
                    .setTitle('Error al aislar')
                    .setDescription(`Hubo un error al intentar aislar a ${targetUser.tag}. Asegúrate de que tengo los permisos necesarios.`)
                    .setColor('#ff0000');
                await interaction.reply({ embeds: [timeoutFailedEmbed], ephemeral: true });
            }

        } catch (error) {
            console.error('Error al ejecutar el comando timeout:', error);

            const errorEmbed = new EmbedBuilder()
                .setTitle('Error')
                .setDescription('Hubo un error al ejecutar el comando. Por favor, inténtalo de nuevo.')
                .setColor('#ff0000');

            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },
};