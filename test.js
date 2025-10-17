// test.js - Sadece veritabanı testi
const mysql = require('mysql2');

console.log('🔍 Veritabanı Testi Başlıyor...');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'excel_system'
});

db.connect((err) => {
    if (err) {
        console.log('❌ MYSQL HATASI:', err.message);
        console.log('🔍 Hata Kodu:', err.code);
        console.log('💡 ÇÖZÜM:');
        console.log('   1. XAMPP kontrol edin -> Apache ve MySQL çalışıyor mu?');
        console.log('   2. phpMyAdmin açılıyor mu? http://localhost/phpmyadmin');
        console.log('   3. excel_system veritabanı var mı?');
        process.exit(1);
    } else {
        console.log('✅ MYSQL BAĞLANTISI BAŞARILI!');
        
        // Tabloları kontrol et
        db.query('SHOW TABLES', (err, results) => {
            if (err) {
                console.log('❌ Tablo listeleme hatası:', err.message);
            } else {
                console.log('📊 MEVCUT TABLOLAR:');
                results.forEach(table => {
                    console.log('   -', table.Tables_in_excel_system);
                });
            }
            
            // Örnek verileri kontrol et
            db.query('SELECT * FROM uploaded_files', (err, files) => {
                if (err) {
                    console.log('❌ Veri okuma hatası:', err.message);
                } else {
                    console.log(`📁 uploaded_files: ${files.length} kayıt`);
                    files.forEach(file => {
                        console.log(`   - ID: ${file.id}, Dosya: ${file.original_name}`);
                    });
                }
                
                db.end();
                console.log('✅ Test tamamlandı!');
            });
        });
    }
});