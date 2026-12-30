# Nhật Ký — TanStack Start + Firebase

Ứng dụng nhật ký dùng React 19, Firebase Authentication và Cloud Firestore.

## Chạy local

```powershell
npm.cmd install
npm.cmd run dev
```

Khi chưa có biến `VITE_FIREBASE_*`, ứng dụng chạy demo và lưu nhật ký trong `localStorage` của trình duyệt. Dữ liệu demo chỉ có trên thiết bị hiện tại.

## Biến môi trường Firebase

Sao chép `.env.example` thành `.env`, sau đó điền các biến sau:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID` (tùy chọn)

Khi deploy lên Vercel, Netlify hoặc Cloudflare Pages, thêm đầy đủ các biến trên vào Environment Variables của dự án.

## Cấu hình Firebase

1. Tạo ứng dụng Web trong Firebase project `diary-88256` và bật Authentication providers Google, Facebook, Email/Password.
2. Sao chép `.env.example` thành `.env` rồi điền cấu hình Web app. Không đưa file `.env` lên Git.
3. Trong Firebase Console → Authentication → Settings → Authorized domains, thêm `localhost` và domain triển khai của Vercel, Netlify hoặc Cloudflare Pages.
4. Triển khai `firestore.rules` vào Firestore Rules. Quy tắc giới hạn document `users/{uid}` cho đúng UID đã đăng nhập.
5. Chạy `npm.cmd run dev`. Đăng nhập lần đầu sẽ tạo `users/{uid}`; nếu document chưa có entry, nhật ký demo cũ trong `localStorage` sẽ được chuyển lên Firestore rồi mới xóa khỏi trình duyệt.

Google/Facebook popup có thể bị chặn trong trình duyệt nhúng. Hãy mở trang bằng Chrome hoặc Safari. Facebook cần cấu hình Facebook Login app trong Firebase Console.

## Build

```powershell
npm.cmd run build
```

## GitHub Pages

GitHub Pages build:

```powershell
$env:GITHUB_PAGES="true"
$env:VITE_BASE_PATH="/Diary1.2/"
npm.cmd run build:pages
npm.cmd run postbuild:pages
```