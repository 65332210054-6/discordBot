const refreshChannelButton = async (client, channelName, messageContent, components) => {
  const channel = client.channels.cache.find(
    ch => ch.name === channelName && ch.isTextBased()
  );

  if (!channel) {
    console.log(`❌ ไม่พบห้อง "${channelName}"`);
    return false;
  }

  try {
    const messages = await channel.messages.fetch({ limit: 50 });
    const botMessages = messages.filter(m => m.author.id === client.user.id);
    
    if (botMessages.size > 0) {
      await channel.bulkDelete(botMessages).catch(async () => {
        // หาก Bulk Delete ไม่ได้ผล ให้ทยอยลบทีละอัน
        for (const msg of botMessages.values()) {
          await msg.delete().catch(() => {});
        }
      });
    }

    if (components && components.length > 0) {
        await channel.send({
          content: messageContent,
          components: components
        });
    } else {
        await channel.send({
          content: messageContent
        });
    }

    console.log(`✅ รีเฟรชหน้าต่างในห้อง "${channelName}" เรียบร้อย`);
    return true;
  } catch (error) {
    console.error(`❌ เกิดข้อผิดพลาดในการ setup หน้าต่างในห้อง "${channelName}":`, error);
    return false;
  }
};

module.exports = {
  refreshChannelButton
};
