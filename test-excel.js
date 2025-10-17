// test-excel.js - Excel okuma testi
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

console.log('🔍 Excel Okuma Testi Başlıyor...');

// Basit test verisi oluştur
const testData = [
    ['Ad', 'Soyad', 'Yaş', 'Şehir'],
    ['Ahmet', 'Yılmaz', 25, 'İstanbul'],
    ['Ayşe', 'Demir', 30, 'Ankara'],
    ['Mehmet', 'Kaya', 35, 'İzmir']
];

// Test Excel dosyası oluştur
const testFilePath = path.join(__dirname, 'test.xlsx');
try {
    const ws = XLSX.utils.aoa_to_sheet(testData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TestSayfa');
    XLSX.writeFile(wb, testFilePath);
    console.log('✅ Test Excel dosyası oluşturuldu: test.xlsx');
} catch (error) {
    console.log('❌ Excel oluşturma hatası:', error.message);
    process.exit(1);
}

// Excel dosyasını oku
try {
    console.log('📖 Excel dosyası okunuyor...');
    const workbook = XLSX.readFile(testFilePath);
    console.log('✅ Excel okundu. Sayfalar:', workbook.SheetNames);
    
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    console.log('📊 Okunan veri:');
    console.log('   Satır sayısı:', jsonData.length);
    console.log('   İlk satır (başlık):', jsonData[0]);
    console.log('   Veri satırları:', jsonData.slice(1));
    
    // Test dosyasını sil
    fs.unlinkSync(testFilePath);
    console.log('✅ Test tamamlandı!');
    
} catch (error) {
    console.log('❌ Excel okuma hatası:', error.message);
    console.log('🔍 Hata detayı:', error);
}