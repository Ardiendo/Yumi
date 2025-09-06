const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ComponentType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('encuesta')
        .setDescription('📊 | Crea encuestas interactivas para tu servidor')
        .addSubcommand(subcommand =>
            subcommand
                .setName('crear')
                .setDescription('Crear una nueva encuesta')
                .addStringOption(option =>
                    option.setName('pregunta')
                        .setDescription('La pregunta de la encuesta')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('opciones')
                        .setDescription('Opciones separadas por comas (máximo 10)')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option.setName('duracion')
                        .setDescription('Duración en minutos (1-1440)')
                        .setMinValue(1)
                        .setMaxValue(1440)
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('rapida')
                .setDescription('Crear una encuesta rápida de sí/no')
                .addStringOption(option =>
                    option.setName('pregunta')
                        .setDescription('La pregunta de la encuesta')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option.setName('duracion')
                        .setDescription('Duración en minutos (1-1440)')
                        .setMinValue(1)
                        .setMaxValue(1440)
                        .setRequired(false)
                )
        ),

    category: 'Utilidad',
    cooldown: 30,

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'crear') {
            await this.crearEncuesta(interaction);
        } else if (subcommand === 'rapida') {
            await this.crearEncuestaRapida(interaction);
        }
    },

    async crearEncuesta(interaction) {
        const pregunta = interaction.options.getString('pregunta');
        const opcionesTexto = interaction.options.getString('opciones');
        const duracion = interaction.options.getInteger('duracion') || 60;

        const opciones = opcionesTexto.split(',').map(op => op.trim()).filter(op => op.length > 0);

        if (opciones.length < 2) {
            return await interaction.reply({ 
                content: '❌ Debes proporcionar al menos 2 opciones para la encuesta.', 
                ephemeral: true 
            });
        }

        if (opciones.length > 10) {
            return await interaction.reply({ 
                content: '❌ No puedes tener más de 10 opciones en una encuesta.', 
                ephemeral: true 
            });
        }

        const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        
        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('📊 Nueva Encuesta')
            .setDescription(`**${pregunta}**\n\n${opciones.map((op, index) => `${emojis[index]} ${op}`).join('\n')}`)
            .setFooter({ text: `Duración: ${duracion} minutos | Creada por ${interaction.user.tag}` })
            .setTimestamp();

        const buttons = [];
        for (let i = 0; i < opciones.length; i++) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`poll_${i}`)
                    .setLabel(opciones[i].length > 20 ? opciones[i].substring(0, 20) + '...' : opciones[i])
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji(emojis[i])
            );
        }

        const rows = [];
        for (let i = 0; i < buttons.length; i += 5) {
            const row = new ActionRowBuilder().addComponents(buttons.slice(i, i + 5));
            rows.push(row);
        }

        const message = await interaction.reply({ embeds: [embed], components: rows, fetchReply: true });

        // Crear un mapa para rastrear votos
        const votos = new Map();
        const votantes = new Map();

        const filter = i => i.customId.startsWith('poll_');
        const collector = message.createMessageComponentCollector({ filter, time: duracion * 60 * 1000 });

        collector.on('collect', async i => {
            const opcionIndex = parseInt(i.customId.split('_')[1]);
            const userId = i.user.id;

            // Verificar si el usuario ya votó
            if (votantes.has(userId)) {
                const votoAnterior = votantes.get(userId);
                if (votoAnterior === opcionIndex) {
                    return await i.reply({ content: '❌ Ya votaste por esta opción.', ephemeral: true });
                }
                
                // Remover voto anterior
                const votoAnteriorCount = votos.get(votoAnterior) || 0;
                votos.set(votoAnterior, Math.max(0, votoAnteriorCount - 1));
            }

            // Agregar nuevo voto
            votos.set(opcionIndex, (votos.get(opcionIndex) || 0) + 1);
            votantes.set(userId, opcionIndex);

            await i.reply({ content: '✅ Voto registrado correctamente.', ephemeral: true });

            // Actualizar embed con resultados
            const totalVotos = Array.from(votos.values()).reduce((a, b) => a + b, 0);
            const resultados = opciones.map((op, index) => {
                const votosOpcion = votos.get(index) || 0;
                const porcentaje = totalVotos > 0 ? Math.round((votosOpcion / totalVotos) * 100) : 0;
                const barra = '█'.repeat(Math.floor(porcentaje / 10)) + '░'.repeat(10 - Math.floor(porcentaje / 10));
                return `${emojis[index]} ${op}\n${barra} ${votosOpcion} votos (${porcentaje}%)`;
            }).join('\n\n');

            const embedActualizado = new EmbedBuilder()
                .setColor('#5865F2')
                .setTitle('📊 Encuesta en Progreso')
                .setDescription(`**${pregunta}**\n\n${resultados}`)
                .setFooter({ text: `Total: ${totalVotos} votos | Duración: ${duracion} minutos | Creada por ${interaction.user.tag}` })
                .setTimestamp();

            await i.editReply({ embeds: [embedActualizado] });
        });

        collector.on('end', async () => {
            const totalVotos = Array.from(votos.values()).reduce((a, b) => a + b, 0);
            
            if (totalVotos === 0) {
                const embedFinal = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('📊 Encuesta Finalizada')
                    .setDescription(`**${pregunta}**\n\n❌ No se recibieron votos en esta encuesta.`)
                    .setFooter({ text: `Creada por ${interaction.user.tag}` })
                    .setTimestamp();

                await interaction.editReply({ embeds: [embedFinal], components: [] });
                return;
            }

            const resultados = opciones.map((op, index) => {
                const votosOpcion = votos.get(index) || 0;
                const porcentaje = Math.round((votosOpcion / totalVotos) * 100);
                const barra = '█'.repeat(Math.floor(porcentaje / 10)) + '░'.repeat(10 - Math.floor(porcentaje / 10));
                return `${emojis[index]} ${op}\n${barra} ${votosOpcion} votos (${porcentaje}%)`;
            }).join('\n\n');

            // Encontrar la opción ganadora
            let ganadora = 0;
            let maxVotos = 0;
            for (let i = 0; i < opciones.length; i++) {
                const votosOpcion = votos.get(i) || 0;
                if (votosOpcion > maxVotos) {
                    maxVotos = votosOpcion;
                    ganadora = i;
                }
            }

            const embedFinal = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('📊 Encuesta Finalizada')
                .setDescription(`**${pregunta}**\n\n${resultados}\n\n🏆 **Ganadora:** ${emojis[ganadora]} ${opciones[ganadora]}`)
                .setFooter({ text: `Total: ${totalVotos} votos | Creada por ${interaction.user.tag}` })
                .setTimestamp();

            await interaction.editReply({ embeds: [embedFinal], components: [] });
        });
    },

    async crearEncuestaRapida(interaction) {
        const pregunta = interaction.options.getString('pregunta');
        const duracion = interaction.options.getInteger('duracion') || 60;

        const embed = new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('📊 Encuesta Rápida')
            .setDescription(`**${pregunta}**\n\n👍 **Sí** - 0 votos (0%)\n👎 **No** - 0 votos (0%)`)
            .setFooter({ text: `Duración: ${duracion} minutos | Creada por ${interaction.user.tag}` })
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('poll_yes')
                    .setLabel('Sí')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('👍'),
                new ButtonBuilder()
                    .setCustomId('poll_no')
                    .setLabel('No')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('👎')
            );

        const message = await interaction.reply({ embeds: [embed], components: [buttons], fetchReply: true });

        const votos = { yes: 0, no: 0 };
        const votantes = new Map();

        const filter = i => ['poll_yes', 'poll_no'].includes(i.customId);
        const collector = message.createMessageComponentCollector({ filter, time: duracion * 60 * 1000 });

        collector.on('collect', async i => {
            const userId = i.user.id;
            const voto = i.customId === 'poll_yes' ? 'yes' : 'no';

            if (votantes.has(userId)) {
                const votoAnterior = votantes.get(userId);
                if (votoAnterior === voto) {
                    return await i.reply({ content: '❌ Ya votaste por esta opción.', ephemeral: true });
                }
                
                // Remover voto anterior
                votos[votoAnterior]--;
            }

            // Agregar nuevo voto
            votos[voto]++;
            votantes.set(userId, voto);

            await i.reply({ content: '✅ Voto registrado correctamente.', ephemeral: true });

            // Actualizar embed
            const totalVotos = votos.yes + votos.no;
            const porcentajeYes = totalVotos > 0 ? Math.round((votos.yes / totalVotos) * 100) : 0;
            const porcentajeNo = totalVotos > 0 ? Math.round((votos.no / totalVotos) * 100) : 0;

            const barraYes = '█'.repeat(Math.floor(porcentajeYes / 10)) + '░'.repeat(10 - Math.floor(porcentajeYes / 10));
            const barraNo = '█'.repeat(Math.floor(porcentajeNo / 10)) + '░'.repeat(10 - Math.floor(porcentajeNo / 10));

            const embedActualizado = new EmbedBuilder()
                .setColor('#5865F2')
                .setTitle('📊 Encuesta en Progreso')
                .setDescription(`**${pregunta}**\n\n👍 **Sí**\n${barraYes} ${votos.yes} votos (${porcentajeYes}%)\n\n👎 **No**\n${barraNo} ${votos.no} votos (${porcentajeNo}%)`)
                .setFooter({ text: `Total: ${totalVotos} votos | Duración: ${duracion} minutos | Creada por ${interaction.user.tag}` })
                .setTimestamp();

            await i.editReply({ embeds: [embedActualizado] });
        });

        collector.on('end', async () => {
            const totalVotos = votos.yes + votos.no;
            
            if (totalVotos === 0) {
                const embedFinal = new EmbedBuilder()
                    .setColor('#FF0000')
                    .setTitle('📊 Encuesta Finalizada')
                    .setDescription(`**${pregunta}**\n\n❌ No se recibieron votos en esta encuesta.`)
                    .setFooter({ text: `Creada por ${interaction.user.tag}` })
                    .setTimestamp();

                await interaction.editReply({ embeds: [embedFinal], components: [] });
                return;
            }

            const porcentajeYes = Math.round((votos.yes / totalVotos) * 100);
            const porcentajeNo = Math.round((votos.no / totalVotos) * 100);

            const barraYes = '█'.repeat(Math.floor(porcentajeYes / 10)) + '░'.repeat(10 - Math.floor(porcentajeYes / 10));
            const barraNo = '█'.repeat(Math.floor(porcentajeNo / 10)) + '░'.repeat(10 - Math.floor(porcentajeNo / 10));

            const ganadora = votos.yes > votos.no ? 'Sí' : votos.no > votos.yes ? 'No' : 'Empate';

            const embedFinal = new EmbedBuilder()
                .setColor(votos.yes > votos.no ? '#00FF00' : votos.no > votos.yes ? '#FF0000' : '#FFA500')
                .setTitle('📊 Encuesta Finalizada')
                .setDescription(`**${pregunta}**\n\n👍 **Sí**\n${barraYes} ${votos.yes} votos (${porcentajeYes}%)\n\n👎 **No**\n${barraNo} ${votos.no} votos (${porcentajeNo}%)\n\n🏆 **Resultado:** ${ganadora}`)
                .setFooter({ text: `Total: ${totalVotos} votos | Creada por ${interaction.user.tag}` })
                .setTimestamp();

            await interaction.editReply({ embeds: [embedFinal], components: [] });
        });
    }
};