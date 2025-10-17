// test-mysql-simple.js - Basit bağlantı testi
const mysql = require('mysql2');

console.log('🔍 MySQL Basit Bağlantı Testi...');

// ÇOK BASİT bağlantı
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: ''
});

connection.connect((err) => {
    if (err) {
        console.log('❌ MySQL Bağlantı Hatası:', err.message);
        console.log('🔍 Hata Kodu:', err.code);
        console.log('💡 ÇÖZÜM ADIMLARI:');
        console.log('   1. XAMPP kontrol panelini açın');
        console.log('   2. MySQL "Running" durumunda mı?');
        console.log('   3. Port 3306 kullanılıyor mu?');
        console.log('   4. Firewall MySQL engelliyor mu?');
    } else {
        console.log('✅ MySQL Bağlantısı BAŞARILI!');
        
        // Veritabanını kontrol et
        connection.query('SHOW DATABASES LIKE "excel_system"', (err, results) => {
            if (err) {
                console.log('❌ Veritabanı sorgu hatası:', err.message);
            } else if (results.length === 0) {
                console.log('❌ excel_system veritabanı BULUNAMADI!');
                console.log('💡 phpMyAdminde oluşturmanız gerekiyor');
            } else {
                console.log('✅ excel_system veritabanı MEVCUT');
            }
            
            connection.end();
        });
    }
});