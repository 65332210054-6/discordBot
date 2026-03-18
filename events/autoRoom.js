const { ChannelType, Events } = require('discord.js');

module.exports = (client) => {
  const deleteTimers = new Map();

  client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
    const member = newState.member;
    const guild = newState.guild;

    // ===== เข้าห้อง Join to Create =====
    if (newState.channel?.name === 'Join to Create') {
      const categoryId = newState.channel.parentId;

      const autoRooms = guild.channels.cache.filter(c =>
        c.parentId === categoryId &&
        c.type === ChannelType.GuildVoice &&
        c.name.startsWith('Number-')
      );

      let nextNumber = 1;
      if (autoRooms.size > 0) {
        const nums = autoRooms
          .map(c => parseInt(c.name.split('-')[1]))
          .filter(n => !isNaN(n));

        nextNumber = Math.max(...nums) + 1;
      }

      const username = member.user.username.replace(/[^a-zA-Z0-9]/g, '');

      const channel = await guild.channels.create({
        name: `Number-${nextNumber}-${username}`,
        type: ChannelType.GuildVoice,
        parent: categoryId
      });

      await member.voice.setChannel(channel);
    }

    // ===== ลบห้องเมื่อว่าง =====
    if (oldState.channel?.name?.startsWith('Number-')) {
      const channel = oldState.channel;

      if (channel.members.size === 0) {
        const timer = setTimeout(async () => {
          if (channel.members.size === 0) {
            await channel.delete().catch(() => {});
          }
        }, 10_000);

        deleteTimers.set(channel.id, timer);
      }
    }

    // ===== ยกเลิกลบถ้ามีคนเข้า =====
    if (newState.channel && deleteTimers.has(newState.channel.id)) {
      clearTimeout(deleteTimers.get(newState.channel.id));
      deleteTimers.delete(newState.channel.id);
    }
  });
};
