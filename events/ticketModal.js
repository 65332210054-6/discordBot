const {
  Events,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require('discord.js');

const pool = require('../db'); // ⬅️ เชื่อม DB

module.exports = (client) => {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isModalSubmit()) return;
    if (interaction.customId !== 'ticket_modal') return;

    await interaction.deferReply({ ephemeral: true });

    const guild = interaction.guild;
    const member = interaction.member;
    const studentId = interaction.fields.getTextInputValue('student_id');

    try {
      // ===============================
      // ตรวจสอบ student_id ซ้ำ
      // ===============================
      const checkResult = await pool.query(
        `SELECT 1
         FROM tickets
         WHERE student_id = $1
           AND status != 'done'
         LIMIT 1`,
        [studentId]
      );

      if (checkResult.rows.length > 0) {
        return interaction.editReply(
          `❌ **ไม่สามารถเปิด Ticket ได้**\n` +
          `🎓 รหัสนักศึกษา **${studentId}** มีอยู่ในระบบแล้ว\n` +
          `กรุณาลองใหม่อีกครั้ง`
        );
      }

      // ===============================
      // ตรวจ role VERIFIED
      // ===============================
      const verifiedRole = guild.roles.cache.find(r => r.name === 'VERIFIED');
      if (!verifiedRole)
        return interaction.editReply('❌ ยังไม่ได้ตั้งค่า role VERIFIED');

      if (!member.roles.cache.has(verifiedRole.id))
        return interaction.editReply('⛔ คุณไม่มีสิทธิ์เปิด Ticket');

      // ===============================
      // สร้างห้อง Ticket
      // ===============================
      const channel = await guild.channels.create({
        name: `ticket-${studentId}`,
        type: ChannelType.GuildText,
        permissionOverwrites: [
          // 1. ปิดสิทธิ์การมองเห็นสำหรับทุกคน (@everyone)
          {
            id: guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          // 2. อนุญาตเฉพาะ "คนที่เปิด Ticket" (member.id)
          {
            id: member.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles, // ให้ส่งรูปภาพ/ไฟล์ได้
            ],
          },
          // 3. อนุญาตให้ Role ที่เกี่ยวข้อง (เช่น VERIFIED หรือ Staff) 
          // หรือถ้าเป็น Admin ปกติจะมีสิทธิ์ทะลุอยู่แล้ว แต่ใส่ไว้เพื่อความชัวร์
          /*{
            id: verifiedRole.id, 
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
            ],
          },*/
        ],
      });

      // 💾 Insert ticket as pending_payment into DB early to prevent dupes
      await pool.query(
        `INSERT INTO tickets (user_id, student_id, status)
         VALUES ($1, $2, 'pending_payment')`,
        [member.id, studentId]
      );

      // ===============================
      // ส่งข้อความในห้อง
      // ===============================
      
      const isAdmin = interaction.member.permissions.has(
        PermissionFlagsBits.Administrator
      );

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
        
          .setCustomId(`confirm_payment_${member.id}`)
          .setLabel('✅ ยืนยันการชำระเงิน')
          .setStyle(ButtonStyle.Success)
      );

      await channel.send({
        content: `👋 สวัสดี <@${member.id}>\n🎓 รหัสนักศึกษา: **${studentId}**`,
        components: [row]
      });

      await interaction.editReply(`✅ เปิด Ticket สำเร็จ: ${channel}`);

    } catch (err) {
      console.error(err);
      await interaction.editReply(`❌ เกิดข้อผิดพลาดในการเปิด Ticket: ${err.message || 'Unknown Error'}`);
    }
  });
};

