const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('🆘 | Muestra la lista de comandos.'),

  async execute(interaction) {
    try {
      const commandsPath = path.join(__dirname, '..', 'commands');

      let commandFiles;
      try {
        commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
      } catch (readDirError) {
        console.error("Error al leer el directorio de comandos:", readDirError);
        return await interaction.reply({ content: "❌ Ocurrió un error al cargar los comandos. Por favor, inténtalo de nuevo más tarde.", ephemeral: true });
      }

      const commands = {};

      for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        try {
          const command = require(filePath);

          if (!command.data || !command.data.name || !command.data.description) {
            console.warn(`Advertencia: El archivo ${file} no tiene una estructura de comando válida (data, name, o description faltante).`);
            continue;
          }


          const category = command.data.category || '📂 | General';
          if (!commands[category]) commands[category] = [];


          commands[category].push({
            name: `/${command.data.name}`,
            value: command.data.description
          });

        } catch (requireError) {
          console.error(`Error al cargar el comando en ${filePath}:`, requireError);
          console.error(`Error al cargar comando ${file}`);
        }
      }

      if (Object.keys(commands).length === 0) {
        return await interaction.reply({ content: "❌ No se encontraron comandos disponibles en el bot.", ephemeral: true });
      }

      const mainEmbed = new EmbedBuilder()
        .setColor('#3498db')
        .setTitle('📜 | Lista de Comandos')
        .setDescription('¡Bienvenido a la lista de comandos! Usa el menú de selección para ver las categorías disponibles. \n\n**📂 Categorías Disponibles:**')
        .addFields(Object.keys(commands).map(category => ({ name: `📌 ${category}`, value: 'ㅤ' })))
        .setThumbnail(interaction.client.user.displayAvatarURL())
        .setImage('https://images-ext-1.discordapp.net/external/LejWfuz62SN9eLrBwe7v4C85L3oXytJtv_HDoJJudns/%3Fsize%3D128/https/cdn.discordapp.com/avatars/1249418453131984939/a_62ed11c9a24f4a45c41397b042529c71.gif')
        .setFooter({ text: '🆘 Yumi V1.4.1 | Desarrollado por .aari._', iconURL: interaction.client.user.displayAvatarURL() });

      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('select-category')
        .setPlaceholder('📂 Selecciona una categoría')
        .addOptions(Object.keys(commands).map(category => ({ label: category, value: category })));

      const menuRow = new ActionRowBuilder().addComponents(selectMenu);

      await interaction.reply({ embeds: [mainEmbed], components: [menuRow] });

      const collector = interaction.channel.createMessageComponentCollector({ componentType: ComponentType.StringSelect, time: 60000 });

      collector.on('collect', async (i) => {
        // si no es el usuario que ejecutó el comando, no intentamos actualizar
        if (i.user.id !== interaction.user.id) {
          try {
            await i.reply({ content: "❌ No puedes interactuar con este menú porque no ejecutaste el comando original.", ephemeral: true });
          } catch (_) { /* interacción ya usada o expirada */ }
          return;
        }

        // responder de inmediato para evitar "Unknown interaction" (timeout 3s)
        // envuelto en try/catch por si el token ya caducó
        try {
          if (!i.deferred && !i.replied) await i.deferUpdate();
        } catch (deferError) {
          console.error("Error al deferir la interacción:", deferError);
        }

        try {
          const selectedCategory = i.values[0];
          const categoryCommands = commands[selectedCategory] || [];

          if (categoryCommands.length === 0) {
            try {
              await i.followUp({ content: `❌ La categoría **${selectedCategory}** no tiene comandos.`, ephemeral: true });
            } catch (_) { }
            return;
          }

          const commandsPerPage = 10;
          const totalPages = Math.ceil(categoryCommands.length / commandsPerPage);
          let currentPage = 0;

          const createEmbed = (page) => {
            const start = page * commandsPerPage;
            const end = start + commandsPerPage;
            const currentCommands = categoryCommands.slice(start, end);

            return new EmbedBuilder()
              .setColor('#2ecc71')
              .setTitle(`📚 | Comandos de ${selectedCategory}`)
              .setDescription('Aquí están los comandos disponibles en esta categoría:')
              .addFields(currentCommands)
              .setThumbnail(interaction.client.user.displayAvatarURL())
              .setTimestamp()
              .setFooter({ text: `📖 Página ${page + 1} de ${totalPages} | Yumi V1.4.1`, iconURL: interaction.client.user.displayAvatarURL() });
          };

          const updateButtons = () => new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('prev').setLabel('⬅️ Anterior').setStyle(ButtonStyle.Primary).setDisabled(currentPage === 0),
            new ButtonBuilder().setCustomId('next').setLabel('➡️ Siguiente').setStyle(ButtonStyle.Primary).setDisabled(currentPage === totalPages - 1)
          );

          await i.editReply({ embeds: [createEmbed(currentPage)], components: [updateButtons()] });
          const categoryMessage = await i.fetchReply();
          const buttonCollector = categoryMessage.createMessageComponentCollector({
            componentType: ComponentType.Button,
            filter: (j) => j.user.id === interaction.user.id,
            time: 60000
          });

          buttonCollector.on('collect', async (j) => {
            await j.deferUpdate();
            if (j.user.id !== interaction.user.id) {
              try {
                await j.followUp({ content: "❌ No puedes interactuar con estos botones porque no ejecutaste el comando original.", ephemeral: true });
              } catch (_) { }
              return;
            }

            try {
              currentPage += (j.customId === 'next') ? 1 : -1;
              await j.editReply({ embeds: [createEmbed(currentPage)], components: [updateButtons()] });
            } catch (buttonUpdateError) {
              console.error("Error al actualizar la interacción (j.update) dentro del buttonCollector:", buttonUpdateError);
              if (j.replied || j.deferred) {
                await j.followUp({ content: "❌ Ocurrió un error al navegar entre las páginas de comandos.", ephemeral: true }).catch(() => { });
              }
            }
          });

          buttonCollector.on('end', async () => {
            try {
              if (i.replied || i.deferred) {
                await i.editReply({ components: [] });
              }
            } catch (editError) {
              console.error("Error al editar la respuesta al finalizar el buttonCollector:", editError);
            }
          });
        } catch (error) {
          console.error("Error en el collector principal:", error);
          if (i.replied || i.deferred) {
            await i.followUp({ content: '❌ Ocurrió un error con el menú', ephemeral: true }).catch(() => { });
          }
        }

      });

      collector.on('end', async () => {
        try {
          if (interaction.replied || interaction.deferred) {
            await interaction.editReply({ components: [] });
          }
        } catch (editError) {
          console.error("Error al editar la respuesta al finalizar el collector principal:", editError);
        }
      });

    } catch (generalError) {
      console.error("Error general en el comando help:", generalError);

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: "❌ Ocurrió un error inesperado al ejecutar el comando. Por favor, inténtalo de nuevo más tarde.", ephemeral: true });
      } else {
        await interaction.reply({ content: "❌ Ocurrió un error inesperado al ejecutar el comando. Por favor, inténtalo de nuevo más tarde.", ephemeral: true });
      }
    }
  }
};
