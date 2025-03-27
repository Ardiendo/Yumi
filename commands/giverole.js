const { SlashCommandBuilder, EmbedBuilder, PermissionsBitField, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giverole')
    .setDescription('🎉 Asigna o remueve un rol a un usuario en el servidor.')
    .addUserOption(option => 
      option.setName('usuario')
        .setDescription('Usuario al que se le asignará o removerá el rol')
        .setRequired(true))
    .addRoleOption(option => 
      option.setName('rol')
        .setDescription('Rol a asignar o remover')
        .setRequired(true))
    .addBooleanOption(option =>
      option.setName('remover')
        .setDescription('¿Deseas remover el rol en lugar de asignarlo?')
        .setRequired(false)),

  async execute(interaction) {
    if (!await checkPermissions(interaction)) return;

    const user = interaction.options.getUser('usuario');
    const role = interaction.options.getRole('rol');
    const isRemoving = interaction.options.getBoolean('remover') || false;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (!member) {
      return sendErrorEmbed(interaction, 'Error 🚨', '❌ No se pudo encontrar al usuario en el servidor. Verifica el ID o menciona al usuario correctamente.', 'Verifica la información del usuario.');
    }

    if (!interaction.guild.roles.cache.has(role.id)) {
      return sendErrorEmbed(interaction, 'Error 🚨', '❌ El rol especificado no existe en este servidor. Verifica el rol y vuelve a intentarlo.', 'Verifica la información del rol.');
    }

    if (role.position >= interaction.guild.members.me.roles.highest.position) {
      return sendErrorEmbed(interaction, 'Error 🚨', '❌ No puedo manipular un rol que es igual o superior a mi rol más alto.', 'Ajusta la jerarquía de roles para permitirme manipular este rol.');
    }

    if (role.position >= interaction.member.roles.highest.position) {
      return sendErrorEmbed(interaction, 'Error 🚨', '❌ No puedes manipular un rol que es igual o superior a tu rol más alto.', 'No tienes suficientes permisos para esta acción.');
    }

    try {
      if (isRemoving) {
        if (!member.roles.cache.has(role.id)) {
          return sendErrorEmbed(interaction, 'Error 🚨', `❌ El usuario **${user.tag}** no tiene el rol **${role.name}**.`, 'No se puede remover un rol que el usuario no tiene.');
        }
        await member.roles.remove(role);
      } else {
        if (member.roles.cache.has(role.id)) {
          return sendErrorEmbed(interaction, 'Error 🚨', `❌ El usuario **${user.tag}** ya tiene el rol **${role.name}**.`, 'No se puede asignar un rol que el usuario ya tiene.');
        }
        await member.roles.add(role);
      }

      const successEmbed = new EmbedBuilder()
        .setTitle(`Rol ${isRemoving ? 'Removido' : 'Asignado'} ✅`)
        .setDescription(`🎉 El rol **${role.name}** ha sido ${isRemoving ? 'removido de' : 'asignado a'} **${user.tag}** con éxito.`)
        .setColor(isRemoving ? 0xFFA500 : 0x00FF00)
        .setTimestamp()
        .setFooter({ text: 'Acción completada con éxito.' });

      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId('undo_role_action')
            .setLabel(`Deshacer ${isRemoving ? 'Remoción' : 'Asignación'}`)
            .setStyle(ButtonStyle.Danger)
        );

      const reply = await interaction.reply({ embeds: [successEmbed], components: [row], fetchReply: true });

      const filter = i => i.customId === 'undo_role_action' && i.user.id === interaction.user.id;
      const collector = reply.createMessageComponentCollector({ filter, time: 15000 });

      collector.on('collect', async i => {
        try {
          if (isRemoving) {
            await member.roles.add(role);
          } else {
            await member.roles.remove(role);
          }
          const undoEmbed = new EmbedBuilder()
            .setTitle('Acción Deshecha ↩️')
            .setDescription(`La ${isRemoving ? 'remoción' : 'asignación'} del rol **${role.name}** a **${user.tag}** ha sido deshecha.`)
            .setColor(0x3498DB)
            .setTimestamp()
            .setFooter({ text: 'Acción deshecha con éxito.' });
          await i.update({ embeds: [undoEmbed], components: [] });
        } catch (error) {
          console.error('Error al deshacer la acción:', error);
          await i.reply({ content: 'Hubo un error al intentar deshacer la acción.', ephemeral: true });
        }
      });

      collector.on('end', collected => {
        if (collected.size === 0) {
          interaction.editReply({ components: [] });
        }
      });

    } catch (error) {
      console.error('Error al manipular el rol:', error);
      return sendErrorEmbed(interaction, 'Error 🚨', `❌ Ocurrió un error al intentar ${isRemoving ? 'remover' : 'asignar'} el rol. ${error.message}`, 'Si el problema persiste, contacta con un administrador.');
    }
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