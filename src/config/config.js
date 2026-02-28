require('dotenv').config();

module.exports = {
    bot: {
        name: "Yumi",
        version: process.env.VERSION || "1.4.1", // Usar la variable de entorno VERSION
        description: "Yumi es un bot avanzado de moderación, diversión y utilidad para servidores de Discord.",
        developerId: process.env.DEVELOPER_ID || "819080793447333918", // Usar la variable de entorno DEVELOPER_ID
        developerName: "_.aari._",
        rolSoporte: '844339693981532191',
        categoriaTickets: '844341813438840844',
        mensajeBienvenida: '<:DGH_huntergold:1122035779355549696> • prueba de sistema de tickets',
        logChannelId: process.env.LOG_CHANNEL, // Usar la variable de entorno LOG_CHANNEL
        fallbackChannelId: process.env.FALLBACK_CHANNEL // Usar la variable de entorno FALLBACK_CHANNEL
    },

    colors: {
        primary: "#ff66b2", // Color principal (Rosa pastel)
        success: "#57f287", // Verde - Éxito
        warning: "#faa61a", // Naranja - Advertencia
        danger: "#ed4245", // Rojo - Error
        info: "#5865f2", // Azul - Información
    },

    images: {
        banner: "https://cdn.example.com/yumi/banner.png", // Banner del bot
        thumbnail: "https://cdn.example.com/yumi/thumbnail.png", // Miniatura del bot
        restricted: "https://cdn.example.com/yumi/restricted.png", // Imagen para acceso denegado
    },

    links: {
        terms: "https://yumi.example.com/terms", // Términos y condiciones de uso
        supportServer: "https://discord.gg/yumi-support", // Servidor de soporte oficial
        invite: `https://discord.com/oauth2/authorize?client_id=${process.env.CLIENT_ID}&permissions=8&scope=bot%20applications.commands`, // Enlace de invitación del bot usando CLIENT_ID desde .env
        website: "https://yumi.example.com", // Sitio web oficial
        documentation: "https://docs.yumi.example.com", // Documentación del bot
    },

    embeds: {
        deniedAccess: {
            title: "Acceso Denegado 🚫",
            description: "No tienes los permisos necesarios para ejecutar este comando.",
            footer: (client) => `Solicitado por ${client.user.username}`,
        },
        adminPanel: {
            title: "Panel de Configuración ⚙️",
            description: "Aquí puedes gestionar la configuración de Yumi en tu servidor.",
            footer: (client) => `Configurado por ${client.user.username}`,
        },
        generalInfo: {
            title: "Información General de Yumi 🌸",
            description: "Yumi es un bot diseñado para mejorar tu experiencia en Discord con herramientas avanzadas y entretenimiento.",
            footer: (client) => `Información de ${client.user.username}`,
        },
        libraryInfo: {
            title: "Librerías Utilizadas 📚",
            description: "Yumi está construido con Node.js y discord.js, además de integrar MongoDB para almacenamiento de datos.",
            footer: (client) => `Librerías de ${client.user.username}`,
        },
        systemInfo: {
            title: "Información del Sistema 🖥️",
            description: "Yumi está alojado en servidores de alto rendimiento para garantizar una respuesta rápida y eficiente.",
            footer: (client) => `Sistema operando en ${client.user.username}`,
        },
        updateSystem: {
            title: "Últimas Actualizaciones ✨",
            description: "Mantente al día con las novedades y mejoras que implementamos en Yumi.",
            footer: (client) => `Actualizaciones de ${client.user.username}`,
        },
    },
};
