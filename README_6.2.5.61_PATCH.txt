PHYSICS HUB 6.2.5.61 — UPDATE CHANNEL FIX PATCH
================================================

Muc dich
--------
Patch nay sua hanh vi thanh noi cap nhat khong bien mat khi da o ban moi nhat,
lam cho cac nut kiem tra cap nhat co phan hoi that, va gia co quy trinh kich
hoat Service Worker khi co phien ban moi.

QUAN TRONG: Day la PATCH OVERLAY, khong phai full source ZIP. Nen ap dung:
Physics Hub 6.2.5.60 (da ap dung cac patch 6.2.5.59 va 6.2.5.60 truoc do).

Cac thay doi ung dung
--------------------
1. index.html
   - Tang version len 6.2.5.61.
   - Cac nut "Kiem tra cap nhat" goi kiem tra phien ban truoc; khong reload vo
     dieu kien.
   - Dong bo title, badge va noi dung hien thi version.
2. js/features/41-login-sync-password.js
   - Khong tao thanh noi khi server xac nhan ban hien tai la moi nhat.
   - Khi nguoi dung bam kiem tra thu cong: hien trang thai dang kiem tra, sau do
     thong bao thanh cong / loi / phat hien ban moi.
   - Neu mang loi, hien tab "THU LAI" co hanh dong retry; khi ket noi phuc hoi,
     tab loi duoc go bo neu version da dong bo.
   - Kiem tra version.json va index.html bang request no-store, nonce rieng;
     neu hai nguon lech version thi bao hosting/CDN chua dong bo, khong tu doan.
   - Phuc hoi yeu cau cap nhat bat buoc sau reload; overlay van chan su dung khi
     co ban moi, nhung hoan den khi hoc sinh nop bai neu dang trong phong thi.
   - Sua race condition Service Worker: neu worker bat dau o trang thai
     installing, van doi den installed va gui SKIP_WAITING, sau do doi activated.
3. version.json (TEP MOI)
   - Manifest version chuan cua ban 6.2.5.61. Phai dat cung thu muc voi index.html.
4. sw.js
   - Tang cache namespace len hv-6.2.5.61.
   - Bo qua cache cho version.json va URL co _hv_version_probe de moi lan kiem
     tra cham den mang/CDN, khong tao hang loat cache entry theo nonce.
5. js/features/30-community.js va 45-platform-upgrade.js
   - Dong bo version dung cho metadata va backup/diagnostics.

Hanh vi giao dien sau patch
---------------------------
- Dang dung ban moi nhat: khong con thanh noi "DA DUNG BAN MOI NHAT" tren man
  hinh. Day la hanh vi co chu dich de khong che noi dung lien tuc.
- Bam mot trong cac nut "Kiem tra cap nhat": neu moi nhat, co toast xac nhan;
  neu co ban moi, he thong hien tab/overlay bat buoc; neu probe loi, co tab THU LAI.
- Tab cap nhat bat buoc chi hien khi remote version lon hon version dang chay.
- Neu version.json va index.html khong cung version, hien loi deploy chua dong bo
  va khong ep cap nhat toi mot ban co the chua du file.

Cach trien khai
---------------
1. Sao luu ban dang chay.
2. Giai nen ZIP vao THU MUC GOC cua website, giu nguyen duong dan va ghi de cac
   tep trong patch. TEP version.json la tep moi, can duoc upload cung cap voi
   index.html.
3. Deploy dong bo trong CUNG MOT LAN phat hanh:
   - index.html
   - sw.js
   - version.json
   - js/features/30-community.js
   - js/features/41-login-sync-password.js
   - js/features/45-platform-upgrade.js
4. Neu hosting/CDN co cache, purge/revalidate index.html, sw.js, version.json va
   3 module JS tren. Version probe da dung query nonce + Cache-Control no-store
   va Service Worker bo qua cac request probe.
5. Mo lai trang mot lan de nap app 6.2.5.61. Trinh duyet cu o ban 6.2.5.60 se doc
   meta hv-version moi tu index.html va hien yeu cau cap nhat bat buoc.
6. Kiem tra:
   - Khi o ban 6.2.5.61 va hosting cung 6.2.5.61: khong co thanh noi tren goc.
   - Bam "Kiem tra cap nhat": co thong bao dang o ban moi nhat.
   - Thu nghiem tren staging: doi version.json + meta index len 6.2.5.62 va deploy
     dong bo; client 6.2.5.61 phai hien CẬP NHẬT BẮT BUỘC.
   - Phong thi dang mo: tab update chuyen xuong duoi, khong che bai; overlay chi
     quay lai sau su kien nop bai.

Kiem thu
--------
- 52/52 tep .js (bao gom sw.js): node --check dat.
- 33/33 bo test tools/test-*.mjs: dat.
- 69/69 fingerprint MD5 trong index.html va sw.js khop byte thuc.
- HTMLParser: 585 ID duy nhat, 69 asset noi bo ton tai, khong trung ID.
- Runtime test: latest hide, manual success toast, JSON/HTML fallback,
  version mismatch, offline retry, pending restore, exam deferral, SW activation,
  route-preserving reload.

Khong co SQL migration trong patch nay. Khong co API AI/LLM ben ngoai duoc them.
Kiem thu tren la Node/runtime harness; can xac nhan them tren hosting production sau deploy.
