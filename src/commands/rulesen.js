const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');


module.exports = {
  data: new SlashCommandBuilder()
    .setName('rulesen')
    .setDescription('📖  Rules of the server in English'),


  async execute(interaction) {
    try {
      const reglasEmbed = new EmbedBuilder()
        .setColor(0xff0000)
        .setTitle('📖   Rules of the server in English')
        .setDescription(`**🔞 ➜ 1. No NSFW content allowed**
            > No NSFW content is allowed, including images, links, videos, audio, or even talking about it. It will be punished with a permanent BAN. (Inciting this content will also be punished).

            **🙌 ➜ 2. Respect server members**
            > Respect all server members without exception (If you insult as a joke, be careful not to overdo it, as you can affect the self-esteem of others). Generating conflicts is prohibited.

            **🔗 ➜ 3. Prohibited sending Links**
            > Prohibited sending links with viruses or malware.

            **🔕 ➜ 4. Prohibited making strange sounds**
            > It is prohibited to make strange sounds in voice channels (Screams, Moans, etc...).

            **🏴 ➜ 5. Prohibited toxic behavior**
            > Toxic behavior is strictly prohibited.

            **❌ ➜ 6. No SPAM, FLOOD and/or RAID**
            > FLOOD, SPAM and/or RAID will not be tolerated in the server (including DM).

            **❌ ➜ 7. Do not ask for ROLES**
            > Please do not ask for roles and do not make massive mentions.

            **👽 ➜ 8. Advertising YouTube video/channel**
            > Publish your YouTube video/channel in the SPAM channel (if it exists).

            **❌ ➜ 9. Do not question the rules**
            > Do not question the rules, as they are to keep the server stable and everything in order among our users.

            **🔢 ➜ 10. Do not use MULTPLEACCOUNT**
> Any Multipleaccount that is discovered will be expelled from the server, we do not tolerate the use of these for personal benefit.

            **🏴 ➜ 11. Do not impersonate anyone**
            > Do not impersonate anyone or use names, profile pictures or nicknames that may be considered inappropriate.

            **❌ ➜ 12. Do not make spoilers**
            > Do not make spoilers of any series/game/movie/etc. just to annoy (discussion of topics considered spoilers with 3 or more months of age is allowed).

            **❓ ➜ Respect the rules inside and outside the community**
            > The rules of this server also apply to direct messages (DMs).

            **❓ ➜ What happens if I break any of these rules?**
            > Depending on what you have done, it will have its corresponding punishment and even in some cases BAN IP.

            **❓ ➜ What do I do if someone breaks the server or Discord rules?**
            > If you see a user doing something wrong, report it using the report command within the server, so the staff will receive it or report it to Discord.`
          )
          .setTimestamp()
          .setThumbnail('https://cdn.discordapp.com/attachments/824855001208848434/1294603691919413308/gifFile.gif?ex=670b9d24&is=670a4ba4&hm=843e1f2d5de50106a62f7e5528668cb97bffaef50e992495e0cbe81bdcc9791f&')
          .setImage('https://cdn.discordapp.com/attachments/824855001208848434/1294603691919413308/gifFile.gif?ex=670b9d24&is=670a4ba4&hm=843e1f2d5de50106a62f7e5528668cb97bffaef50e992495e0cbe81bdcc9791f&')
          .setFooter({
            text: 'By Yumi | Reglas embed | R.BUILD/ V1.1.2',
            iconURL: 'https://cdn.discordapp.com/attachments/1204635015141527673/1249427891490652180/hZQMcPV.jpeg?ex=666743e6&is=6665f266&hm=5f418f3512256ec646c3ae4b3e9188f6d20380bda8f84d6713cc42e6b222760a&',
          });

      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setLabel('Terms & service')
            .setStyle(ButtonStyle.Link)
            .setURL('https://github.com/imisshe4/yumi.github.io/blob/main/terms%25service.md')
            .setEmoji('✔️'),
          new ButtonBuilder()
            .setLabel('Privacy Policy')
            .setStyle(ButtonStyle.Link)
            .setURL('https://github.com/imisshe4/yumi.github.io/blob/main/private_policity')
            .setEmoji('🔒'),
            );

      const message = await interaction.reply({ embeds: [reglasEmbed], components: [row] });

    } catch (error) {
      console.error('Error al ejecutar el comando reglas:', error);

      const errorEmbed = new EmbedBuilder()
        .setColor(0xff0000) 
        .setTitle('❌ Error')
        .setDescription('Hubo un error al mostrar las reglas del servidor. Por favor, inténtalo de nuevo más tarde.')
        .addFields(
          { name: 'Detalles del error', value: `\`\`\`${error.message}\`\`\`` }
        )
        .setTimestamp()
        .setFooter({
          text: 'Sistema de Errores',
          iconURL: 'https://cdn.discordapp.com/attachments/1204635015141527673/1249427891490652180/hZQMcPV.jpeg?ex=666743e6&is=6665f266&hm=5f418f3512256ec646c3ae4b3e9188f6d20380bda8f84d6713cc42e6b222760a&',
        });

      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
  },
};