const { Events } = require('discord.js');
const config = require('../config');

module.exports = (client) => {
  client.on(Events.GuildMemberAdd, async member => {
    // ❌ ไม่ทำงานในโหมดทดสอบ
    if (config.TEST_MODE) return;

    const unverifiedRole = member.guild.roles.cache.find(
      r => r.name === 'UNVERIFIED'
    );

    if (unverifiedRole) {
      await member.roles.add(unverifiedRole).catch(() => {});
    }
  });
};

// ทำงานเมื่อผู้ใช้เข้ามาใหม่ จะเป็น ROle UNVERIFIED
