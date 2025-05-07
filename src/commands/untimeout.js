const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('untimeout')
        .setDescription('Quita el timeout a un miembro.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('El usuario a quitar el timeout')
                .setRequired(true)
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
                const selfUntimeoutEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes quitarte el aislamiento a ti mismo.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [selfUntimeoutEmbed], ephemeral: true });
            }

            if (targetUser.id === interaction.client.user.id) {
                const botUntimeoutEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes quitarme el aislamiento.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [botUntimeoutEmbed], ephemeral: true });
            }

            if (!targetMember.isCommunicationDisabled()) {
                const notTimedOutEmbed = new EmbedBuilder()
                    .setTitle('Usuario no aislado')
                    .setDescription(`El usuario ${targetUser.tag} no está actualmente en aislamiento.`)
                    .setColor('#ffff00');
                return await interaction.reply({ embeds: [notTimedOutEmbed], ephemeral: true });
            }

            if (targetMember.permissions.has(PermissionsBitField.Flags.Administrator) && moderator.id !== guild.ownerId) {
                const adminUntimeoutEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes quitar el aislamiento a un administrador.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [adminUntimeoutEmbed], ephemeral: true });
            }

            if (targetMember.roles.highest.position >= interaction.member.roles.highest.position && moderator.id !== guild.ownerId) {
                const higherRoleEmbed = new EmbedBuilder()
                    .setTitle('Acción inválida')
                    .setDescription('No puedes quitar el aislamiento a un miembro con un rol igual o superior al tuyo.')
                    .setColor('#ff0000');
                return await interaction.reply({ embeds: [higherRoleEmbed], ephemeral: true });
            }

            try {
                await targetMember.timeout(null);

                const successEmbed = new EmbedBuilder()
                    .setTitle('Timeout Eliminado')
                    .setDescription(`Se ha eliminado el timeout para el usuario ${targetUser.tag}.`)
                    .addFields(
                        { name: 'Usuario', value: `${targetUser.tag} (${targetUser.id})` },
                        { name: 'Moderador', value: `${moderator.tag} (${moderator.id})` }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();

                await interaction.reply({ embeds: [successEmbed] });

                console.log(`[Untimeout] Timeout eliminado para el usuario ${targetUser.tag} (${targetUser.id}) por ${moderator.tag} (${moderator.id}).`);

            } catch (error) {
                console.error('Error al quitar el timeout:', error);
                const untimeoutFailedEmbed = new EmbedBuilder()
                    .setTitle('Error al quitar el timeout')
                    .setDescription(`Hubo un error al intentar quitar el timeout a ${targetUser.tag}. Asegúrate de que tengo los permisos necesarios.`)
                    .setColor('#ff0000');
                await interaction.reply({ embeds: [untimeoutFailedEmbed], ephemeral: true });
            }

        } catch (error) {
            console.error('Error al ejecutar el comando untimeout:', error);

            const errorEmbed = new EmbedBuilder()
                .setTitle('Error')
                .setDescription('Hubo un error al ejecutar el comando. Por favor, inténtalo de nuevo.')
                .setColor('#ff0000');

            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    },
};