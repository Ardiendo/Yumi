const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');

const emojisCartas = {
    C: '♣️',  
    D: '♦️',  
    H: '♥️',  
    S: '♠️'   
};

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function calcularMano(mano, isBlackjack = true) { 
    let total = 0;
    let tieneAs = false;

    for (const carta of mano) {
        let valor = carta.substring(0, carta.length - 1);
        if (valor === 'A') {
            tieneAs = true;
            total += 11;
        } else if (['J', 'Q', 'K'].includes(valor)) {
            total += 10;
        } else {
            total += parseInt(valor, 10); 
        }
    }

 
    if (isBlackjack) {
        while (total > 21 && tieneAs) {
            total -= 10;
            tieneAs = false;
        }
    }
    return total;
}

function crearEmbed(jugadorMano, botMano, rondaActual, rondas, mostrarBot = false, gameType = 'blackjack') {
    const jugadorManoTexto = jugadorMano.map(carta => `${carta.substring(0, carta.length - 1)}${emojisCartas[carta.substring(carta.length - 1)]}`).join(' ');
    
    let botManoTexto = '';
    if (gameType === 'blackjack') {
      botManoTexto = mostrarBot
        ? botMano.map(carta => `${carta.substring(0, carta.length - 1)}${emojisCartas[carta.substring(carta.length - 1)]}`).join(' ')
        : `${botMano[0].substring(0, botMano[0].length - 1)}${emojisCartas[botMano[0].substring(botMano[0].length - 1)]} [?]`;
    } else { 
        botManoTexto = botMano.map(carta => `${carta.substring(0, carta.length - 1)}${emojisCartas[carta.substring(carta.length - 1)]}`).join(' ');
    }


    const embed = new EmbedBuilder()
        .setColor(0x3498db) 
        .setTitle(gameType === 'blackjack' ? 'Blackjack' : 'Póker')
        .setDescription(`Ronda ${rondaActual} de ${rondas}`)
        .addFields(
            { name: 'Tu mano:', value: `${jugadorManoTexto} \n Total: ${calcularMano(jugadorMano, gameType === 'blackjack')}`, inline: true },
            { name: 'La de Yumi:', value: `${botManoTexto} \n Total: ${gameType === 'blackjack' && !mostrarBot ? '?' : calcularMano(botMano, gameType === 'blackjack')}`, inline: true },
        )
        .setThumbnail(gameType === 'blackjack'
            ? 'https://i.imgur.com/rfChFBr.png' 
            : 'https://i.imgur.com/vUsbzKM.png')  
        .setFooter({ text: `¡Buena suerte!`, iconURL: 'https://i.imgur.com/pkyPVqF.png' }); 
    return embed;
}

function createPokerEmbed(jugadorMano, botMano, communityCards, rondaActual, rondas) {
    const jugadorManoTexto = jugadorMano.map(carta => `${carta.substring(0, carta.length - 1)}${emojisCartas[carta.substring(carta.length - 1)]}`).join(' ');
    const botManoTexto = botMano.map(carta => `${carta.substring(0, carta.length - 1)}${emojisCartas[carta.substring(carta.length - 1)]}`).join(' ');
    const communityCardsTexto = communityCards.map(carta => `${carta.substring(0, carta.length - 1)}${emojisCartas[carta.substring(carta.length - 1)]}`).join(' ');

     const embed = new EmbedBuilder()
        .setColor(0x2ecc71) 
        .setTitle('Póker')
        .setDescription(`Ronda ${rondaActual} de ${rondas}`)
        .addFields(
            { name: 'Tu mano:', value: jugadorManoTexto, inline: true },
            { name: 'La de Yumi:', value: botManoTexto, inline: true },
            { name: 'Cartas Comunitarias:', value: communityCardsTexto, inline: false }
        )
        .setThumbnail('https://i.imgur.com/vUsbzKM.png')
        .setFooter({text: `¡Buena suerte!`, iconURL: 'https://i.imgur.com/pkyPVqF.png'});
     return embed;
}



