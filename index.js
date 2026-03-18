const { Client, GatewayIntentBits, Events } = require('discord.js');
const fs = require('fs'); // ✅ เพิ่มบรรทัดนี้
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers
  ]
});

// โหลดระบบ auto room
require('./events/autoRoom')(client);
require('./events/memberJoinRole')(client);
require('./events/verifyButton')(client);
require('./events/verifyModal')(client);

require('./events/ticketButton')(client);
require('./events/ticketModal')(client);
require('./events/confirmPayment')(client);

require('./events/interactionCreate')(client);
require('./events/ready')(client);

require('./events/adminForm')(client);



/* ===============================
   LOAD SLASH COMMANDS
================================ */
client.commands = new Map();

const commandFiles = fs
  .readdirSync('./commands')
  .filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(`./commands/${file}`);
  client.commands.set(command.data.name, command);
}

/* ===============================
   SLASH COMMAND HANDLER
================================ */
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  await command.execute(interaction);
});

/* ===============================
   READY
================================ */
client.once(Events.ClientReady, () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.login(process.env.DISCORD_TOKEN);
