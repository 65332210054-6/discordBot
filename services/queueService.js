const pool = require('../db');

/**
 * นับจำนวนคิวที่ยังไม่เสร็จทั้งหมด
 */
async function getQueueCount() {
  const result = await pool.query(
    "SELECT COUNT(*) FROM tickets WHERE status = 'in_queue'"
  );
  return parseInt(result.rows[0].count);
}

/**
 * เพิ่ม ticket ใหม่
 */
async function createTicket(userId, studentId) {
  const result = await pool.query(
    `INSERT INTO tickets (user_id, student_id, status)
     VALUES ($1, $2, 'pending_payment')
     RETURNING id, created_at`,
    [userId, studentId]
  );
  return result.rows[0];
}

/**
 * แก้ไขสถานะ
 */
async function updateTicketStatus(studentId, oldStatus, newStatus) {
  const result = await pool.query(
    `UPDATE tickets 
     SET status = $1
     WHERE student_id = $2 AND status = $3
     RETURNING *`,
    [newStatus, studentId, oldStatus]
  );
  return result.rowCount > 0;
}

/**
 * หา ticket ของ student_id ที่ยังไม่เสร็จ (เอาคิวแรกสุด)
 */
async function getStudentQueue(studentId) {
  const result = await pool.query(
    `SELECT id, created_at
     FROM tickets
     WHERE student_id = $1
       AND status = 'in_queue'
     ORDER BY created_at ASC
     LIMIT 1`,
    [studentId]
  );

  if (result.rows.length === 0) {
    return null; // ไม่มีคิว
  }

  return result.rows[0];
}

/**
 * คำนวณลำดับคิว
 */
async function getQueuePosition(createdAt) {
  const result = await pool.query(
    `SELECT COUNT(*) AS people_before
     FROM tickets
     WHERE status = 'in_queue'
       AND created_at < $1`,
    [createdAt]
  );

  const peopleBefore = parseInt(result.rows[0].people_before);

  return {
    peopleBefore,
    queuePosition: peopleBefore + 1
  };
}

module.exports = {
  getQueueCount,
  createTicket,
  updateTicketStatus,
  getStudentQueue,
  getQueuePosition
};
