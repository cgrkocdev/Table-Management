const express = require('express');
const mysql = require('mysql2');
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

// 🗄️ MYSQL BAĞLANTISI
let db;

function connectToMySQL() {
    db = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'excel_system'
    });

    db.connect((err) => {
        if (err) {
            console.log('❌ MySQL Bağlantı Hatası:', err.message);
            setTimeout(connectToMySQL, 5000);
        } else {
            console.log('✅ MySQL Bağlantısı Başarılı!');
            
            db.on('error', (err) => {
                console.log('❌ MySQL Bağlantı Koptu:', err.message);
                if (err.code === 'PROTOCOL_CONNECTION_LOST') {
                    connectToMySQL();
                }
            });
        }
    });
}

connectToMySQL();

// Upload klasörü
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer
const upload = multer({ 
    dest: uploadDir,
    fileFilter: (req, file, cb) => {
        const allowed = ['.xlsx', '.xls'];
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, allowed.includes(ext));
    },
    limits: { fileSize: 10 * 1024 * 1024 }
});

// 🏠 ANA SAYFA
app.get('/', (req, res) => {
    if (!db || db.state === 'disconnected') {
        return res.render('index', { 
            title: 'Excel Yönetim Sistemi',
            files: [],
            stats: {
                totalFiles: 0,
                totalRows: 0,
                totalSize: 0
            }
        });
    }

    const sql = `
        SELECT uf.*, COUNT(fd.id) as data_count 
        FROM uploaded_files uf 
        LEFT JOIN file_data fd ON uf.id = fd.file_id 
        GROUP BY uf.id 
        ORDER BY uf.upload_date DESC
    `;
    
    db.query(sql, (err, files) => {
        if (err) {
            console.log('Ana sayfa sorgu hatası:', err.message);
            files = [];
        }
        
        // İstatistikleri hesapla
        const stats = {
            totalFiles: files.length,
            totalRows: files.reduce((sum, file) => sum + (file.row_count || 0), 0),
            totalSize: files.reduce((sum, file) => sum + (file.file_size || 0), 0)
        };
        
        res.render('index', { 
            title: 'Excel Yönetim Sistemi',
            files: files || [],
            stats: stats
        });
    });
});

// ⬆️ UPLOAD SAYFASI
app.get('/upload', (req, res) => {
    res.render('upload', { title: 'Excel Yükle - Excel Yönetim Sistemi' });
});

// 🔍 AYNI DOSYA KONTROLÜ
function checkExistingFile(originalName, callback) {
    const sql = 'SELECT id, file_name, original_name, upload_date FROM uploaded_files WHERE original_name = ? ORDER BY upload_date DESC LIMIT 1';
    
    db.query(sql, [originalName], (err, results) => {
        if (err) {
            console.log('Dosya kontrol hatası:', err.message);
            callback(err, null);
        } else {
            callback(null, results.length > 0 ? results[0] : null);
        }
    });
}

// 📝 BENZERSİZ DOSYA ADI OLUŞTUR
function generateUniqueFileName(originalName) {
    const ext = path.extname(originalName);
    const name = path.basename(originalName, ext);
    const timestamp = new Date().toISOString()
        .replace(/[:.]/g, '-')
        .replace('T', '_')
        .substring(0, 16);
    
    return `${name}_${timestamp}${ext}`;
}

