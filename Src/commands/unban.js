const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } = require('discord.js');


module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('🎉 Desbanea a un usuario del servidor.')
    .addStringOption(option => 
      option.setName('usuario')
        .setDescription('ID del usuario a desbanear')
        .setRequired(true))
    .addStringOption(option => 
      option.setName('razon')
        .setDescription('Razón del desbaneo')
        .setRequired(false)),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.BanMembers)) {
      const embed = new EmbedBuilder()
        .setTitle('Permiso Denegado 🚫')
        .setDescription('No tienes permiso para usar este comando. Necesitas el permiso de **Desbanear Miembros** para ejecutar esta acción.')
        .setColor(0xff0000)
        .setTimestamp()
        .setFooter({ text: 'Solicita permisos a un administrador.' });
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const userId = interaction.options.getString('usuario');
    const reason = interaction.options.getString('razon') || 'No se proporcionó una razón';

    try {
      const banList = await interaction.guild.bans.fetch();
      const bannedUser = banList.get(userId);

      if (!bannedUser) {
        const embed = new EmbedBuilder()
          .setTitle('Error 🚨')
          .setDescription('El usuario especificado no está baneado en este servidor. Verifica el ID del usuario correctamente.')
          .setColor(0xff0000)
          .setTimestamp()
          .setFooter({ text: 'Verifica la información del usuario.' });
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      await interaction.guild.bans.remove(userId, reason);

      const embed = new EmbedBuilder()
        .setTitle('Usuario Desbaneado 🎉')
        .setDescription(`El usuario **${bannedUser.user.tag}** ha sido desbaneado del servidor.`)
        .addFields(
          { name: 'Razón:', value: `📜 | ${reason}`, inline: false },
          { name: 'Desbaneado por:', value: `👤 | ${interaction.user.tag}`, inline: true }
        )
        .setColor(0x00ff00)
        .setTimestamp()
        .setFooter({
          text: `Unban ejecutado correctamente | ${bannedUser.user.tag}`,
          iconURL: interaction.client.user.displayAvatarURL({ size: 32, format: 'png' }),
        });
      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Error al desbanear al usuario:', error);
      const embed = new EmbedBuilder()
        .setTitle('Error 🚨')
        .setDescription('Hubo un error al intentar desbanear al usuario. Asegúrate de que tengo permisos adecuados y vuelve a intentarlo.')
        .setColor(0xffa500)
        .setTimestamp()
        .setFooter({ text: 'Si el problema persiste, contacta con un administrador.' });
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }
};
