const { Events } = require('discord.js');
const config = require('../config');

module.exports = (client) => {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isModalSubmit()) return;
    if (interaction.customId !== 'verify_modal') return;

    // ⚡ 1. รีบประกาศให้ Discord รู้ว่ารับเรื่องแล้ว (ยืดเวลาเป็น 15 นาที)
    // flags: 64 คือ ephemeral (เห็นคนเดียว)
    await interaction.deferReply({ flags: 64 });

    const name = interaction.fields.getTextInputValue('real_name');
    const age = interaction.fields.getTextInputValue('age');
    const member = interaction.member;
    const guild = interaction.guild;

    try {
      // 2. จัดการ Role (ทำในระหว่างที่ defer อยู่ได้ ไม่ต้องรีบ)
      if (!config.TEST_MODE) {
        const unverified = guild.roles.cache.find(r => r.name === config.ROLES.UNVERIFIED);
        const verified = guild.roles.cache.find(r => r.name === config.ROLES.VERIFIED);

        if (unverified) await member.roles.remove(unverified).catch(() => {});
        if (verified) await member.roles.add(verified).catch(() => {});
      }

      // 3. ส่ง DM
      try {
        await member.send(
          `👋 สวัสดี ${name}\n\n` +
          `${config.TEST_MODE ? '🧪 [TEST MODE]\n' : ''}` +
          `คุณยืนยันตัวตนสำเร็จ\n\n` +
          `📘 วิธีการใช้งาน\n` +
          `1. ใช้ห้องแชทตามหมวด\n` +
          `2. ไปที่ห้อง "บริการ-ซื้อตั๋ว" เพื่อทำการเปิด Ticket\n` +
          `3. ตรวจสอบสถานะคิวที่ห้อง "เช็คคิว"\n` +
          `4. หากมีข้อสงสัยสอบถามที่ห้องช่วยเหลือ\n\n` +
          `ขอบคุณครับ <3`
        );
      } catch (dmError) {
        console.log(`ไม่สามารถส่ง DM ให้ ${member.user.tag} ได้ (อาจจะปิด DM)`);
      }

      // 4. ✅ ตอบกลับ Interaction (เปลี่ยนจาก reply เป็น editReply)
      await interaction.editReply({
        content: config.TEST_MODE
          ? `🧪 [TEST MODE] รับข้อมูลแล้ว\nชื่อ: ${name}\nอายุ: ${age}`
          : '✅ ยืนยันตัวตนสำเร็จ'
      });

    } catch (error) {
      console.error('Error in verification:', error);
      // หากเกิด Error ให้แจ้งเตือนกลับไป
      if (interaction.deferred) {
        await interaction.editReply({ content: '❌ เกิดข้อผิดพลาดในการยืนยันตัวตน' });
      }
    }
  });
};