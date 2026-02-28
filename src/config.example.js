module.exports = {
    // Configuración del Bot
    bot: {
        token: process.env.DISCORD_TOKEN,
        clientId: process.env.CLIENT_ID,
        developerId: process.env.DEVELOPER_ID || '819080793447333918',
        version: '1.4.1'
    },

    // Configuración de Base de Datos
    database: {
        mongodb: {
            uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/yumi',
            options: {
                useNewUrlParser: true,
                useUnifiedTopology: true
            }
        }
    },

    // Configuración de APIs Externas
    apis: {
        openweather: {
            key: process.env.OPENWEATHER_API_KEY || 'demo',
            baseUrl: 'https://api.openweathermap.org/data/2.5'
        },
        youtube: {
            key: process.env.YOUTUBE_API_KEY || 'demo',
            baseUrl: 'https://www.googleapis.com/youtube/v3'
        }
    },

    // Configuración de Logs
    logging: {
        level: 'info',
        logServerId: process.env.LOG_SERVER_ID || '1290516437533986891',
        logChannelId: process.env.LOG_CHANNEL_ID || '1294478483648544849'
    },

    // Configuración de Economía
    economy: {
        startingCoins: 1000,
        dailyReward: 100,
        workCooldown: 60, // minutos
        dailyCooldown: 24 // horas
    },

    // Configuración de Niveles
    levels: {
        xpPerMessage: 10,
        xpPerVoiceMinute: 2,
        xpPerLevel: 100
    },

    // Configuración de Música
    music: {
        maxQueueSize: 50,
        defaultVolume: 50,
        maxVolume: 100
    },

    // Configuración de Colores
    colors: {
        primary: '#5865F2',
        success: '#00FF00',
        error: '#FF0000',
        warning: '#FFA500',
        info: '#00BFFF'
    },

    // Configuración de Emojis
    emojis: {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️',
        loading: '⏳'
    }
};