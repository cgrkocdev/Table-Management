// test-mysql-detail.js - Detaylı MySQL testi
const mysql = require('mysql2');

console.log('🔍 DETAYLI MYSQL TESTİ...');
console.log('═'.repeat(50));

// Test 1: Basit bağlantı
console.log('1. Basit bağlantı testi...');
const connection1 = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: ''
});

connection1.connect((err) => {
    if (err) {
        console.log('❌ Basit bağlantı HATASI:', err.message);
        console.log('🔍 Hata kodu:', err.code);
    } else {
        console.log('✅ Basit bağlantı BAŞARILI!');
        
        // Veritabanlarını listele
        connection1.query('SHOW DATABASES', (err, results) => {
            if (err) {
                console.log('❌ Veritabanı listeleme hatası:', err.message);
            } else {
                console.log('📊 Mevcut veritabanları:');
                results.forEach(db => {
                    console.log('   -', db.Database);
                });
            }
            connection1.end();
        });
    }
});

// Test 2: excel_system bağlantısı
setTimeout(() => {
    console.log('\n2. excel_system bağlantı testi...');
    const connection2 = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'excel_system'
    });

    connection2.connect((err) => {
        if (err) {
            console.log('❌ excel_system bağlantı HATASI:', err.message);
        } else {
            console.log('✅ excel_system bağlantısı BAŞARILI!');
            
            // Tabloları kontrol et
            connection2.query('SHOW TABLES', (err, results) => {
                if (err) {
                    console.log('❌ Tablo listeleme hatası:', err.message);
                } else {
                    console.log('📋 Mevcut tablolar:');
                    if (results.length === 0) {
                        console.log('   ⚠️  Hiç tablo yok! SQL scripti çalıştırılmalı.');
                    } else {
                        results.forEach(table => {
                            const tableName = table.Tables_in_excel_system;
                            console.log('   -', tableName);
                            
                            // Her tablodaki kayıt sayısını göster
                            connection2.query(`SELECT COUNT(*) as count FROM ${tableName}`, (err, countResult) => {
                                if (!err) {
                                    console.log(`     📝 ${countResult[0].count} kayıt`);
                                }
                            });
                        });
                    }
                }
                connection2.end();
                console.log('\n✅ Test tamamlandı!');
            });
        }
    });
}, 1000);