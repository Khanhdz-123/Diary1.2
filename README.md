# Nhật Ký — TanStack Start + Firebase

Ứng dụng nhật ký dùng React 19, Firebase Authentication và Cloud Firestore.

## Chạy demo local

```powershell
npm.cmd install
npm.cmd run dev
```

Khi chưa có biến `VITE_FIREBASE_*`, ứng dụng chạy demo và lưu nhật ký trong `localStorage` của trình duyệt. Dữ liệu demo chỉ có trên thiết bị hiện tại.

## Cấu hình Firebase

1. Tạo ứng dụng Web trong Firebase project `diary-88256` và bật Authentication providers Google, Facebook, Email/Password.
2. Sao chép `.env.example` thành `.env` rồi điền cấu hình Web app. Không đưa secret hoặc file `.env` lên Git.
3. Trong Authentication → Settings → Authorized domains, thêm `localhost` và domain triển khai.
4. Triển khai `firestore.rules` vào Firestore Rules. Quy tắc giới hạn document `users/{uid}` cho đúng UID đã đăng nhập.
5. Chạy `npm.cmd run dev`. Đăng nhập lần đầu sẽ tạo `users/{uid}`; nếu document chưa có entry, nhật ký demo cũ trong `localStorage` sẽ được chuyển lên Firestore rồi mới xóa khỏi trình duyệt.

Google/Facebook popup có thể bị chặn trong trình duyệt nhúng. Hãy mở trang bằng Chrome hoặc Safari. Facebook cần cấu hình Facebook Login app trong Firebase Console.

## Build

```powershell
npm.cmd run build
```