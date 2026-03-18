const { Events } = require('discord.js');
const pool = require('../db');
const { getQueuePosition } = require('../services/queueService');

module.exports = (client) => {
  client.on(Events.InteractionCreate, async (interaction) => {
    
    // ตรวจสอบว่าเป็นปุ่ม "ตรวจสอบคิว" หรือไม่
    if (!interaction.isButton()) return;
    if (interaction.customId !== 'open_check_queue') return;

    // ตอบกลับแบบเห็นคนเดียว (Ephemeral) เพื่อความเป็นส่วนตัว
    await interaction.deferReply({ ephemeral: true });

    try {
      // 1. ค้นหาทุก Ticket ของ User นี้ที่สถานะยังไม่เสร็จ
      const userTickets = await pool.query(
        `SELECT student_id, created_at
         FROM tickets
         WHERE user_id = $1 AND status = 'in_queue'
         ORDER BY created_at ASC`,
        [interaction.user.id]
      );

      // ถ้าไม่พบข้อมูลเลย
      if (userTickets.rows.length === 0) {
        return interaction.editReply({
          content: '❌ **ไม่พบคิวที่ค้างอยู่** สำหรับบัญชี Discord นี้'
        });
      }

      // 2. วนลูปสร้างข้อความแจ้งคิวแต่ละรายการ
      let responseText = `📋 **รายการคิวของคุณ: ${interaction.user.username}**\n`;
      responseText += `━━━━━━━━━━━━━━━━━━\n`;

      for (const ticket of userTickets.rows) {
        const positionInfo = await getQueuePosition(ticket.created_at);
        const waitingBefore = positionInfo.peopleBefore;
        
        responseText += `🎓 รหัสนักศึกษา: **${ticket.student_id}**\n`;
        responseText += `🔢 ลำดับคิวที่: \`${waitingBefore + 1}\` (รออีก ${waitingBefore} คิว)\n`;
        responseText += `──────────────────\n`;
      }

      await interaction.editReply({
        content: responseText
      });

    } catch (err) {
      console.error('Check Queue Error:', err);
      await interaction.editReply({
        content: '❌ เกิดข้อผิดพลาดทางเทคนิคในการดึงข้อมูลคิว'
      });
    }
  });
};