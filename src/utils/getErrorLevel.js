/**
 * Devuelve una etiqueta de nivel de gravedad basada en el contenido del error.
 * 
 * Niveles:
 * - Mechachis = leve
 * - Jopetas = medio
 * - Joronos = grave
 * - ME CAGO EN LA PUTA = muy grave
 */

function getErrorLevel(error) {
    if (!error || !error.message) return 'Mechachis'; // Por si llega undefined

    const message = error.message.toLowerCase();

    // Muy grave
    if (
        message.includes('undefined') ||
        message.includes('null') ||
        message.includes('cannot read') ||
        message.includes('typeerror') ||
        message.includes('crash') ||
        message.includes('fatal')
    ) {
        return 'ME CAGO EN LA PUTA';
    }

    // Grave
    if (
        message.includes('token') ||
        message.includes('login') ||
        message.includes('unauthorized') ||
        message.includes('invalid') ||
        message.includes('permission')
    ) {
        return 'Joronos';
    }

    // Medio
    if (
        message.includes('rate limit') ||
        message.includes('timeout') ||
        message.includes('econnreset') ||
        message.includes('fetch') ||
        message.includes('api') ||
        message.includes('discordapierror')
    ) {
        return 'Jopetas';
    }

    // Leve (por defecto)
    return 'Mechachis';
}

function getErrorColor(level) {
    switch (level) {
        case 'Mechachis': return Colors.Green;
        case 'Jopetas': return Colors.Orange;
        case 'Joronos': return Colors.Red;
        case 'ME CAGO EN LA PUTA': return Colors.DarkRed;
        default: return Colors.Grey;
    }
}


module.exports = { getErrorLevel, getErrorColor };
