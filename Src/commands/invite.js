const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invite')
    .setDescription('Invita a Yumi o únete a su servidor de soporte.'),

  async execute(interaction) {
    const client = interaction.client;

    
    const showMainMenu = async (edit = false) => {
      const options = [
        {
          label: 'Invitar a Yumi',
          value: 'invite-bot',
          description: 'Obtén el enlace para invitar a Yumi a tu servidor.',
          emoji: '🔗'
        },
        {
          label: 'Servidor de Soporte',
          value: 'support-server',
          description: 'Únete al servidor de soporte de Yumi.',
          emoji: '❓'
        },
      ];

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('select-option')
        .setPlaceholder('Selecciona una opción')
        .addOptions(options);

      const row = new ActionRowBuilder()
        .addComponents(selectMenu);

      if (edit) {
        await interaction.editReply({
          content: '¿Qué deseas hacer?',
          components: [row]
        });
      } else {
        await interaction.reply({
          content: '¿Qué deseas hacer?',
          components: [row]
        });
      }
    };

    await showMainMenu();

    const collector = interaction.channel.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 60000
    });

    collector.on('collect', async (i) => {
      try {
        if (i.user.id !== interaction.user.id) return;

        await i.deferUpdate();

        const selectedValue = i.values[0];

        if (selectedValue === 'invite-bot') {
          const embed = new EmbedBuilder()
            .setTitle('Invita a Yumi a tu servidor')
            .setDescription(`¡Gracias por considerar invitar a Yumi a tu servidor! 💖

Con Yumi, podrás disfrutar de:

* Moderación: Mantén tu servidor seguro y organizado.
* Diversión: Juega minijuegos y diviértete con comandos interactivos.
* Utilidad: Obtén información, configura recordatorios y mucho más.

[**¡Pulsa aquí para invitarme!**](https://discord.com/oauth2/authorize?client_id=${client.user.id})

¡Espero verte pronto en tu servidor! 😊`)
            .setImage(client.user.displayAvatarURL())
            .setColor('Random');

          const row = new ActionRowBuilder()
            .addComponents(
              new ButtonBuilder()
                .setCustomId('back-to-main')
                .setLabel('Volver al menú')
                .setStyle(ButtonStyle.Primary),
            );

          await i.editReply({ content: null, embeds: [embed], components: [row] });

          const buttonCollector = i.channel.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: 60000
          });

          buttonCollector.on('collect', async (j) => {
            if (j.user.id !== interaction.user.id) return;

            if (j.customId === 'back-to-main') {
              await showMainMenu(true);
            }
          });

        } else if (selectedValue === 'support-server') {
          const embed = new EmbedBuilder()
            .setTitle('Únete al servidor de soporte de Yumi')
            .setDescription(`¿Necesitas ayuda con Yumi? ¿Quieres reportar un error o sugerir una nueva funcionalidad?

Únete a nuestro servidor de soporte para:

* Obtener ayuda de la comunidad y el equipo de desarrollo.
* Mantenerte al día sobre las últimas novedades de Yumi.
* Participar en eventos y concursos.

[**¡Únete al servidor de soporte!**](https://discord.gg/vZyQ3u5re2)

¡Te esperamos! 👋`)
            .setImage('https://images-ext-1.discordapp.net/external/tfr0bF8bRnLHp1cyz5fY6FcT8TomarZxJ_1Hafou8IM/%3Fformat%3Dwebp/https/images-ext-1.discordapp.net/external/k39vEuF3vj44vpyvSMMBL38oNlbsJoR3_MBN2BEkqnw/https/cdn.discordapp.com/icons/1265383271290634322/5ba2a11ea18fbff1d51364d960c873ba.webp?format=webp')
            .setColor('Random');

          const row = new ActionRowBuilder()
            .addComponents(
              new ButtonBuilder()
                .setCustomId('back-to-main')
                .setLabel('Volver al menú')
                .setStyle(ButtonStyle.Primary),
            );

          await i.editReply({ content: null, embeds: [embed], components: [row] });

          const buttonCollector = i.channel.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: 60000
          });

          buttonCollector.on('collect', async (j) => {
            if (j.user.id !== interaction.user.id) return;

            if (j.customId === 'back-to-main') {
              await showMainMenu(true);
            }
          });
        }

      } catch (error) {
        console.error('Error al ejecutar el comando:', error);
        const errorEmbed = new EmbedBuilder()
          .setColor('Red')
          .setTitle('❌ Error')
          .setDescription('Hubo un error al ejecutar el comando. Por favor, inténtalo de nuevo más tarde.');

        if (i.deferred || i.replied) {
          await i.followUp({ embeds: [errorEmbed], ephemeral: true });
        } else {
          await i.reply({ embeds: [errorEmbed], ephemeral: true });
        }
      }
    });

    collector.on('end', async () => {
      try {
        const message = await interaction.fetchReply();
        const menu = message.components[0].components[0];
        menu.setDisabled(true);
        await interaction.editReply({ components: [new ActionRowBuilder().addComponents(menu)] });
      } catch (error) {
        console.error('Error al deshabilitar el menú:', error);
      }
    });
  }
};