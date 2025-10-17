// server-nodb.js - MySQL OLMADAN çalışan versiyon
const express = require('express');
const XLSX = require('xlsx');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Basit veri depolama (geçici)
let files = [
    {
        id: 1,
        original_name: 'örnek.xlsx',
        row_count: 3,
        upload_date: new Date()
    }
];

let fileData = {};

// Upload klasörü
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('✅ Uploads klasörü oluşturuldu');
}

// Multer
const upload = multer({ 
    dest: uploadDir
});

// 🏠 ANA SAYFA
app.get('/', (req, res) => {
    res.render('index', { 
        title: 'Excel Sistemi',
        files: files
    });
});

// ⬆️ UPLOAD SAYFASI
app.get('/upload', (req, res) => {
    res.render('upload', { title: 'Excel Yükle' });
});

// 📤 EXCEL YÜKLEME - MYSQL OLMADAN
app.post('/api/upload', upload.single('excelFile'), (req, res) => {
    console.log('=== EXCEL YÜKLEME BAŞLADI ===');
    
    try {
        // 1. Dosya kontrolü
        if (!req.file) {
            return res.json({ 
                success: false, 
                message: 'Lütfen bir Excel dosyası seçin' 
            });
        }

        console.log('✅ Dosya alındı:', req.file.originalname);

        // 2. Excel okuma
        const workbook = XLSX.readFile(req.file.path);
        console.log('✅ Excel okundu. Sayfalar:', workbook.SheetNames);

        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        console.log('📊 Ham veri satır sayısı:', jsonData.length);

        if (jsonData.length === 0) {
            fs.unlinkSync(req.file.path);
            return res.json({ 
                success: false, 
                message: 'Excel dosyasında veri bulunamadı' 
            });
        }

        const headers = jsonData[0] || [];
        const rows = jsonData.slice(1).filter(row => 
            row && row.length > 0 && !row.every(cell => cell === '' || cell === null)
        );

        console.log('🏷️  Başlıklar:', headers);
        console.log('📈 Veri satırları:', rows.length);

        // 3. Geçici depolamaya kaydet
        const newFile = {
            id: files.length + 1,
            original_name: req.file.originalname,
            row_count: rows.length,
            upload_date: new Date()
        };

        files.unshift(newFile); // En başa ekle

        // Satır verilerini kaydet
        fileData[newFile.id] = rows.map(row => {
            const rowObj = {};
            headers.forEach((header, index) => {
                rowObj[header] = row[index] !== undefined ? row[index] : '';
            });
            return rowObj;
        });

        // 4. Geçici dosyayı sil
        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.log(`✅ ${rows.length} satır kaydedildi. Dosya ID: ${newFile.id}`);

        // 5. Başarılı response
        res.json({
            success: true,
            message: `Excel dosyası başarıyla yüklendi! ${rows.length} satır kaydedildi.`,
            fileId: newFile.id,
            rowCount: rows.length
        });

    } catch (error) {
        console.log('❌ HATA:', error.message);

        // Geçici dosyayı sil
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.json({ 
            success: false, 
            message: 'Hata: ' + error.message 
        });
    }
});

// 👁️ DOSYA GÖRÜNTÜLEME
app.get('/file/:id', (req, res) => {
    const fileId = parseInt(req.params.id);
    const file = files.find(f => f.id === fileId);
    
    if (!file) {
        return res.redirect('/');
    }
    
    const data = fileData[fileId] || [];
    const headers = data.length > 0 ? Object.keys(data[0]) : [];
    
    res.render('view-file', {
        title: file.original_name,
        file: file,
        data: data,
        headers: headers
    });
});

// 🚀 SUNUCUYU BAŞLAT
app.listen(PORT, () => {
    console.log('══════════════════════════════════════════════════');
    console.log('🚀 EXCEL SİSTEMİ ÇALIŞIYOR!');
    console.log('📍 http://localhost:' + PORT);
    console.log('💡 MySQL OLMADAN - Geçici depolama');
    console.log('══════════════════════════════════════════════════');
});