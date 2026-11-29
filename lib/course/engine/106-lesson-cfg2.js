(function (G) {
'use strict';
/* Bài cfg2: đọc và kiểm tra cấu hình PostgreSQL đang hiệu lực (SHOW, pg_settings, pg_hba.conf). */
var V = G.VPS, C = G.COURSE, L = C.L, M = C.M, ran = C.ran, SD = C.SD;
function R(re) { return function (s) { return ran(s, re); }; }
function cnt(s, re) { return s.hist.filter(function (h) { return h.code === 0 && re.test(h.cmd); }).length; }
function txt(s, p) { var n = s.fs.get(p); return n ? n.c : ''; }
function ct(s, name) { return (s.W.containers || []).filter(function (c) { return c.name === name; })[0]; }
var HOME = '/home/haidangphan', TD = HOME + '/tutor';
/* Dựng ~/tutor với đủ ba service (postgres, redis, api) đang chạy, rồi xoá lịch sử để bài tập đếm đúng. */
function stack(s, o) {
  o = o || {};
  SD.base(s, { noCompose: true, redisConf: o.redisConf || SD.REDIS_CONF, hba: o.hba || SD.HBA_GOOD, roles: o.roles || { postgres: { super: true, login: true, pw: 'Pg-Super-9xK2' }, app: { super: false, login: true, pw: 'Ab12cd34ef56' } }, compose: o.compose || { api: 'good', pg: 'good', redis: 'good', apiRedisPw: true } });
  s.fs.put(TD + '/secrets/pg_password.txt', 'Ab12cd34ef56\n', { owner: s.user, mode: M('600') });
  s.cwd = TD; s.silent('docker compose up -d'); s.cwd = TD;
  if (o.after) o.after(s);
  s.hist.length = 0;
}
function place(D, after) { var idx = -1; C.lessons.forEach(function (l, i) { if (l.id === after) idx = i; }); if (idx < 0) C.lessons.push(D); else C.lessons.splice(idx + 1, 0, D); }

/* Lệnh psql qua docker exec: lịch sử đã bỏ dấu nháy, nên regex viết không có dấu nháy. */
function PGQ(re) { return function (s) { return s.hist.some(function (h) { return h.code === 0 && /^docker exec (-e \S+ )?tutor-postgres psql /.test(h.cmd) && re.test(String(h.cmd).replace(/["']/g, '')); }); }; }
function lastAfter(s, reA, reB) { var ia = -1, ib = -1; s.hist.forEach(function (h, i) { if (h.code === 0 && reA.test(h.cmd)) ia = i; if (h.code === 0 && reB.test(String(h.cmd).replace(/["']/g, ''))) ib = i; }); return ia >= 0 && ib > ia; }

var D = {
  id: 'cfg2', group: 'Cơ sở dữ liệu', short: 'Đọc config Postgres',
  title: 'PostgreSQL (4): đọc và kiểm tra cấu hình đang hiệu lực',
  dek: 'Đọc cấu hình Postgres ở ba nơi: tham số do compose truyền (command -c), file pg_hba.conf, và giá trị server THỰC SỰ đang dùng qua SHOW và pg_settings. Biết khi nào cần reload, khi nào phải tạo lại container.',
  theory: [], quiz: [], lab: null, debugs: []
};
place(D, 'pg3');

D.theory = [
  { tag: 'Khái niệm', title: 'Cấu hình Postgres đến từ đâu', body: [
    'Một tham số Postgres có thể được đặt ở nhiều nơi; server lấy giá trị theo thứ tự ưu tiên, và cột `source` trong `pg_settings` cho biết giá trị đến từ đâu.',
    { tbl: [['Nguồn (source)', 'Ví dụ trên dự án', 'Muốn đổi thì'], ['`default`', 'max_connections = 100', 'Đặt ở một trong các nguồn dưới'], ['`configuration file`', 'postgresql.conf trong thư mục dữ liệu', 'Sửa file rồi reload hoặc restart tuỳ tham số'], ['`command line`', '`command: postgres -c max_connections=200` trong compose', 'Sửa compose rồi `docker compose up -d`'], ['`override` / `session`', '`ALTER SYSTEM`, `SET`', 'Chỉ nên dùng khi biết rõ']] },
    { note: 'Nếu compose truyền `-c` thì giá trị đó thắng file cấu hình. Sửa postgresql.conf mà không thấy tác dụng thường vì có `-c` ghi đè.', kind: 'warn' }
  ] },
  { tag: 'Cú pháp', title: 'SHOW và pg_settings: hỏi chính server', body: [
    'Đọc file chỉ cho biết ý định. Muốn biết server đang dùng gì, hãy hỏi nó:',
    { pre: ['docker exec tutor-postgres psql -U postgres -c "SHOW max_connections"', 'docker exec tutor-postgres psql -U postgres -c "SHOW shared_buffers"', 'docker exec tutor-postgres psql -U postgres -c "SHOW listen_addresses"', 'docker exec tutor-postgres psql -U postgres -c "SHOW hba_file"', "docker exec tutor-postgres psql -U postgres -c \"SELECT name, setting, source FROM pg_settings WHERE name = 'max_connections'\"", 'docker exec tutor-postgres psql -U postgres -c "SELECT count(*) FROM pg_stat_activity"'], cap: 'SHOW cho một tham số; pg_settings cho cả nguồn gốc' },
    { tbl: [['Tham số', 'Mặc định', 'Ý nghĩa khi đọc'], ['`max_connections`', '100', 'So với `count(*) FROM pg_stat_activity`: gần đầy là sắp gặp "too many clients"'], ['`shared_buffers`', '128MB', 'Bộ nhớ đệm chính; mặc định rất nhỏ so với VPS vài GB'], ['`listen_addresses`', '`*` trong container', 'Trong container là bình thường; độ an toàn nằm ở cổng publish'], ['`hba_file`', 'trong thư mục dữ liệu', 'File nào đang quyết định ai được kết nối'], ['`log_min_duration_statement`', '-1 (tắt)', 'Đặt 500 để ghi các truy vấn chậm hơn 500 ms']] }
  ] },
  { tag: 'Cú pháp', title: 'pg_hba.conf: file quyết định ai được vào', body: [
    'Hai bước: xem `hba_file` trỏ đâu, rồi đọc file đó. Postgres duyệt từ trên xuống, **dòng đầu khớp thì thắng**.',
    { pre: ['docker exec tutor-postgres psql -U postgres -c "SHOW hba_file"', 'cat ~/tutor/pg/pg_hba.conf          # file trên máy chủ, được mount vào container', '# TYPE  DATABASE  USER   ADDRESS         METHOD', 'host    tutor     app    172.18.0.0/16   scram-sha-256', 'host    all       all    0.0.0.0/0       reject'], cap: 'Đọc từ trên xuống: app từ mạng Docker được vào bằng mật khẩu, còn lại bị từ chối' },
    { ul: ['`trust` cho `0.0.0.0/0` là lỗ hổng: ai kết nối được tới cổng là vào.', 'Sửa file chưa có tác dụng cho tới khi `SELECT pg_reload_conf()` (không cần khởi động lại).', 'Lỗi `no pg_hba.conf entry for host ...` nghĩa là không dòng nào khớp (hoặc file mới chưa được reload).'] },
    { note: 'Thay đổi tham số có ngữ cảnh `postmaster` như `max_connections`, `shared_buffers` cần **khởi động lại** server. `pg_reload_conf()` chỉ đủ cho pg_hba.conf và các tham số kiểu reload.', kind: 'tip' }
  ] },
  { tag: 'Quy trình', title: 'Đổi tham số qua compose rồi kiểm chứng', body: [
    { pre: ['# 1. Sửa compose: thêm -c vào command của postgres', 'command: postgres -c hba_file=/etc/postgresql/pg_hba.conf -c max_connections=200 -c log_min_duration_statement=500', '', '# 2. Tạo lại container để nhận command mới (volume dữ liệu giữ nguyên)', 'docker compose up -d', '', '# 3. Kiểm chứng bằng chính server, không tin vào file', 'docker exec tutor-postgres psql -U postgres -c "SHOW max_connections"'], cap: 'Sửa, áp dụng, kiểm chứng' },
    { note: 'Không dùng `docker compose down -v` để "áp dụng lại": `-v` xoá volume pgdata, tức mất toàn bộ dữ liệu.', kind: 'warn' }
  ] }
];

D.quiz = C.QZ(106, [
  ['Compose có command: postgres -c max_connections=200 nhưng postgresql.conf ghi max_connections = 50. Server dùng giá trị nào?', '200, vì tham số dòng lệnh ghi đè file cấu hình', ['50, vì file cấu hình luôn thắng', 'Giá trị nhỏ hơn', 'Server không khởi động được'], 'Thứ tự ưu tiên: command line thắng configuration file. Cột source trong pg_settings cho thấy điều đó.'],
  ['Lệnh nào cho biết giá trị max_connections server đang dùng và nó đến từ đâu?', "SELECT name, setting, source FROM pg_settings WHERE name = 'max_connections'", ['cat docker-compose.yml', 'docker inspect tutor-postgres', 'docker logs tutor-postgres'], 'pg_settings có cả giá trị hiện hành (setting) lẫn nguồn (source). File chỉ cho biết ý định.'],
  ['Bạn sửa pg_hba.conf trên máy chủ (được mount vào container). Làm gì để nó có hiệu lực?', 'SELECT pg_reload_conf(); không cần khởi động lại', ['docker compose down -v', 'Đổi max_connections', 'Không cần làm gì, Postgres tự đọc lại mỗi giây'], 'pg_hba.conf được nạp lại bằng pg_reload_conf(). Postgres không tự theo dõi file.'],
  ['Trong pg_hba.conf, dòng host all all 0.0.0.0/0 reject nằm trên dòng host tutor app 172.18.0.0/16 scram-sha-256. Kết quả?', 'App bị từ chối, vì dòng đầu khớp thì thắng', ['App vào được vì dòng cụ thể hơn thắng', 'Postgres không khởi động được', 'App phải nhập mật khẩu hai lần'], 'Postgres dừng ở dòng đầu tiên khớp. Dòng reject chung chung phải để cuối cùng.'],
  ['Muốn đổi shared_buffers, cần làm gì?', 'Sửa tham số rồi khởi động lại (tạo lại container nếu đặt trong compose)', ['Chỉ cần SELECT pg_reload_conf()', 'Chạy VACUUM FULL', 'Xoá volume pgdata'], 'shared_buffers có ngữ cảnh postmaster nên chỉ đổi được khi khởi động lại server.'],
  ['SELECT count(*) FROM pg_stat_activity trả 98 trong khi max_connections = 100. Kết luận đúng?', 'Sắp hết kết nối; tìm kết nối bị rò hoặc dùng pool trước khi tăng giới hạn', ['Mọi thứ bình thường', 'Postgres sắp hết dung lượng đĩa', 'pg_hba.conf bị sai'], 'Gần đầy nghĩa là sắp gặp FATAL: too many clients already. Tăng max_connections chỉ hoãn vấn đề nếu có rò rỉ.']
]);

D.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { stack(s); },
  items: [
    { text: 'Hỏi server phiên bản Postgres đang chạy.', hint: 'docker exec tutor-postgres psql -U postgres -c "SELECT version()"', check: PGQ(/SELECT version\(\)$/) },
    { text: 'Xem giới hạn kết nối: SHOW max_connections.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW max_connections"', check: PGQ(/SHOW max_connections$/) },
    { text: 'Đếm số kết nối hiện có để so với giới hạn.', hint: 'docker exec tutor-postgres psql -U postgres -c "SELECT count(*) FROM pg_stat_activity"', check: PGQ(/SELECT count\(\*\) FROM pg_stat_activity$/) },
    { text: 'Xem bộ nhớ đệm: SHOW shared_buffers.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW shared_buffers"', check: PGQ(/SHOW shared_buffers$/) },
    { text: 'Postgres lắng nghe ở địa chỉ nào trong container? SHOW listen_addresses.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW listen_addresses"', check: PGQ(/SHOW listen_addresses$/) },
    { text: 'File pg_hba.conf nào đang được dùng? SHOW hba_file.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW hba_file"', check: PGQ(/SHOW hba_file$/) },
    { text: 'Đọc file đó trên máy chủ (nó được mount từ ~/tutor/pg).', hint: 'cat ~/tutor/pg/pg_hba.conf', check: R(/^cat .*pg_hba\.conf$/) },
    { text: 'Xem hba_file đến từ nguồn nào: dùng pg_settings để lấy cả cột source.', hint: "docker exec tutor-postgres psql -U postgres -c \"SELECT name, setting, source FROM pg_settings WHERE name = 'hba_file'\"", check: PGQ(/SELECT name, setting, source FROM pg_settings WHERE name = hba_file$/) },
    { text: 'Cổng Postgres được publish ra đâu? Phải là 127.0.0.1.', hint: 'docker port tutor-postgres', check: R(/^docker port tutor-postgres$/) },
    { text: 'Thêm vào command của postgres trong compose: max_connections=200 và log_min_duration_statement=500.', hint: "sed -i 's|command: postgres -c hba_file=/etc/postgresql/pg_hba.conf|command: postgres -c hba_file=/etc/postgresql/pg_hba.conf -c max_connections=200 -c log_min_duration_statement=500|' ~/tutor/docker-compose.yml", check: function (s) { var t = txt(s, TD + '/docker-compose.yml'); return /-c max_connections=200/.test(t) && /-c log_min_duration_statement=500/.test(t); } },
    { text: 'Kiểm tra lại file compose còn hợp lệ.', hint: 'docker compose config --quiet', check: R(/^docker compose config --quiet$/) },
    { text: 'Tạo lại container để nhận cấu hình mới (volume dữ liệu được giữ nguyên).', hint: 'docker compose up -d', check: function (s) { var p = ct(s, 'tutor-postgres'); return !!p && p.state === 'running' && /max_connections=200/.test(String(p.svcCfg && p.svcCfg.command)); } },
    { text: 'Kiểm chứng bằng chính server sau khi tạo lại container: max_connections phải là 200.', hint: 'docker exec tutor-postgres psql -U postgres -c "SHOW max_connections"', check: function (s) { var p = ct(s, 'tutor-postgres'); return !!p && /max_connections=200/.test(String(p.svcCfg && p.svcCfg.command)) && lastAfter(s, /^docker compose up -d$/, /psql .*SHOW max_connections$/); } },
    { text: 'Xem nguồn của max_connections: phải là command line.', hint: "docker exec tutor-postgres psql -U postgres -c \"SELECT name, setting, source FROM pg_settings WHERE name = 'max_connections'\"", check: PGQ(/SELECT name, setting, source FROM pg_settings WHERE name = max_connections$/) }
  ]
};

D.debugs = [
  {
    id: 'cfg2d1', title: 'API báo "no pg_hba.conf entry" dù file pg_hba.conf đã được sửa',
    host: 'vps', user: 'haidangphan',
    symptom: L('$ docker exec tutor-postgres psql -h 172.18.0.1 -U app -d tutor -c "select 1"', 'psql: error: connection to server at "172.18.0.1", port 5432 failed: FATAL:  pg_hba.conf rejects connection for host "172.18.0.5", user "app", database "tutor", no encryption'),
    story: 'Bạn vừa sửa ~/tutor/pg/pg_hba.conf để cho role app vào từ mạng Docker, nhưng kết nối vẫn bị từ chối. Mật khẩu của role app là Ab12cd34ef56. Không được đưa trust hoặc mở 0.0.0.0/0 cho app.',
    goal: 'Role app kết nối được từ mạng Docker bằng mật khẩu (scram-sha-256), không có dòng trust.',
    hints: ['Hai lớp lại lệch nhau: `cat ~/tutor/pg/pg_hba.conf` (file trên đĩa) cho thấy quy tắc đã có, nhưng server đang dùng bản cũ.', 'pg_hba.conf chỉ được nạp lại khi server được yêu cầu: `SELECT pg_reload_conf()`.', 'Sau khi reload, thử lại bằng `docker exec -e PGPASSWORD=Ab12cd34ef56 tutor-postgres psql -h 172.18.0.1 -U app -d tutor -c "select 1"`.'],
    fix: ['cat ~/tutor/pg/pg_hba.conf', 'docker exec tutor-postgres psql -U postgres -c "SELECT pg_reload_conf()"', 'docker exec -e PGPASSWORD=Ab12cd34ef56 tutor-postgres psql -h 172.18.0.1 -U app -d tutor -c "select 1"'],
    cause: 'Sửa file chưa đủ: Postgres giữ bản pg_hba.conf đã nạp trong bộ nhớ cho tới khi reload. Dấu hiệu nhận biết là file và hành vi của server mâu thuẫn nhau; hãy tin hành vi, rồi reload để hai bên khớp.',
    setup: function (s) {
      stack(s, { hba: ['# TYPE  DATABASE  USER      ADDRESS   METHOD', 'local   all       postgres            peer', 'host    all       all   0.0.0.0/0     reject'], after: function (s2) {
        s2.fs.put(TD + '/pg/pg_hba.conf', SD.HBA_GOOD.join('\n') + '\n', { owner: s2.user });
      } });
    },
    check: function (s) {
      var pg = s.W.pg; if (!pg) return false;
      return /host\s+tutor\s+app\s+172\.18\.0\.0\/16\s+scram-sha-256/.test(pg.hbaLive) && !/\btrust\b/.test(pg.hbaLive.replace(/^local.*$/gm, '')) &&
        s.hist.some(function (h) { return h.code === 0 && /^docker exec -e PGPASSWORD=\S+ tutor-postgres psql -h 172\.18\.0\.1 -U app/.test(h.cmd); });
    }
  }
];

})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
