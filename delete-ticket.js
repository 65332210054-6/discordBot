require('dotenv').config();
const pool = require('./db');
pool.query("DELETE FROM tickets WHERE student_id='65332210054-6'").then(() => {
    console.log("Deleted test ticket");
    process.exit(0);
}).catch(console.error);
