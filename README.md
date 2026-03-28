# 📋 Attendance Scheduler — Bảng Chấm Công Xoay Vòng

Hệ thống tự động phân bổ lịch làm việc xoay vòng, đảm bảo mỗi người **tối đa 10 ngày/tháng**.

---

## 🚀 Cài đặt và chạy

### Yêu cầu
- **Node.js** phiên bản 18 trở lên — [Tải tại đây](https://nodejs.org/)

### Bước 1: Cài đặt dependencies
```bash
npm install
```

### Bước 2: Chạy ứng dụng

**Cách 1 — Double-click (Windows):**
> Double-click file `start.bat`

**Cách 2 — Dùng terminal:**
```bash
npm start
```

### Bước 3: Mở trình duyệt
Truy cập: **http://127.0.0.1:5173/**

---

## 📖 Hướng dẫn sử dụng

1. **Import Excel** → Click nút "Import Excel" hoặc kéo thả file vào drop zone
2. **Tạo lịch** → Click "⚡ Tạo lịch" để hệ thống tự động phân bổ
3. **Xem lịch** → Calendar grid hiển thị ✓ cho ngày làm
4. **Chỉnh sửa** → Click vào ô để toggle ngày làm/nghỉ (hệ thống kiểm tra constraint)
5. **Xuất Excel** → Click "📊 Xuất Excel" — file lưu tại `./exports/`

---

## 📁 Cấu trúc thư mục

```
attendance/
├── dist/               ← Build sản phẩm (đã build sẵn)
├── exports/            ← File Excel xuất ra
├── src/                ← Source code
├── server.js           ← Server chạy production
├── start.bat           ← Double-click để chạy (Windows)
├── package.json        ← Dependencies
└── README.md           ← File này
```

---

## 🔧 Dành cho developer

```bash
# Chạy dev mode (hot reload)
npm run dev

# Build production
npm run build

# Chạy production
npm start
```
