const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reglases')
    .setDescription('📖 Muestra las reglas generales del servidor'),

  async execute(interaction) {
    try {
      const reglasEmbed = new EmbedBuilder()
      .setColor(0xff0000)
      .setTitle('📖 ¡REGLAS GENERALES DEL SERVIDOR!')
      .setDescription(`
        **🔞 ➜ 1. No se permite contenido NSFW**
        > No se permitirá ningún tipo de cosas NSFW ya sean: imágenes, links, vídeos, audios, o incluso hablar sobre ello. Será sancionado con un BAN permanente. (La incitación a este contenido también será sancionada).
    
        **🙌 ➜ 2. Respetar a los miembros del servidor**
        > Respetar a todos los miembros del servidor sin excepción (Si insultas de broma, ten cuidado de no pasarte, ya que puedes afectar la autoestima de los demás). Generar conflictos está prohibido.
    
        **🔗 ➜ 3. Prohibido enviar Links**
        > Prohibido enviar links con virus o algún tipo de malware.
    
        **🔕 ➜ 4. Se prohíbe hacer sonidos extraños**
        > Está prohibido hacer sonidos extraños en los canales de voz (Gritos, Gemidos, etc...).
    
        **🏴 ➜ 5. Prohibido el comportamiento TÓXICO**
        > El comportamiento tóxico está estrictamente prohibido.
    
        **❌ ➜ 6. No hacer SPAM, FLOOD y/o RAID**
        > No se tolerará el FLOOD, SPAM y/o RAID en el servidor (incluyendo MD).
    
        **❌ ➜ 7. No pedir ROLES**
        > Por favor se les agradece no pedir roles y no hacer mención masiva.
    
        **👽 ➜ 8. Publicidad a vídeo/canal de YouTube**
        > Publica tu vídeo/canal de YouTube en el canal de SPAM (en caso de que este mismo exista).
    
        **❌ ➜ 9. No cuestionar las reglas**
        > No cuestionar las reglas, ya que son para mantener el servidor estable y todo en orden entre nuestros usuarios.
    
        **🔢 ➜ 10. No usar MULTICUENTAS**
        > Cualquier multicuenta que sea descubierta será expulsada del servidor, no toleramos el uso de éstas para beneficio propio.
    
        **🏴 ➜ 11. No suplantes la identidad de nadie**
        > No te hagas pasar por otra persona ni uses nombres, imágenes de perfil o apodos que puedan ser considerados inapropiados.
    
        **❌ ➜ 12. No hagas spoilers**
        > No hagas spoilers de ninguna serie/juego/película/etc. solo por molestar (se permite la discusión de temas considerados spoilers con 3 o más meses de antigüedad).
    
        **❓ ➜ Respeta las normas dentro y fuera de la comunidad**
        > Las normas de este servidor también aplican a los mensajes directos (MDs).
    
        **❓ ➜ ¿Qué pasa si incumplo alguna de estas reglas?**
        > Dependiendo de lo que hayas hecho, tendrá su castigo correspondiente e incluso en algunos casos BAN IP.
    
        **❓ ➜ ¿Qué hago si alguien quebranta las normas del servidor o de Discord?**
        > Si ves un usuario haciendo algo indebido, repórtalo usando el comando reportar dentro del servidor, así el staff lo recibirá o repórtalo a Discord.
      `)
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
            .setURL('https://github.com/imisshe4/yumi.github.io/blob/main/terms%26service.md')
            .setEmoji('✔️'),
          new ButtonBuilder()
            .setLabel('Privacy Policy')
            .setStyle(ButtonStyle.Link)
            .setURL('https://github.com/imisshe4/yumi.github.io/blob/main/private_policity')
            .setEmoji('🔒')
        );

      await interaction.reply({ embeds: [reglasEmbed], components: [row] });
    } catch (error) {
      console.error(' ¡uY! esto no mola, Error al ejecutar el comando reglas:', error);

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
          iconURL: 'https://cdn.discordapp.com/attachments/1204635015141527673/1249427891490652180/hZQMcPV.jpeg',
        });

      await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
  },
};