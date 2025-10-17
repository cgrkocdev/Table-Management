// test-db-pool.js
const mysql = require('mysql2');

console.log('🔍 MySQL Pool Testi...');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'excel_system',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test bağlantısı
pool.getConnection((err, connection) => {
    if (err) {
        console.log('❌ Pool Bağlantı Hatası:', err.message);
        process.exit(1);
    }
    
    console.log('✅ Pool Bağlantısı Başarılı!');
    
    // Test sorgusu
    connection.query('SELECT 1 + 1 AS result', (err, results) => {
        if (err) {
            console.log('❌ Sorgu Hatası:', err.message);
        } else {
            console.log('✅ Sorgu Başarılı. Sonuç:', results[0].result);
        }
        
        // Bağlantıyı serbest bırak
        connection.release();
        
        // Pool'u kapat
        pool.end(() => {
            console.log('✅ Pool kapatıldı');
        });
    });
});