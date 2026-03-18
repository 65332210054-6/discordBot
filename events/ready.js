const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { refreshChannelButton } = require('../services/channelService');
const config = require('../config');

module.exports = async (client) => {
  client.once(Events.ClientReady, async () => {
    console.log(`✅ Logged in as ${client.user.tag}`);

    // =========== 1. ยืนยันตัวตน ===========
    const verifyRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('open_verify_form')
        .setLabel('🛡️ ยืนยันตัวตน')
        .setStyle(ButtonStyle.Success)
    );
    await refreshChannelButton(
      client, 
      config.CHANNELS.VERIFY, 
      '👋 **ยินดีต้อนรับ!**\nกรุณากดปุ่มด้านล่างเพื่อกรอกข้อมูลยืนยันตัวตนและรับยศเข้าสู่เซิร์ฟเวอร์ครับ',
      [verifyRow]
    );

    // =========== 2. บริการ-ซื้อตั๋ว ===========
    const ticketRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('open_ticket')
        .setLabel('🎫 เปิด Ticket')
        .setStyle(ButtonStyle.Primary)
    );
    await refreshChannelButton(
      client, 
      config.CHANNELS.TICKET, 
      '📌 **ยินดีต้อนรับสู่ระบบบริการ**\nกดปุ่มด้านล่างเพื่อเปิด Ticket ติดต่อเจ้าหน้าที่ครับ',
      [ticketRow]
    );

    // =========== 3. เช็คคิว ===========
    const queueRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('open_check_queue')
        .setLabel('🔍 ตรวจสอบคิว')
        .setStyle(ButtonStyle.Primary)
    );
    await refreshChannelButton(
      client, 
      config.CHANNELS.QUEUE, 
      '📌 **ยินดีต้อนรับสู่ระบบเช็คคิว**\nกดปุ่มด้านล่างเพื่อดูรายการคิวที่ค้างอยู่ของคุณทั้งหมดครับ',
      [queueRow]
    );

    // =========== 4. ห้องควบคุม-admin ===========
    const adminRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('admin_update_status')
        .setLabel('อัพเดทสถานะ Ticket')
        .setStyle(ButtonStyle.Danger)
    );
    await refreshChannelButton(
      client, 
      config.CHANNELS.ADMIN, 
      '⚙️ **แผงควบคุมผู้ดูแลระบบ (อัพเดทล่าสุด)**\nใช้สำหรับปิดงาน Ticket ที่ดำเนินการเสร็จสิ้นแล้ว',
      [adminRow]
    );

    console.log('✅ ระบบเริ่มต้นทำงานสมบูรณ์');
  });
};