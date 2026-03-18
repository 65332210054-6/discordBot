const { 
  Events, 
  ActionRowBuilder, 
  ModalBuilder, 
  TextInputBuilder, 
  TextInputStyle 
} = require('discord.js');

module.exports = (client) => {
  client.on(Events.InteractionCreate, async (interaction) => {
    // ตรวจสอบว่าเป็นปุ่ม และ CustomID ตรงกับที่เราตั้งไว้หรือไม่
    if (!interaction.isButton()) return;
    if (interaction.customId !== 'open_verify_form') return;

    // 📋 สร้าง Modal สำหรับกรอกข้อมูล
    const modal = new ModalBuilder()
      .setCustomId('verify_modal')
      .setTitle('แบบฟอร์มยืนยันตัวตน');

    // ช่องกรอก: ชื่อจริง
    const nameInput = new TextInputBuilder()
      .setCustomId('real_name')
      .setLabel('ชื่อ-นามสกุล')
      .setPlaceholder('กรุณากรอกชื่อจริงของคุณ')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    // ช่องกรอก: อายุ
    const ageInput = new TextInputBuilder()
      .setCustomId('age')
      .setLabel('อายุ')
      .setPlaceholder('กรอกอายุ (ตัวเลขเท่านั้น)')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    // รวมองค์ประกอบเข้ากับ Modal
    modal.addComponents(
      new ActionRowBuilder().addComponents(nameInput),
      new ActionRowBuilder().addComponents(ageInput)
    );

    // 🚀 แสดง Modal ให้ผู้ใช้
    try {
      await interaction.showModal(modal);
    } catch (error) {
      console.error('❌ [Verify System] ไม่สามารถแสดง Modal ได้:', error);
    }
  });
};