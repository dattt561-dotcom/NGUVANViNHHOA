# Physics Hub 6.2.5.61

## Sửa triệt để kênh cập nhật phiên bản

- Bỏ thanh nổi vĩnh viễn `ĐÃ DÙNG BẢN MỚI NHẤT`; khi remote version bằng local version, tab và overlay được gỡ hoàn toàn.
- Các nút footer/sidebar/mobile đổi từ reload thẳng sang kiểm tra phiên bản trước. Khi đã mới nhất, người dùng nhận toast xác nhận; khi có lỗi mạng, tab `Thử lại` thực hiện retry thực sự.
- Bổ sung `version.json` ở web root làm manifest phát hành, đối chiếu độc lập với `meta[name="hv-version"]` trong `index.html`.
- Khi `version.json` và `index.html` lệch version, báo lỗi đồng bộ deploy/CDN, không tự chọn version lớn hơn để ép nâng cấp.
- Probe dùng `cache: no-store`, nonce riêng, `Cache-Control`/`Pragma`; Service Worker bypass cache cho `_hv_version_probe` và `version.json` để tránh cache sai hoặc tích lũy hàng loạt URL nonce.
- Khôi phục yêu cầu update bắt buộc qua localStorage; giữ overlay khi có bản mới, hoãn chặn khi phòng thi đang hoạt động.
- Sửa race condition khi Service Worker còn `installing`: tiếp tục theo dõi đến `installed`, gửi `SKIP_WAITING`, rồi đợi `activated`/`controllerchange` trước reload.
- Giữ nguyên route và query hiện tại khi tải lại bản mới.
- Đồng bộ version trong `index.html`, `sw.js`, `30-community.js`, `45-platform-upgrade.js` lên `6.2.5.61`.

## Tệp thay đổi

Ứng dụng: `index.html`, `sw.js`, `version.json`, `js/features/30-community.js`, `js/features/41-login-sync-password.js`, `js/features/45-platform-upgrade.js`.

Kiểm thử: sáu test cập nhật version, asset release, parser AST, dark contrast và rebrand.

## Kiểm chứng

- 52/52 JavaScript files qua `node --check`.
- 33/33 test suites đạt.
- 69/69 MD5 asset khớp giữa HTML, Service Worker và file thực.
- HTMLParser: 585 ID duy nhất, đủ 69 asset nội bộ.
- ZIP patch integrity và SHA-256 được xác minh.

Không có SQL migration. Không có kiểm thử trực tiếp trên EdgeOne/production trong lượt này.
