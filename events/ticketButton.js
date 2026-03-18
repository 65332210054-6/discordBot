const {
  Events,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} = require('discord.js');

module.exports = (client) => {
  client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isButton()) return;
    if (interaction.customId !== 'open_ticket') return;

    const modal = new ModalBuilder()
      .setCustomId('ticket_modal')
      .setTitle('เปิด Ticket');

    const studentIdInput = new TextInputBuilder()
      .setCustomId('student_id')
      .setLabel('รหัสนักศึกษา')
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(studentIdInput)
    );

    await interaction.showModal(modal);
  });
};
