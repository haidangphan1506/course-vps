(function (G) {
'use strict';
/* Bài pg2: quyền trong PostgreSQL: hạ quyền role app, cấp quyền tối thiểu cho từng role, và kiểm tra bằng đăng nhập thử. */
var V = G.VPS, C = G.COURSE, PG = C.PG, L = C.L, OK = C.OK, OKQ = PG.OKQ;

var D = {
  id: 'pg2', group: PG.GROUP, short: 'PostgreSQL: quyền tối thiểu',
  title: 'PostgreSQL (2): quyền tối thiểu cho từng role, GRANT và REVOKE',
  dek: 'Hạ quyền superuser của role app, cấp và thu hồi quyền trên database, schema và bảng bằng GRANT và REVOKE, hiểu vai trò của PUBLIC và quyền mặc định cho bảng tương lai, rồi kiểm tra bằng cách đăng nhập thử với từng role.',
  theory: [], quiz: [], lab: null, debugs: []
};
PG.insert(D, 'pg1');

D.theory = [
  { tag: 'Khái niệm', title: 'Quyền trong PostgreSQL: thuộc tính của role và quyền trên đối tượng', body: [
    'Có hai loại quyền. **Thuộc tính của role** quyết định role có làm được việc quản trị hay không (SUPERUSER, CREATEDB, CREATEROLE, LOGIN). **Quyền trên đối tượng** quyết định role được làm gì với database, schema hoặc bảng (CONNECT, USAGE, SELECT, INSERT...).',
    { tbl: [['Role', 'Thuộc tính đề xuất', 'Quyền trên đối tượng'], ['app', 'LOGIN, NOSUPERUSER, NOCREATEDB', 'CONNECT tutor_db; SELECT, INSERT, UPDATE, DELETE trên bảng'], ['reporter', 'LOGIN, NOSUPERUSER', 'CONNECT tutor_db; SELECT trên bảng (chỉ đọc)'], ['postgres', 'Superuser', 'Dùng để bảo trì, không đưa cho ứng dụng']] }
  ] },
  { tag: 'Cú pháp', title: 'GRANT và REVOKE, và vai trò của PUBLIC', body: [
    'Mỗi database có sẵn quyền CONNECT cho nhóm đặc biệt **PUBLIC** (tức là mọi role). Muốn chỉ role được cấp mới kết nối được, phải thu hồi quyền đó rồi cấp lại cho từng role.',
    { pre: ['REVOKE ALL ON DATABASE tutor_db FROM PUBLIC;', 'GRANT CONNECT ON DATABASE tutor_db TO app;', 'GRANT USAGE ON SCHEMA public TO reporter;', 'GRANT SELECT ON ALL TABLES IN SCHEMA public TO reporter;', 'GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app;'], cap: 'Mẫu quyền tối thiểu: thu hồi từ PUBLIC rồi cấp đúng từng quyền' },
    { note: 'GRANT ... ON ALL TABLES chỉ áp dụng cho bảng đã tồn tại lúc chạy lệnh. Bảng tạo sau này không tự có quyền.', kind: 'warn' }
  ] },
  { tag: 'Quyền tương lai', title: 'ALTER DEFAULT PRIVILEGES cho bảng sẽ tạo sau này', body: [
    'Khi migration của ứng dụng tạo bảng mới, bảng đó không tự cấp quyền cho reporter hay app. Lệnh `ALTER DEFAULT PRIVILEGES` đặt quyền mặc định cho các bảng mà một role cụ thể sẽ tạo về sau.',
    { pre: ['ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA public GRANT SELECT ON TABLES TO reporter;'], cap: 'Bảng do migrator tạo ra sẽ tự cấp SELECT cho reporter' },
    { tbl: [['Lệnh', 'Phạm vi'], ['GRANT ... ON ALL TABLES', 'Bảng đã có tại thời điểm chạy'], ['ALTER DEFAULT PRIVILEGES', 'Bảng sẽ được tạo bởi role đó về sau']] }
  ] },
  { tag: 'Kiểm tra', title: 'Kiểm tra quyền: đọc catalog và đăng nhập thử', body: [
    'Cách chắc chắn nhất là đăng nhập thử bằng role cần kiểm tra. Ngoài ra có thể đọc catalog: `SELECT rolname, rolsuper FROM pg_roles` và `SHOW password_encryption`.',
    { pre: ['docker exec tutor-postgres psql -U reporter -d tutor_db -c "SELECT CURRENT_USER"', 'docker exec tutor-postgres psql -U postgres -c "SHOW password_encryption"'], cap: 'Thử đăng nhập bằng reporter, và kiểm tra thuật toán băm mật khẩu' },
    { note: 'Từ PostgreSQL 14, password_encryption mặc định là scram-sha-256: mật khẩu được lưu dưới dạng băm, không lưu dạng rõ.', kind: 'tip' }
  ] }
];

D.quiz = C.QZ(102, [
  ['PUBLIC trong lệnh GRANT và REVOKE nghĩa là gì?', 'Mọi role trong cluster', ['Chỉ role postgres', 'Chỉ các role có LOGIN', 'Mọi người dùng hệ điều hành'], 'PUBLIC là nhóm ngầm chứa mọi role. Quyền cấp cho PUBLIC được hưởng bởi tất cả.'],
  ['Role app có SELECT trên bảng users. Có thể INSERT vào users không?', 'Không, phải cấp INSERT riêng', ['Có, SELECT bao gồm INSERT', 'Có, nếu role có LOGIN', 'Có, vì app là chủ của schema'], 'Mỗi quyền là một lần cấp riêng: SELECT, INSERT, UPDATE, DELETE.'],
  ['GRANT SELECT ON ALL TABLES IN SCHEMA public TO reporter áp dụng cho bảng nào?', 'Các bảng đã tồn tại tại thời điểm lệnh chạy', ['Mọi bảng tạo sau này', 'Mọi database trên máy', 'Chỉ các bảng do role postgres tạo'], 'Muốn quyền cho bảng tương lai, dùng ALTER DEFAULT PRIVILEGES.'],
  ['Lệnh nào để bảng do role migrator tạo về sau tự cấp SELECT cho reporter?', 'ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA public GRANT SELECT ON TABLES TO reporter', ['GRANT SELECT ON FUTURE TABLES TO reporter', 'ALTER ROLE reporter ALL SELECT', 'CREATE POLICY reporter ON public'], 'ALTER DEFAULT PRIVILEGES là cú pháp đúng cho quyền mặc định.'],
  ['password_encryption mặc định của PostgreSQL hiện nay là gì?', 'scram-sha-256', ['md5', 'Lưu dạng rõ', 'sha1'], 'Từ PostgreSQL 14, mật khẩu được băm bằng SCRAM-SHA-256.'],
  ['Vì sao nên REVOKE ALL ON DATABASE ... FROM PUBLIC trước khi GRANT CONNECT cho từng role?', 'Để chỉ những role được cấp mới kết nối được database', ['Để xoá database cũ', 'Để tăng tốc truy vấn', 'Vì PUBLIC không thể đăng nhập'], 'Mặc định PUBLIC có CONNECT trên database, nên mọi role đều vào được nếu không thu hồi.']
]);

D.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { PG.setup(s); },
  items: [
    { text: 'Hạ quyền role app: bỏ SUPERUSER, CREATEDB và CREATEROLE.', hint: 'docker exec tutor-postgres psql -U postgres -c "ALTER ROLE app NOSUPERUSER NOCREATEDB NOCREATEROLE"', check: function (s) { var r = s.W.pg && s.W.pg.roles.app; return !!r && r.super === false && !r.createdb && !r.createrole; } },
    { text: 'Tạo role reporter có LOGIN và mật khẩu Rp-82kLq9.', hint: "docker exec tutor-postgres psql -U postgres -c \"CREATE ROLE reporter LOGIN PASSWORD 'Rp-82kLq9'\"", check: function (s) { var r = s.W.pg && s.W.pg.roles.reporter; return !!r && r.login === true && !r.super; } },
    { text: 'Thu hồi quyền CONNECT mặc định của PUBLIC trên tutor_db.', hint: 'docker exec tutor-postgres psql -U postgres -c "REVOKE ALL ON DATABASE tutor_db FROM PUBLIC"', check: function (s) { return !!s.W.pg && s.W.pg.revokes.some(function (r) { return /DATABASE TUTOR_DB FROM PUBLIC/.test(r); }); } },
    { text: 'Cấp CONNECT trên tutor_db cho role app.', hint: 'docker exec tutor-postgres psql -U postgres -c "GRANT CONNECT ON DATABASE tutor_db TO app"', check: function (s) { return PG.grant(s, 'app', /^CONNECT ON DATABASE TUTOR_DB$/); } },
    { text: 'Cấp CONNECT trên tutor_db cho role reporter.', hint: 'docker exec tutor-postgres psql -U postgres -c "GRANT CONNECT ON DATABASE tutor_db TO reporter"', check: function (s) { return PG.grant(s, 'reporter', /^CONNECT ON DATABASE TUTOR_DB$/); } },
    { text: 'Cho reporter quyền USAGE trên schema public (để nhìn thấy các bảng).', hint: 'docker exec tutor-postgres psql -U postgres -c "GRANT USAGE ON SCHEMA public TO reporter"', check: function (s) { return PG.grant(s, 'reporter', /^USAGE ON SCHEMA PUBLIC$/); } },
    { text: 'Cấp SELECT trên mọi bảng của public cho reporter (chỉ đọc).', hint: 'docker exec tutor-postgres psql -U postgres -c "GRANT SELECT ON ALL TABLES IN SCHEMA public TO reporter"', check: function (s) { return PG.grant(s, 'reporter', /^SELECT ON ALL TABLES IN SCHEMA PUBLIC$/); } },
    { text: 'Cấp SELECT, INSERT, UPDATE, DELETE trên mọi bảng của public cho app.', hint: 'docker exec tutor-postgres psql -U postgres -c "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app"', check: function (s) { return PG.grant(s, 'app', /^SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA PUBLIC$/); } },
    { text: 'Kiểm tra mật khẩu được băm bằng gì: SHOW password_encryption.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW password_encryption"', check: OKQ(/^docker exec tutor-postgres psql -U postgres -c SHOW password_encryption$/) },
    { text: 'Đăng nhập thử bằng reporter vào tutor_db để xác nhận quyền: SELECT CURRENT_USER.', hint: 'docker exec tutor-postgres psql -U reporter -d tutor_db -c "SELECT CURRENT_USER"', check: OKQ(/^docker exec tutor-postgres psql -U reporter -d tutor_db -c SELECT CURRENT_USER$/) },
    { text: 'Xem lại toàn bộ role và thuộc tính bằng \\du.', hint: "docker exec tutor-postgres psql -U postgres -c '\\du'", check: OKQ(/^docker exec tutor-postgres psql -U postgres -c \\du$/) }
  ]
};

D.debugs = [
  { id: 'pg2d1', title: 'Ứng dụng báo "permission denied for database tutor_db" sau khi siết quyền',
    host: 'vps', user: 'haidangphan',
    symptom: L('$ docker logs tutor-api --tail 2', 'error: permission denied for database "tutor_db"', 'FATAL: Unable to connect to the database', '', '$ docker exec tutor-postgres psql -U postgres -c "\\du app"', ' app | (không có Superuser)'),
    story: 'Một người khác đã chạy REVOKE ALL ON DATABASE tutor_db FROM PUBLIC để khoá kết nối ngoài ý muốn. Sau đó role app không được cấp lại quyền CONNECT, nên API không vào được database. Container tutor-postgres vẫn chạy bình thường.',
    goal: 'Role app có CONNECT trên tutor_db trở lại. Không cấp lại SUPERUSER cho app.',
    hints: ['Lỗi nói rõ đây là quyền trên database, không phải mật khẩu. Thử hỏi: role nào đang có quyền CONNECT?', 'PUBLIC đã bị thu hồi, nên không còn ai kết nối được trừ những role được cấp riêng. app cũng không có quyền nào.', 'Cấp đúng quyền: GRANT CONNECT ON DATABASE tutor_db TO app. Không đổi app thành superuser để "cho chắc".'],
    fix: ['docker logs tutor-api --tail 2', 'docker exec tutor-postgres psql -U postgres -c "GRANT CONNECT ON DATABASE tutor_db TO app"'],
    cause: 'REVOKE từ PUBLIC có hiệu lực với mọi role, không riêng role đang lỗi. Khi thu hồi, phải cấp lại CONNECT cho đúng những role cần. Superuser sẽ che lỗi này nhưng làm mất hết hàng rào quyền.',
    setup: function (s) { PG.setup(s, { roles: { postgres: { super: true, login: true, pw: 'Pg-Super-9xK2' }, app: { super: false, login: true, pw: PG.PASS_APP } } }); s.W.pg.revokes = ['ALL ON DATABASE TUTOR_DB FROM PUBLIC']; },
    check: function (s) { return PG.grant(s, 'app', /^CONNECT ON DATABASE TUTOR_DB$/) && !s.W.pg.roles.app.super; }
  }
];

})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
