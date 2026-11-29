(function (G) {
'use strict';
/* Bài pg3: vận hành PostgreSQL: xem log, kiểm tra sẵn sàng, nạp lại cấu hình, bảo trì (VACUUM, ANALYZE) và nâng cấp an toàn. */
var V = G.VPS, C = G.COURSE, PG = C.PG, L = C.L, OK = C.OK, OKQ = PG.OKQ;

var D = {
  id: 'pg3', group: PG.GROUP, short: 'PostgreSQL: vận hành',
  title: 'PostgreSQL (3): log, bảo trì, kết nối và nâng cấp an toàn',
  dek: 'Đọc log và kiểm tra sẵn sàng của Postgres trong container, nạp lại cấu hình mà không khởi động lại, hiểu VACUUM và ANALYZE, giới hạn kết nối, và vì sao nâng cấp major version không chỉ là đổi tag image.',
  theory: [], quiz: [], lab: null, debugs: []
};
PG.insert(D, 'pg2');

D.theory = [
  { tag: 'Giám sát', title: 'Log, pg_isready và cách biết Postgres đang khoẻ', body: [
    'Postgres ghi log ra stderr, nên `docker logs` là nơi đầu tiên cần xem. `pg_isready` chỉ trả lời một câu: server có nhận kết nối không. Nó không kiểm tra dữ liệu hay quyền.',
    { pre: ['docker logs tutor-postgres --tail 50', 'docker exec tutor-postgres pg_isready', '# /var/run/postgresql:5432 - accepting connections'], cap: 'Ba bước kiểm tra đầu tiên khi API báo không kết nối được DB' },
    { tbl: [['Dòng trong log', 'Ý nghĩa', 'Hướng xử lý'], ['FATAL: password authentication failed', 'Sai mật khẩu hoặc mật khẩu đã đổi', 'Đổi trong DB bằng ALTER ROLE'], ['FATAL: too many clients already', 'Đã đạt max_connections', 'Dùng connection pool, đừng tăng bừa'], ['could not write to file: No space left on device', 'Đĩa đầy (WAL hoặc dữ liệu)', 'Dọn đĩa trước, rồi mới khởi động']] }
  ] },
  { tag: 'Cấu hình', title: 'Nạp lại cấu hình và giới hạn kết nối', body: [
    'Một số thiết lập (như pg_hba.conf, và phần lớn tham số có ngữ cảnh `reload`) được nạp lại bằng `pg_reload_conf()`, không cần khởi động lại. Các tham số như `max_connections` cần khởi động lại server.',
    { pre: ['docker exec tutor-postgres psql -U postgres -c "SELECT pg_reload_conf()"'], cap: 'Nạp lại pg_hba.conf và các tham số kiểu reload' },
    { ul: ['max_connections mặc định là 100. Mỗi kết nối tốn bộ nhớ và tranh tài nguyên với các kết nối khác.', 'Ứng dụng nên dùng connection pool (pool của TypeORM, PgBouncer) thay vì mở kết nối cho mỗi request.', 'Tăng max_connections chỉ là hoãn vấn đề nếu nguyên nhân là kết nối bị rò rỉ.'] }
  ] },
  { tag: 'Bảo trì', title: 'MVCC, VACUUM và ANALYZE', body: [
    'Khi UPDATE hay DELETE, Postgres không xoá dòng cũ ngay mà đánh dấu là "chết" (dead tuple), để các transaction đang đọc vẫn thấy dữ liệu nhất quán. **VACUUM** thu hồi chỗ của các dòng chết để tái sử dụng. **ANALYZE** cập nhật thống kê để planner chọn kế hoạch truy vấn tốt.',
    { tbl: [['Lệnh', 'Làm gì', 'Khi nào'], ['autovacuum', 'Tự chạy VACUUM và ANALYZE nền', 'Mặc định bật; hầu hết trường hợp đủ dùng'], ['VACUUM ANALYZE bảng', 'Thu hồi chỗ và cập nhật thống kê ngay', 'Sau khi xoá hoặc cập nhật rất nhiều dòng'], ['VACUUM FULL', 'Viết lại cả bảng, khoá bảng', 'Chỉ khi chấp nhận thời gian khoá, có backup']] },
    { note: 'VACUUM FULL giữ khoá bảng trong suốt quá trình chạy. Trên API đang phục vụ người dùng, hãy lên lịch trong giờ thấp điểm, hoặc không dùng.', kind: 'warn' }
  ] },
  { tag: 'Nâng cấp', title: 'Nâng cấp: minor an toàn, major cần dump hoặc pg_upgrade', body: [
    'Đổi tag từ `postgres:16.3` sang `postgres:16.4` là bản vá cùng major, dữ liệu tương thích. Đổi từ `postgres:15` sang `postgres:16` thì thư mục dữ liệu cũ **không tương thích**: container sẽ không khởi động được. Phải dump rồi restore vào bản mới, hoặc dùng pg_upgrade.',
    { ul: ['Ghim tag cụ thể như postgres:16 thay vì postgres:latest, để pull lại không tự đổi major.', 'Sao lưu trước mọi lần nâng cấp, và thử restore bản sao lưu vào một container tạm.', 'Đọc ghi chú phát hành của bản mới về các thay đổi không tương thích.'] },
    { note: 'Lỗi "database files are incompatible with server" nghĩa là volume được khởi tạo bởi major version khác. Đừng xoá volume để "sửa": đó là xoá dữ liệu.', kind: 'warn' }
  ] }
];

D.quiz = C.QZ(103, [
  ['VACUUM làm gì trong PostgreSQL?', 'Thu hồi chỗ của các dòng đã bị UPDATE hoặc DELETE để tái sử dụng', ['Xoá hẳn các bảng không dùng', 'Nén file backup', 'Khởi động lại server'], 'Dòng cũ được đánh dấu chết cho đến khi VACUUM dọn. Autovacuum thường làm việc này tự động.'],
  ['ANALYZE giúp gì cho truy vấn?', 'Cập nhật thống kê để planner chọn kế hoạch truy vấn tốt hơn', ['Mã hoá dữ liệu', 'Tạo index tự động', 'Tăng max_connections'], 'Planner dựa vào thống kê về số dòng và phân bố giá trị. Thống kê cũ có thể làm truy vấn chậm đi.'],
  ['Đổi image từ postgres:15 sang postgres:16 rồi khởi động trên volume cũ thường gây ra gì?', 'Container lỗi vì thư mục dữ liệu của major cũ không tương thích', ['Migrate tự động, không có rủi ro', 'Mất mật khẩu nhưng dữ liệu còn', 'Không có gì xảy ra'], 'Nâng cấp major cần dump và restore, hoặc pg_upgrade. Chỉ đổi tag là không đủ.'],
  ['Ghim image postgres:16 thay vì postgres:latest có lợi gì?', 'Pull lại không tự đổi sang major version khác', ['Image nhỏ hơn', 'Truy vấn nhanh hơn', 'Không cần backup nữa'], 'Tag latest có thể trỏ sang major mới ở lần pull sau, làm container không khởi động được với volume cũ.'],
  ['Vì sao không nên tăng max_connections lên rất lớn để sửa lỗi "too many clients"?', 'Mỗi kết nối tốn bộ nhớ và tranh tài nguyên; nên dùng pool và tìm kết nối bị rò', ['Vì Postgres không đọc được bảng khi có nhiều kết nối', 'Vì chỉ cần khi bật SSL', 'Vì tham số đó không có tác dụng'], 'Tăng giới hạn chỉ che triệu chứng nếu ứng dụng mở kết nối mà không đóng.'],
  ['Lệnh nào xem log server Postgres trong container tutor-postgres?', 'docker logs tutor-postgres --tail 50', ['docker inspect tutor-postgres --format {{.Image}}', 'docker volume ls', 'docker system prune'], 'Postgres ghi log ra stderr, và Docker lưu lại đầu ra đó.']
]);

D.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { PG.setup(s); },
  items: [
    { text: 'Xem 50 dòng log cuối của tutor-postgres.', hint: 'docker logs tutor-postgres --tail 50', check: OKQ(/^docker logs tutor-postgres --tail 50$/) },
    { text: 'Kiểm tra Postgres có nhận kết nối không bằng pg_isready trong container.', hint: 'docker exec tutor-postgres pg_isready', check: OKQ(/^docker exec tutor-postgres pg_isready$/) },
    { text: 'Xem thuật toán băm mật khẩu hiện hành: SHOW password_encryption.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW password_encryption"', check: OKQ(/^docker exec tutor-postgres psql -U postgres -c SHOW password_encryption$/) },
    { text: 'Nạp lại cấu hình mà không khởi động lại: SELECT pg_reload_conf().', hint: 'docker exec tutor-postgres psql -U postgres -c "SELECT pg_reload_conf()"', check: OKQ(/^docker exec tutor-postgres psql -U postgres -c SELECT pg_reload_conf\(\)$/) },
    { text: 'Xem các volume Docker, để biết volume pgdata còn đó (đừng xoá nó).', hint: 'docker volume ls', check: OKQ(/^docker volume ls$/) },
    { text: 'Xem dung lượng Docker đang dùng: docker system df.', hint: 'docker system df', check: OKQ(/^docker system df$/) }
  ]
};

})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
