const { MongoClient } = require('mongodb');
const { mongodbURI } = require('../config');
const { hexColor } = require('discord.js');
let client;

async function connect() {
  if (!client) {
    client = new MongoClient(mongodbURI, { useNewUrlParser: true, useUnifiedTopology: true });
    await client.connect();
  }
  return client;
}

async function close() {
  if (client) {
    await client.close();
    client = null;
  }
}

module.exports = { connect, close };
