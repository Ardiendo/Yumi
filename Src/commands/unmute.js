const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('🔊 Desmutea a un miembro del servidor.')
    .addUserOption(option =>
      option.setName('miembro')
        .setDescription('El miembro que deseas desmutear')
        .setRequired(true)
    ),
  async execute(interaction) {
    const guild = interaction.guild;
    const member = interaction.options.getMember('miembro');

    if (!interaction.member.permissions.has(PermissionsBitField.Flags.MuteMembers)) {
      return interaction.reply({
        content: `**❌ Error**: No tienes permiso para desmutear miembros. **🚫**`,
        ephemeral: true
      });
    }

    if (!member.moderatable) {
      return interaction.reply({
        content: `**❌ Error**: No tengo permiso para desmutear a este miembro. **🤷‍♂️**`,
        ephemeral: true
      });
    }

    if (!member.isCommunicationDisabled()) {
      return interaction.reply({
        content: `**❌ Error**: Este miembro no está muteado. **😐**`,
        ephemeral: true
      });
    }

    try {
      await member.timeout(null); 

      const embed = new EmbedBuilder()
        .setTitle('**✅ Desmuteado con éxito!**')
        .setThumbnail(`${guild.iconURL()}`)
        .setDescription(`El miembro **${member.user.username}** ha sido desmuteado con éxito. **🎉**`)
        .setColor('#00FF00') 
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('Error al desmutear al miembro:', error);
      await interaction.reply({
        content: 'Hubo un error al intentar desmutear al miembro.',
        ephemeral: true
      });
    }
  }
};
