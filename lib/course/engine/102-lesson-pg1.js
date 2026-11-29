(function (G) {
'use strict';
/* Bài pg1: PostgreSQL trong container: psql, cấu trúc database, role và quyền superuser mặc định. */
var V = G.VPS, C = G.COURSE, PG = C.PG, L = C.L, OK = C.OK, OKQ = PG.OKQ;

var D = {
  id: 'pg1', group: PG.GROUP, short: 'PostgreSQL: psql và role',
  title: 'PostgreSQL (1): psql, cấu trúc database và role trong container',
  dek: 'Postgres chạy trong container tutor-postgres: vào psql bằng docker exec, đọc cấu trúc cluster, database, schema và bảng bằng các lệnh gạch chéo, hiểu role và vì sao POSTGRES_USER tạo ra một superuser.',
  theory: [], quiz: [], lab: null, debugs: []
};
PG.insert(D, 'c7');

D.theory = [
  { tag: 'Khái niệm', title: 'Cấu trúc PostgreSQL: cluster, database, schema, bảng', body: [
    'Một tiến trình PostgreSQL quản lý một **cluster**: thư mục dữ liệu chung, các role và nhiều **database**. Mỗi database chứa nhiều **schema** (mặc định là `public`), schema chứa **bảng**, view và index.',
    { tbl: [['Mức', 'Ví dụ trên dự án', 'Ghi chú'], ['Cluster', 'Container tutor-postgres, volume pgdata', 'Một server, một thư mục dữ liệu'], ['Database', 'tutor_db', 'Ứng dụng chỉ nên thấy database của mình'], ['Schema', 'public', 'Gom nhóm bảng trong một database'], ['Bảng', 'users, sessions, bookings', 'Nơi dữ liệu thật sự nằm'], ['Role', 'app, postgres', 'Role là khái niệm của cả cluster, không thuộc riêng database nào']] },
    { note: 'Role dùng chung cho cả cluster. Vì vậy tạo role không thuộc về database nào, còn quyền truy cập database thì phải cấp riêng.', kind: 'tip' }
  ] },
  { tag: 'Cú pháp', title: 'Vào psql trong container và các lệnh gạch chéo', body: [
    'Với Docker Compose, psql chạy **bên trong** container, nên ta dùng `docker exec`. Các lệnh bắt đầu bằng dấu gạch chéo (`\\l`, `\\dt`...) là lệnh của psql, không phải SQL.',
    { pre: ['docker exec -it tutor-postgres psql -U app -d tutor_db     # mở psql tương tác', 'docker exec tutor-postgres psql -U postgres -c "\\l"          # chạy một lệnh rồi thoát', 'docker exec tutor-postgres psql -U app -d tutor_db -c "\\dt"'], cap: 'Ba cách dùng phổ biến: tương tác, một lệnh, và xem bảng' },
    { tbl: [['Lệnh trong psql', 'Tác dụng'], ['`\\l`', 'Liệt kê database'], ['`\\c tutor_db`', 'Chuyển sang database khác'], ['`\\dt`', 'Liệt kê bảng trong schema hiện tại'], ['`\\d users`', 'Mô tả cấu trúc một bảng'], ['`\\du`', 'Liệt kê role và thuộc tính'], ['`\\q`', 'Thoát psql']] }
  ] },
  { tag: 'Vai trò', title: 'Role, superuser và biến POSTGRES_USER', body: [
    'Image chính thức `postgres` tạo role khi khởi tạo volume rỗng, theo biến `POSTGRES_USER`. Role này được tạo làm **superuser**: bỏ qua mọi kiểm tra quyền, có thể tạo role và database khác, và đọc mọi bảng.',
    { pre: ['docker exec tutor-postgres psql -U postgres -c "\\du"', '#                  List of roles', '#  Role name |  Attributes', '#  app       |  Superuser, Create role, Create DB', '#  postgres  |  Superuser, Create role, Create DB, Replication'], cap: 'Role app do POSTGRES_USER tạo ra đang là superuser' },
    { ul: ['Superuser không nên là tài khoản của ứng dụng: lỗi trong ứng dụng hoặc chuỗi kết nối bị lộ sẽ mở toang cả cluster.', 'Tài khoản quản trị (postgres) dùng để bảo trì, còn ứng dụng dùng role có đúng quyền cần thiết (xem bài kế tiếp).'] }
  ] },
  { tag: 'Quy trình', title: 'Tạo role mới và kiểm tra lại', body: [
    'Tạo role bằng `CREATE ROLE` (hoặc `CREATE USER`, khác nhau ở chỗ USER mặc định có LOGIN). Sau đó xem lại danh sách role để chắc chắn thuộc tính đúng.',
    { pre: ['docker exec tutor-postgres psql -U postgres -c "CREATE ROLE reporter LOGIN PASSWORD \'Rp-82kLq9\'"', 'docker exec tutor-postgres psql -U postgres -c "SELECT rolname, rolsuper FROM pg_roles"', 'docker exec tutor-postgres psql -U postgres -c "\\du"'], cap: 'Tạo role chỉ đăng nhập, không phải superuser' },
    { note: 'Mật khẩu chỉ được gán cho role khi lệnh CREATE hoặc ALTER chạy. Biến POSTGRES_PASSWORD chỉ có tác dụng lần khởi tạo volume rỗng; đổi nó trong docker.env sau đó không đổi mật khẩu trong database.', kind: 'warn' }
  ] }
];

D.quiz = C.QZ(101, [
  ['Cấu trúc nào chứa nhiều bảng trong PostgreSQL?', 'Schema, nằm trong database', ['Role, nằm trong schema', 'Database, nằm trong bảng', 'Cluster, nằm trong role'], 'Thứ tự từ lớn đến nhỏ: cluster, database, schema, bảng. Role thuộc cả cluster.'],
  ['Biến POSTGRES_USER của image postgres:16 tạo ra role nào?', 'Một role superuser', ['Một role chỉ đọc', 'Một role không đăng nhập được', 'Một role chỉ có quyền trên schema information_schema'], 'Role đó là superuser, nên bỏ qua mọi kiểm tra quyền. Vì vậy không nên dùng nó làm tài khoản của ứng dụng.'],
  ['Lệnh nào trong psql liệt kê role và các thuộc tính như Superuser, Create DB?', '\\du', ['\\l', '\\dt', '\\d users'], '\\l liệt kê database, \\dt liệt kê bảng, \\d users mô tả một bảng.'],
  ['Muốn chạy một câu lệnh rồi thoát psql ngay, dùng tuỳ chọn nào?', '-c "SQL" (hoặc lệnh gạch chéo trong dấu ngoặc kép)', ['-l để liệt kê database', '-h để đổi máy chủ', '-x để bật hiển thị dọc'], '-c chạy một lệnh rồi thoát, rất tiện trong script và trong docker exec.'],
  ['Vì sao không nên dùng superuser làm tài khoản của ứng dụng?', 'Superuser bỏ qua mọi kiểm tra quyền, nên lỗi trong ứng dụng có thể phá cả cluster', ['Superuser chậm hơn role thường', 'Superuser không kết nối được qua TCP', 'PostgreSQL không cho superuser đọc bảng'], 'Nguyên tắc quyền tối thiểu: ứng dụng chỉ có đúng quyền nó cần.'],
  ['\\dt trong psql hiển thị gì?', 'Danh sách bảng trong schema hiện tại', ['Danh sách database', 'Danh sách role', 'Cấu trúc chi tiết của một bảng'], 'Cấu trúc chi tiết của một bảng là \\d tên_bảng.']
]);

D.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { PG.setup(s); },
  items: [
    { text: 'Xem container của dự án: tutor-postgres phải đang chạy.', hint: 'docker ps', check: OKQ(/^docker ps$/) },
    { text: 'Liệt kê database bằng role postgres: chạy \\l với -c rồi thoát.', hint: "docker exec tutor-postgres psql -U postgres -c '\\l'", check: OKQ(/^docker exec tutor-postgres psql -U postgres -c \\l$/) },
    { text: 'Xem role và thuộc tính bằng \\du. Chú ý role app đang là Superuser.', hint: "docker exec tutor-postgres psql -U postgres -c '\\du'", check: OKQ(/^docker exec tutor-postgres psql -U postgres -c \\du$/) },
    { text: 'Liệt kê role kèm cột rolsuper bằng SELECT rolname, rolsuper FROM pg_roles.', hint: 'docker exec tutor-postgres psql -U postgres -c "SELECT rolname, rolsuper FROM pg_roles"', check: OKQ(/^docker exec tutor-postgres psql -U postgres -c SELECT rolname, rolsuper FROM pg_roles$/) },
    { text: 'Vào tutor_db bằng role app và hỏi tên role đang đăng nhập: SELECT CURRENT_USER.', hint: 'docker exec tutor-postgres psql -U app -d tutor_db -c "SELECT CURRENT_USER"', check: OKQ(/^docker exec tutor-postgres psql -U app -d tutor_db -c SELECT CURRENT_USER$/) },
    { text: 'Liệt kê bảng trong tutor_db bằng \\dt (dùng role app).', hint: "docker exec tutor-postgres psql -U app -d tutor_db -c '\\dt'", check: OKQ(/^docker exec tutor-postgres psql -U app -d tutor_db -c \\dt$/) },
    { text: 'Tạo role reporter có LOGIN và mật khẩu Rp-82kLq9. Chỉ tạo role, chưa cấp quyền gì.', hint: "docker exec tutor-postgres psql -U postgres -c \"CREATE ROLE reporter LOGIN PASSWORD 'Rp-82kLq9'\"", check: function (s) { var r = s.W.pg && s.W.pg.roles.reporter; return !!r && r.login === true && r.pw === 'Rp-82kLq9' && !r.super; } }
  ]
};

})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
