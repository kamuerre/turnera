const mysql = require('mysql2/promise')

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Emilia00',
  database: 'turnera'
})

module.exports = pool