const { Events, PermissionFlagsBits } = require('discord.js');
const { updateTicketStatus, getQueueCount } = require('../services/queueService');

module.exports = (client) => {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith('confirm_payment_')) return;

    // 🛡️ 1. ตรวจสอบสิทธิ์ Admin (คนกดปุ่ม)
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({ 
            content: '❌ เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สามารถกดยืนยันได้', 
            ephemeral: true 
        });
    }

    await interaction.deferReply({ ephemeral: true });

    const channel = interaction.channel;

    try {
      // 🎯 2. ดึง userId ของ "คนเปิดห้อง" จาก Custom ID ของปุ่ม
      const ownerId = interaction.customId.split('_')[2];

      // 3. ดึง student_id จากชื่อห้อง
      const studentId = channel.name.replace('ticket-', '');

      // 4. อัพเดทสถานะ Ticket ให้เป็น in_queue
      const updated = await updateTicketStatus(studentId, 'pending_payment', 'in_queue');
      
      if (!updated) {
         return interaction.editReply({
           content: '⚠️ ไม่พบข้อมูล Ticket ที่รอชำระเงิน หรือ Ticket นี้ถูกเพิ่มเข้าคิวไปแล้ว'
         });
      }

      // 5. นับจำนวนคิว
      const waitingQueue = await getQueueCount();

      // 6. ส่ง DM ให้ "คนเปิดห้อง" (ไม่ใช่ Admin ที่กดปุ่ม)
      try {
        const owner = await client.users.fetch(ownerId);
        await owner.send(
          `✅ **ยืนยันการชำระเงินเรียบร้อย**\n\n` +
          `🎓 รหัสนักศึกษา: ${studentId}\n` +
          `⏳ ขณะนี้คุณอยู่ในคิวที่: **${waitingQueue}**`
        );
      } catch (dmError) {
        console.log(`ไม่สามารถส่ง DM ให้ผู้เปิดห้องได้: ${ownerId}`);
      }

      // 7. แจ้ง Admin ในห้อง
      await interaction.editReply({
        content: `✅ อัพเดทข้อมูลของ <@${ownerId}> เข้าคิวสำเร็จ\n📌 คิวที่ต้องรอ: ${waitingQueue}\nห้องจะถูกปิดภายใน 5 วินาที`
      });

      // ลบห้อง
      setTimeout(() => {
        channel.delete().catch(() => {});
      }, 5000);

    } catch (error) {
      console.error(error);
      await interaction.editReply({
        content: `❌ เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง: ${error.message || 'Unknown Error'}`
      });
    }
  });
};