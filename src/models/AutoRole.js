
const mongoose = require('mongoose');

const autoRolesSchema = new mongoose.Schema({
  guildId: String,
  roles: [{ type: String }]
});

const AutoRoles = mongoose.model('AutoRoles', autoRolesSchema);

module.exports = AutoRoles;