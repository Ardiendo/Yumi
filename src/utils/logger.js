
const { createLogger, format, transports } = require('winston');
const { green, yellow, red, rainbow } = require('colors');

const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp(),
    format.printf(({ timestamp, level, message }) => {
      switch (level) {
        case 'info':
          return green(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
        case 'warn':
          return yellow(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
        case 'error':
          return red(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
        default:
          return rainbow(`<span class="math-inline">\{timestamp\} \[</span>{level.toUpperCase()}]: ${message}`);
      }
    })
  ),
  transports: [
    new transports.Console({ format: format.simple() }),
    new transports.File({ filename: 'logs/combined.log' }),
  ],
});

module.exports = logger;