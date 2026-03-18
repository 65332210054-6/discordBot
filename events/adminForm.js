const {
  Events,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require('discord.js');

const pool = require('../db');

module.exports = (client) => {
  const adminState = new Map();

  client.on(Events.InteractionCreate, async (interaction) => {
    // 🛡️ เช็คสิทธิ์ Admin
    if (interaction.isButton() || interaction.isStringSelectMenu()) {
      if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return;
    }

    /**
     * 1. กดปุ่มแผงควบคุมหลัก -> เลือกโหมด
     */
    if (interaction.isButton() && interaction.customId === 'admin_update_status') {
      await interaction.deferReply({ flags: 64 });

      const modeSelect = new StringSelectMenuBuilder()
        .setCustomId('admin_select_mode')
        .setPlaceholder('เลือกประเภทการจัดการ')
        .addOptions([
          { 
            label: '📥 อัปเดต Tickets (คิวที่ค้างอยู่)', 
            value: 'mode_update', 
            description: 'เปลี่ยนสถานะเป็น "เสร็จสิ้น" (Done)' 
          },
          { 
            label: '✏️ แก้ไข Tickets (คิวที่เสร็จแล้ว)', 
            value: 'mode_edit', 
            description: 'เปลี่ยนสถานะกลับเป็น "ยังไม่เสร็จ" (Undo)' 
          }
        ]);

      return interaction.editReply({
        content: '⚙️ **แผงควบคุมผู้ดูแลระบบ**\nกรุณาเลือกประเภทการทำงาน:',
        components: [new ActionRowBuilder().addComponents(modeSelect)]
      });
    }

    /**
     * 2. เมื่อเลือกโหมด -> แสดงรายการนักศึกษา (ไม่มีเมนูเลือกสถานะแล้ว)
     */
    if (interaction.isStringSelectMenu() && interaction.customId === 'admin_select_mode') {
      await interaction.deferUpdate();
      const mode = interaction.values[0];
      
      try {
        // กำหนดเงื่อนไขตามโหมด
        const isUpdating = (mode === 'mode_update');
        const query = isUpdating
          ? "SELECT student_id FROM tickets WHERE status = 'in_queue' ORDER BY created_at ASC LIMIT 25"
          : "SELECT student_id FROM tickets WHERE status = 'done' ORDER BY created_at DESC LIMIT 25";

        const result = await pool.query(query);

        if (result.rowCount === 0) {
          return interaction.editReply({ 
            content: `❌ ไม่พบรายการในโหมด ${isUpdating ? 'อัปเดต' : 'แก้ไข'}`, 
            components: [] 
          });
        }

        // เก็บสถานะ: ถ้าโหมดอัปเดต เป้าหมายคือ done, ถ้าโหมดแก้ไข เป้าหมายคือ in_queue
        adminState.set(interaction.user.id, { 
          mode: mode, 
          targetStatus: isUpdating ? 'done' : 'in_queue'
        });

        const studentOptions = result.rows.map((row, index) => ({
          label: `${isUpdating ? 'คิวที่' : 'ปิดงานแล้วลำดับที่'} ${index + 1} - ${row.student_id}`,
          value: row.student_id
        }));

        const studentSelect = new StringSelectMenuBuilder()
          .setCustomId('admin_select_student')
          .setPlaceholder(`เลือกนักศึกษาเพื่อ ${isUpdating ? 'ปิดงาน' : 'ดึงกลับเข้าคิว'}`)
          .addOptions(studentOptions);

        const confirmButton = new ButtonBuilder()
          .setCustomId('admin_confirm_update')
          .setLabel(isUpdating ? '✅ ยืนยันปิดงาน (Done)' : '⏳ ยืนยันดึงกลับคิว (Undo)')
          .setStyle(isUpdating ? ButtonStyle.Success : ButtonStyle.Danger);

        return interaction.editReply({
          content: `📋 **โหมด: ${isUpdating ? 'ปิดงานคิวค้าง' : 'แก้ไขคิวที่เสร็จแล้ว'}**\nเลือกนักศึกษาแล้วกดยืนยันด้านล่าง:`,
          components: [
            new ActionRowBuilder().addComponents(studentSelect),
            new ActionRowBuilder().addComponents(confirmButton)
          ]
        });
      } catch (err) {
        console.error(err);
        return interaction.editReply({ content: '❌ เกิดข้อผิดพลาดในการดึงข้อมูล', components: [] });
      }
    }

    /**
     * 3. เก็บการเลือก Student ID
     */
    if (interaction.isStringSelectMenu() && interaction.customId === 'admin_select_student') {
      const state = adminState.get(interaction.user.id);
      if (state) {
        state.studentId = interaction.values[0];
        adminState.set(interaction.user.id, state);
      }
      return interaction.deferUpdate();
    }

    /**
     * 4. กดยืนยัน -> บันทึกตามเงื่อนไขโหมดอัตโนมัติ
     */
    if (interaction.isButton() && interaction.customId === 'admin_confirm_update') {
      const state = adminState.get(interaction.user.id);
      
      if (!state?.studentId) {
        return interaction.reply({ content: '⚠️ กรุณาเลือกนักศึกษาก่อนยืนยัน', flags: 64 });
      }

      await interaction.deferUpdate();

      try {
        const updateResult = await pool.query(
          'UPDATE tickets SET status = $1 WHERE student_id = $2 RETURNING *',
          [state.targetStatus, state.studentId]
        );

        if (updateResult.rowCount === 0) {
          return interaction.editReply({ content: '❌ ไม่พบข้อมูลนักศึกษานี้', components: [] });
        }

        // ✉️ แจ้งเตือนเจ้าของ Ticket เมื่องานเสร็จสิ้น
        if (state.targetStatus === 'done') {
          try {
            const ownerId = updateResult.rows[0].user_id;
            const owner = await client.users.fetch(ownerId);
            await owner.send(
              `🎉 **แจ้งเตือนจากระบบ**\n\n` +
              `งานของรหัสนักศึกษา: **${state.studentId}** ได้ดำเนินการ **เสร็จสิ้นเรียบร้อยแล้ว** ครับ!\n` +
              `ขอบคุณที่ใช้บริการครับ`
            );
          } catch (dmError) {
            console.log(`ไม่สามารถส่ง DM แจ้งเตือนงานเสร็จสิ้นให้เรหัส ${state.studentId} ได้ (อาจจะปิด DM ไว้)`);
          }
        }

        adminState.delete(interaction.user.id);

        return interaction.editReply({
          content: `✅ **ดำเนินการสำเร็จ!**\n🎓 รหัสนักศึกษา: \`${state.studentId}\`\n📌 สถานะถูกเปลี่ยนเป็น: **${state.targetStatus === 'done' ? 'เสร็จสิ้นแล้ว (Done)' : 'ยังไม่เสร็จ (Back to Queue)'}**`,
          components: []
        });
      } catch (err) {
        console.error(err);
        return interaction.editReply({ content: '❌ เกิดข้อผิดพลาดขณะบันทึกข้อมูล' });
      }
    }
  });
};