// 📤 EXCEL YÜKLEME
app.post('/api/upload', upload.single('excelFile'), (req, res) => {
    console.log('=== EXCEL YÜKLEME BAŞLADI ===');
    
    if (!db || db.state === 'disconnected') {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        return res.json({ 
            success: false, 
            message: 'Veritabanı bağlantısı yok. Lütfen tekrar deneyin.' 
        });
    }

    if (!req.file) {
        return res.json({ 
            success: false, 
            message: 'Lütfen bir Excel dosyası seçin' 
        });
    }

    console.log('📁 Dosya:', req.file.originalname);

    try {
        // Excel okuma
        const workbook = XLSX.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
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

        const fileName = path.basename(req.file.originalname, path.extname(req.file.originalname));
        const originalFileName = req.file.originalname;

        // AYNI DOSYA KONTROLÜ
        checkExistingFile(originalFileName, (err, existingFile) => {
            if (err) {
                if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
                return res.json({ 
                    success: false, 
                    message: 'Dosya kontrol hatası: ' + err.message 
                });
            }

            if (existingFile) {
                // Aynı isimde dosya var - kullanıcıya seçenek sun
                console.log('⚠️  Aynı isimde dosya mevcut. ID:', existingFile.id);
                
                if (fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }

                return res.json({
                    success: true,
                    exists: true,
                    existingFile: existingFile,
                    fileName: fileName,
                    originalName: originalFileName,
                    headers: headers,
                    preview: rows.slice(0, 3),
                    totalRows: rows.length,
                    totalColumns: headers.length,
                    fileSize: req.file.size,
                    filePath: req.file.path,
                    message: 'Aynı isimde dosya mevcut'
                });
            } else {
                // Yeni dosya - doğrudan kaydet
                saveToDatabase(
                    fileName,
                    originalFileName,
                    headers,
                    rows,
                    req.file.size,
                    req.file.path,
                    null,
                    'create',
                    res
                );
            }
        });

    } catch (error) {
        console.log('❌ HATA:', error.message);
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        res.json({ 
            success: false, 
            message: 'Hata: ' + error.message 
        });
    }
});

