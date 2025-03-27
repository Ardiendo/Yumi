const { SlashCommandBuilder, PermissionsBitField, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('🧹 Elimina un número específico de mensajes en el canal.')
    .addIntegerOption(option => 
      option.setName('amount')
        .setDescription('Número de mensajes a eliminar')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100) 
    ),

  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
      const errorEmbed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('❌ Upps! No tengo permisos')
        .setDescription('No tienes permiso para usar este comando. Necesitas el permiso **Gestionar mensajes**.')
        .setFooter({ text: 'Permiso denegado' })
        .setTimestamp();
      return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    
    if (!interaction.guild.members.me.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
      const errorEmbed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('❌ Upps! No tengo permisos')
        .setDescription('No tengo el permiso de**Gestionar mensajes**.')
        .setFooter({ text: 'Permiso denegado al bot' })
        .setTimestamp();
      return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const amount = interaction.options.getInteger('amount');
    
    
    if (amount < 1 || amount > 100) {
      const errorEmbed = new EmbedBuilder()
        .setColor('#FF0000')
        .setTitle('❌ Error')
        .setDescription('Debes ingresar un número entre **1 y 100**.')
        .setFooter({ text: 'Número de mensajes inválido' })
        .setTimestamp();
      return interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    
    const confirmEmbed = new EmbedBuilder()
      .setColor('#FFFF00')
      .setTitle('🔄 Confirmación de Limpieza')
      .setDescription(`¿Estás seguro de que deseas eliminar **${amount}** mensajes de este canal?`)
      .setFooter({ text: 'Tienes 10 segundos para confirmar' })
      .setTimestamp();

    const confirmButton = {
      type: 1,
      components: [
        {
          type: 2,
          style: 3,
          label: 'Confirmar',
          custom_id: 'confirm_clear',
        },
        {
          type: 2,
          style: 4,
          label: 'Cancelar',
          custom_id: 'cancel_clear',
        }
      ]
    };

    await interaction.reply({ embeds: [confirmEmbed], components: [confirmButton], ephemeral: true });

   
    const filter = i => ['confirm_clear', 'cancel_clear'].includes(i.customId) && i.user.id === interaction.user.id;
    const collector = interaction.channel.createMessageComponentCollector({ filter, time: 10000 });

    collector.on('collect', async (i) => {
      if (i.customId === 'cancel_clear') {
        await i.update({ content: 'Operación cancelada.', embeds: [], components: [] });
        return;
      }

      if (i.customId === 'confirm_clear') {
        let deletedCount = 0;
        let failedCount = 0;

        
        const deleteMessages = async (limit) => {
          try {
            const messages = await interaction.channel.messages.fetch({ limit });
            const filtered = messages.filter(msg => !msg.pinned); 
            if (filtered.size > 0) {
              await interaction.channel.bulkDelete(filtered);
              deletedCount += filtered.size;
            }
          } catch (error) {
            failedCount += 1; 
            console.error('Error al eliminar mensajes:', error);
          }
        };

        
        while (deletedCount < amount) {
          const remaining = amount - deletedCount;
          const batchSize = Math.min(remaining, 100); 
          await deleteMessages(batchSize);
        }

        const resultEmbed = new EmbedBuilder()
          .setColor('#00FF00')
          .setTitle('🧹 Limpieza completada')
          .setDescription(`Se eliminaron **${deletedCount}** mensajes.`)
          .addFields(
            { name: 'Mensajes eliminados', value: deletedCount.toString(), inline: true },
            { name: 'Mensajes fallidos', value: failedCount.toString(), inline: true }
          )
          .setFooter({ text: 'Operación completada' })
          .setTimestamp();

        await i.update({ content: 'Limpieza completada.', embeds: [resultEmbed], components: [] });
      }
    });

    collector.on('end', async () => {
      await interaction.editReply({ content: 'La confirmación ha expirado.', embeds: [], components: [] });
    });
  }
};
