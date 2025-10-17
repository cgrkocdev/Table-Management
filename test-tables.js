// test-tables.js - Tablo kontrol testi
const mysql = require('mysql2');

console.log('🔍 TABLO KONTROL TESTİ...');
console.log('═'.repeat(50));

const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'excel_system'
});

connection.connect((err) => {
    if (err) {
        console.log('❌ Bağlantı hatası:', err.message);
        process.exit(1);
    }

    console.log('✅ MySQL bağlantısı başarılı!');

    // 1. uploaded_files tablosu kontrolü
    connection.query('DESCRIBE uploaded_files', (err, results) => {
        if (err) {
            console.log('❌ uploaded_files tablosu yok!');
            process.exit(1);
        }

        console.log('📋 uploaded_files Sütunları:');
        results.forEach(column => {
            console.log(`   ✅ ${column.Field} (${column.Type})`);
        });

        // 2. file_data tablosu kontrolü
        connection.query('DESCRIBE file_data', (err, results) => {
            if (err) {
                console.log('❌ file_data tablosu yok!');
                process.exit(1);
            }

            console.log('📋 file_data Sütunları:');
            results.forEach(column => {
                console.log(`   ✅ ${column.Field} (${column.Type})`);
            });

            // 3. Örnek verileri kontrol et
            connection.query('SELECT * FROM uploaded_files', (err, files) => {
                if (err) {
                    console.log('❌ Veri okuma hatası:', err.message);
                } else {
                    console.log(`📁 uploaded_files: ${files.length} kayıt`);
                    files.forEach(file => {
                        console.log(`   📄 ID: ${file.id}, Dosya: "${file.original_name}"`);
                        console.log(`      Satır: ${file.row_count}, Sütun: ${file.column_count}`);
                    });
                }

                connection.query('SELECT COUNT(*) as count FROM file_data', (err, dataCount) => {
                    if (!err) {
                        console.log(`📊 file_data: ${dataCount[0].count} satır veri`);
                    }

                    connection.end();
                    console.log('✅ Tablo testi tamamlandı!');
                });
            });
        });
    });
});