// 💾 VERİTABANINA KAYDET
function saveToDatabase(fileName, originalName, headers, rows, fileSize, filePath, existingFileId, action, res) {
    let finalFileName = fileName;
    let finalOriginalName = originalName;

    if (action === 'create') {
        finalOriginalName = generateUniqueFileName(originalName);
        finalFileName = path.basename(finalOriginalName, path.extname(finalOriginalName));
    }

    const tableName = 'excel_' + finalFileName.toLowerCase().replace(/[^a-z0-9]/g, '_');

    const insertFileSQL = `
        INSERT INTO uploaded_files 
        (file_name, original_name, table_name, row_count, column_count, file_size) 
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    const updateFileSQL = `
        UPDATE uploaded_files 
        SET file_name = ?, original_name = ?, row_count = ?, column_count = ?, file_size = ?, upload_date = NOW() 
        WHERE id = ?
    `;

    // Kayıt işlemi
    const saveOperation = (callback) => {
        if (action === 'update' && existingFileId) {
            db.query(
                updateFileSQL,
                [finalFileName, finalOriginalName, rows.length, headers.length, fileSize, existingFileId],
                (err, result) => {
                    callback(err, existingFileId);
                }
            );
        } else {
            db.query(
                insertFileSQL,
                [finalFileName, finalOriginalName, tableName, rows.length, headers.length, fileSize],
                (err, result) => {
                    callback(err, result ? result.insertId : null);
                }
            );
        }
    };
    
    saveOperation((err, fileId) => {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        if (err) {
            console.log('❌ VERİTABANI HATASI:', err.message);
            return res.json({ 
                success: false, 
                message: 'Veritabanı hatası: ' + err.message 
            });
        }

        if (!fileId) {
            return res.json({ 
                success: false, 
                message: 'Dosya ID alınamadı' 
            });
        }

        console.log('✅ Dosya kaydedildi. ID:', fileId);

        // Eğer güncelleme yapılıyorsa, eski verileri temizle
        if (action === 'update' && existingFileId) {
            db.query('DELETE FROM file_data WHERE file_id = ?', [existingFileId], (err) => {
                if (err) {
                    console.log('❌ Eski verileri temizleme hatası:', err.message);
                }
                saveRowsData(fileId, headers, rows, res, action);
            });
        } else {
            saveRowsData(fileId, headers, rows, res, action);
        }
    });
}

// 📝 SATIR VERİLERİNİ KAYDET
function saveRowsData(fileId, headers, rows, res, action) {
    if (rows.length === 0) {
        return res.json({
            success: true,
            message: action === 'update' ? 'Dosya güncellendi' : 'Dosya yüklendi',
            fileId: fileId,
            rowCount: 0,
            action: action
        });
    }

    let savedRows = 0;
    const totalRows = rows.length;

    rows.forEach((row, index) => {
        const rowData = {};
        headers.forEach((header, colIndex) => {
            rowData[header] = row[colIndex] !== undefined ? row[colIndex] : '';
        });

        db.query(
            'INSERT INTO file_data (file_id, row_data) VALUES (?, ?)',
            [fileId, JSON.stringify(rowData)],
            (err) => {
                if (err) {
                    console.log('❌ Satır kayıt hatası:', err.message);
                } else {
                    savedRows++;
                }

                if (index === totalRows - 1) {
                    console.log(`✅ ${savedRows}/${totalRows} satır kaydedildi`);
                    
                    res.json({
                        success: true,
                        message: action === 'update' 
                            ? `Dosya başarıyla güncellendi! ${savedRows} satır kaydedildi.` 
                            : `Excel dosyası başarıyla yüklendi! ${savedRows} satır kaydedildi.`,
                        fileId: fileId,
                        rowCount: savedRows,
                        action: action
                    });
                }
            }
        );
    });
}

// 🔄 DOSYA GÜNCELLEME veya YENİ OLUŞTURMA
app.post('/api/handle-existing', (req, res) => {
    const { action, existingFileId, fileName, originalName, headers, rows, fileSize, filePath } = req.body;

    console.log('🔄 Dosya işleme:', action, 'File ID:', existingFileId);

    if (!db || db.state === 'disconnected') {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
        return res.json({ 
            success: false, 
            message: 'Veritabanı bağlantısı yok' 
        });
    }

    saveToDatabase(
        fileName,
        originalName,
        headers,
        rows,
        fileSize,
        filePath,
        existingFileId,
        action,
        res
    );
});

// 🗑️ DOSYA SİLME
app.delete('/api/files/:id', (req, res) => {
    const fileId = req.params.id;
    
    if (!db || db.state === 'disconnected') {
        return res.json({ 
            success: false, 
            message: 'Veritabanı bağlantısı yok' 
        });
    }

    // Önce file_data'dan sil
    db.query('DELETE FROM file_data WHERE file_id = ?', [fileId], (err) => {
        if (err) {
            console.log('File_data silme hatası:', err.message);
            return res.json({ 
                success: false, 
                message: 'Silme hatası: ' + err.message 
            });
        }

        // Sonra uploaded_files'dan sil
        db.query('DELETE FROM uploaded_files WHERE id = ?', [fileId], (err, result) => {
            if (err) {
                console.log('Uploaded_files silme hatası:', err.message);
                return res.json({ 
                    success: false, 
                    message: 'Silme hatası: ' + err.message 
                });
            }

            if (result.affectedRows === 0) {
                return res.json({ 
                    success: false, 
                    message: 'Dosya bulunamadı' 
                });
            }

            console.log('✅ Dosya silindi. ID:', fileId);
            res.json({ 
                success: true, 
                message: 'Dosya başarıyla silindi' 
            });
        });
    });
});

// 👁️ DOSYA GÖRÜNTÜLEME
app.get('/file/:id', (req, res) => {
    const fileId = req.params.id;
    
    if (!db || db.state === 'disconnected') {
        return res.redirect('/');
    }

    db.query('SELECT * FROM uploaded_files WHERE id = ?', [fileId], (err, files) => {
        if (err || files.length === 0) {
            return res.redirect('/');
        }
        
        const file = files[0];
        
        db.query('SELECT row_data FROM file_data WHERE file_id = ? ORDER BY id', [fileId], (err, dataResults) => {
            let rows = [];
            let headers = [];
            
            if (!err && dataResults.length > 0) {
                rows = dataResults.map(item => {
                    try {
                        return JSON.parse(item.row_data);
                    } catch (e) {
                        return {};
                    }
                });
                
                if (rows.length > 0) {
                    headers = Object.keys(rows[0]);
                }
            }
            
            res.render('view-file', {
                title: file.original_name + ' - Excel Yönetim Sistemi',
                file: file,
                data: rows,
                headers: headers
            });
        });
    });
});

// 🚀 SUNUCUYU BAŞLAT
app.listen(PORT, () => {
    console.log('══════════════════════════════════════════════════');
    console.log('🚀 EXCEL YÖNETİM SİSTEMİ ÇALIŞIYOR!');
    console.log('📍 http://localhost:' + PORT);
    console.log('💡 Tüm Özellikler Aktif:');
    console.log('   ✅ Profesyonel Tasarım');
    console.log('   ✅ Aynı Dosya Kontrolü'); 
    console.log('   ✅ Silme Butonu');
    console.log('   ✅ İstatistikler');
    console.log('══════════════════════════════════════════════════');
});