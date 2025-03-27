const { SlashCommandBuilder,  EmbedBuilder,  ActionRowBuilder,  StringSelectMenuBuilder,  StringSelectMenuOptionBuilder,  ButtonBuilder, ButtonStyle } = require('discord.js');

const Avatar = require('../models/avatar');

async function saveAvatar(userId, avatarURL) {
    try {
        await Avatar.findOneAndUpdate(
            { userId },
            { avatarURL, lastUpdated: new Date() },
            { upsert: true }
        );
        console.log(`✅ Avatar guardado para ${userId}`);
    } catch (err) {
        console.error('❌ Error al guardar avatar:', err);
    }
}


module.exports = {
  data: new SlashCommandBuilder()
      .setName('avatar')
      .setDescription('🖼️ Muestra el avatar de un usuario con más opciones')
      .addUserOption(option => 
          option.setName('user')
              .setDescription('El usuario cuyo avatar quieres ver')
      ),

  async execute(interaction) {
      const user = interaction.options.getUser('user') || interaction.user;
      
      
      const getAvatarURL = (format) => 
          user.displayAvatarURL({ format, dynamic: true, size: 1024 });

      const defaultFormat = user.displayAvatarURL({ dynamic: true }).endsWith('.gif') ? 'gif' : 'png';
      let avatarURL = getAvatarURL(defaultFormat);

      
      const avatarEmbed = new EmbedBuilder()
          .setColor('#ff66b2')
          .setTitle(`🖼️ Avatar de ${user.tag}`)
          .setDescription(`Selecciona un formato en el menú para ver el avatar en diferente calidad.`)
          .setImage(avatarURL)
          .setTimestamp()
          .setFooter({ 
              text: `Solicitado por: ${interaction.user.tag}`,
              iconURL: interaction.user.displayAvatarURL({ dynamic: true })
          });

      
      const selectMenu = new StringSelectMenuBuilder()
          .setCustomId('avatar_format')
          .setPlaceholder('Elige un formato de imagen 📷')
          .addOptions(
              new StringSelectMenuOptionBuilder()
                  .setLabel('PNG')
                  .setValue('png')
                  .setEmoji('🖼️'),
              new StringSelectMenuOptionBuilder()
                  .setLabel('JPG')
                  .setValue('jpg')
                  .setEmoji('🖼️'),
              new StringSelectMenuOptionBuilder()
                  .setLabel('WEBP')
                  .setValue('webp')
                  .setEmoji('🖼️')
          );

      if (user.displayAvatarURL({ dynamic: true }).endsWith('.gif')) {
          selectMenu.addOptions(
              new StringSelectMenuOptionBuilder()
                  .setLabel('GIF (Animado)')
                  .setValue('gif')
                  .setEmoji('🎥')
          );
      }

      const menuRow = new ActionRowBuilder().addComponents(selectMenu);

      
      const buttonRow = new ActionRowBuilder()
          .addComponents(
              new ButtonBuilder()
                  .setLabel('Descargar Avatar')
                  .setStyle(ButtonStyle.Link)
                  .setURL(avatarURL)
                  .setEmoji('📥'),
              new ButtonBuilder()
                  .setLabel('Ver Avatar Completo')
                  .setStyle(ButtonStyle.Link)
                  .setURL(avatarURL)
                  .setEmoji('🔍')
          );

      try {
          await interaction.reply({ embeds: [avatarEmbed], components: [menuRow, buttonRow] });
      } catch (error) {
          console.error('🚨 ERROR en el comando avatar:', error);

          let errorMessage = '⚠️ ¡Ocurrió un problema inesperado! Inténtalo nuevamente más tarde.';
          if (error.message.includes('Missing Access')) {
              errorMessage = '🔒 No tengo permisos para mostrar el avatar. Verifica mis permisos.';
          }

          await interaction.reply({ content: errorMessage, ephemeral: true });
      }
  }
};