module.exports = {
    data: new SlashCommandBuilder()
        .setName('minijuegos')
        .setDescription('Juega a minijuegos.')
        .addSubcommand(subcommand =>
            subcommand
                .setName('blackjack')
                .setDescription('Juega al Blackjack con Yumi.')
                .addIntegerOption(option =>
                    option.setName('rondas')
                        .setDescription('Número de rondas a jugar (opcional, por defecto 1)')
                        .setRequired(false)
                        .setMinValue(1)  
                        .setMaxValue(50)) 
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('poker')
                .setDescription('Juega al Póker Texas Hold\'em con Yumi.')
                .addIntegerOption(option =>
                    option.setName('rondas')
                        .setDescription('Número de rondas a jugar (opcional, por defecto 1)')
                        .setRequired(false)
                        .setMinValue(1)
                        .setMaxValue(50))
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'blackjack') {
            try {
                let rondas = interaction.options.getInteger('rondas') || 1;
                rondas = Math.max(1, Math.min(50, rondas)); 

                let rondaActual = 1;
                let puntuacionJugador = 0;
                let puntuacionBot = 0;

                await interaction.reply({ content: '¡Empezando el juego de Blackjack! :spades: :hearts: :diamonds: :clubs:',  fetchReply: true });

                while (rondaActual <= rondas) {
                    let baraja = [];
                    const palos = ['C', 'D', 'H', 'S']; 
                    const valores = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
                    for (const palo of palos) {
                        for (const valor of valores) {
                            baraja.push(valor + palo);
                        }
                    }
                    baraja = shuffle(baraja);

                    let jugadorMano = [baraja.pop(), baraja.pop()];
                    let botMano = [baraja.pop(), baraja.pop()];

                    let embed = crearEmbed(jugadorMano, botMano, rondaActual, rondas);
                    await interaction.editReply({ embeds: [embed], components: [] });

                    while (calcularMano(jugadorMano) < 21) {
                        const botones = new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId('pedir')
                                    .setLabel('Pedir carta')
                                    .setStyle(ButtonStyle.Primary)
                                    .setEmoji('🃏'), 
                                new ButtonBuilder()
                                    .setCustomId('plantarse')
                                    .setLabel('Plantarse')
                                    .setStyle(ButtonStyle.Secondary)
                                    .setEmoji('✋') 
                            );

                        await interaction.editReply({  components: [botones] });

                        const filtro = i => i.user.id === interaction.user.id;
                        const respuesta = await interaction.channel.awaitMessageComponent({ filter: filtro, time: 60000, componentType: ComponentType.Button }).catch(() => null);


                        if (!respuesta) {
                            await interaction.editReply({ content: 'Se agotó el tiempo. La ronda ha terminado.', embeds: [], components: [] });
                            break;
                        }

                        if (respuesta.customId === 'pedir') {
                            jugadorMano.push(baraja.pop());
                            embed = crearEmbed(jugadorMano, botMano, rondaActual, rondas);
                            await respuesta.update({ embeds: [embed], components: [] });
                        } else if (respuesta.customId === 'plantarse') {
                            await respuesta.update({}); 
                            break; 
                        }
                    }

                    
                    while (calcularMano(botMano) < 17) {
                        botMano.push(baraja.pop());
                    }
                    embed = crearEmbed(jugadorMano, botMano, rondaActual, rondas, true); 
                    await interaction.editReply({ embeds: [embed], components: [] });


                    const jugadorTotal = calcularMano(jugadorMano);
                    const botTotal = calcularMano(botMano);

                    let resultMessage = '';
                    if (jugadorTotal > 21) {
                        resultMessage = '¡Te has pasado! 💥 Yumi gana.';
                        puntuacionBot++;
                    } else if (botTotal > 21) {
                        resultMessage = '¡Yumi se ha pasado! 🎉 Tú ganas.';
                        puntuacionJugador++;
                    } else if (jugadorTotal > botTotal) {
                        resultMessage = '¡Tú ganas! ✨';
                        puntuacionJugador++;
                    } else if (jugadorTotal < botTotal) {
                        resultMessage = 'Yumi gana. 😔';
                        puntuacionBot++;
                    } else {
                        resultMessage = 'Empate. 🤝';
                    }

                    embed.addFields({ name: 'Resultado:', value: resultMessage, inline: false });
                    await interaction.editReply({ embeds: [embed] });

                    rondaActual++;
                }

                const embedFinal = new EmbedBuilder()
                    .setColor(0x3498db)
                    .setTitle('Blackjack - Resultados finales 🏆')
                    .addFields(
                        { name: 'Tu puntuación:', value: `${puntuacionJugador}`, inline: true },
                        { name: 'Puntuación de Yumi:', value: `${puntuacionBot}`, inline: true },
                    )
                    .setFooter({ text: '¡Gracias por jugar!', iconURL: 'https://i.imgur.com/pkyPVqF.png' });

                await interaction.followUp({ embeds: [embedFinal] });

            } catch (error) {
                console.error('Error al ejecutar el comando:', error);
                const errorEmbed = new EmbedBuilder()
                    .setColor(0xff0000)
                    .setTitle('❌ Error')
                    .setDescription('Hubo un error al ejecutar el comando. Por favor, inténtalo de nuevo más tarde.');
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        } else if (subcommand === 'poker') {
           try {
                let rondas = interaction.options.getInteger('rondas') || 1;
                rondas = Math.max(1, Math.min(50, rondas)); 

                let rondaActual = 1;
                let puntuacionJugador = 0;
                let puntuacionBot = 0;

                 await interaction.reply({content: '¡Empezando el juego de Póker Texas Hold\'em! :spades: :hearts: :diamonds: :clubs:', fetchReply: true});

                while (rondaActual <= rondas) {
                    let baraja = [];
                    const palos = ['C', 'D', 'H', 'S']; 
                    const valores = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
                    for (const palo of palos) {
                        for (const valor of valores) {
                            baraja.push(valor + palo);
                        }
                    }
                    baraja = shuffle(baraja);

                    let jugadorMano = [baraja.pop(), baraja.pop()]; 
                    let botMano = [baraja.pop(), baraja.pop()];       
                    let communityCards = [];
                    for (let i = 0; i < 5; i++) {  
                        communityCards.push(baraja.pop());
                    }


                    let embed = createPokerEmbed(jugadorMano, botMano, communityCards, rondaActual, rondas);
                    await interaction.editReply({ embeds: [embed], components: [] }); 

                    const jugadorHighCard = Math.max(...jugadorMano.map(c => valores.indexOf(c.substring(0, c.length-1))));
                    const botHighCard = Math.max(...botMano.map(c => valores.indexOf(c.substring(0, c.length-1))));

                    let resultMessage = '';

                    if (jugadorHighCard > botHighCard) {
                        resultMessage = "¡Tú ganas! ✨";
                        puntuacionJugador++;
                    } else if (botHighCard > jugadorHighCard) {
                        resultMessage = "Yumi gana. 😔";
                        puntuacionBot++;
                    } else {
                        resultMessage = "Empate. 🤝";
                    }

                    embed.addFields({name: "Resultado:", value: resultMessage, inline: false});
                    await interaction.editReply({ embeds: [embed] });

                    rondaActual++;
                }

                const embedFinal = new EmbedBuilder()
                    .setColor(0x2ecc71)
                    .setTitle('Póker - Resultados finales 🏆')
                    .addFields(
                        { name: 'Tu puntuación:', value: `${puntuacionJugador}`, inline: true },
                        { name: 'Puntuación de Yumi:', value: `${puntuacionBot}`, inline: true },
                    )
                    .setFooter({ text: '¡Gracias por jugar!', iconURL: 'https://i.imgur.com/pkyPVqF.png' });
                await interaction.followUp({ embeds: [embedFinal] });

            } catch (error) {
                console.error('Error al ejecutar el comando:', error);
                const errorEmbed = new EmbedBuilder()
                    .setColor(0xff0000)
                    .setTitle('❌ Error')
                    .setDescription('Hubo un error al ejecutar el comando. Por favor, inténtalo de nuevo más tarde.');
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};