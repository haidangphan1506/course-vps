(function (G) {
'use strict';
/* Bài cfg1: đọc và kiểm tra cấu hình backend (API) trong Docker Compose. */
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

var D = {
  id: 'cfg1', group: 'Ứng dụng', short: 'Đọc config backend',
  title: 'Đọc và kiểm tra config của backend: compose, biến môi trường, cổng và cờ chạy',
  dek: 'Tách bạch ba lớp: file compose bạn viết, cấu hình đã nội suy (docker compose config) và thứ container THỰC SỰ đang chạy (docker exec env, docker inspect, docker port). Học cách đối chiếu ba lớp để tìm lệch cấu hình.',
  theory: [], quiz: [], lab: null, debugs: []
};
place(D, 'c5h');

D.theory = [
  { tag: 'Khái niệm', title: 'Ba lớp cấu hình: file, nội suy, thực tế', body: [
    'Khi API lỗi, câu hỏi đầu tiên không phải "code sai ở đâu" mà là "container đang chạy với cấu hình nào". Có ba lớp, và chúng **có thể khác nhau**:',
    { tbl: [['Lớp', 'Xem bằng', 'Cho biết'], ['File bạn viết', '`cat docker-compose.yml`', 'Ý định: biến như `${DB_PASSWORD}` còn nguyên, chưa thay giá trị'], ['Đã nội suy', '`docker compose config`', 'Compose đọc file + env_file + biến shell, rồi in ra bản cuối cùng sẽ áp dụng'], ['Đang chạy', '`docker exec tutor-api env`, `docker inspect`, `docker port`', 'Thứ container thực sự nhận khi nó được TẠO']] },
    { note: 'Container chỉ nhận cấu hình lúc được tạo. Sửa file compose mà không chạy `docker compose up -d` thì lớp 1 và 2 đổi, lớp 3 vẫn cũ. Đây là nguyên nhân phổ biến nhất của câu "tôi sửa rồi mà vẫn lỗi".', kind: 'warn' }
  ] },
  { tag: 'Cú pháp', title: 'docker compose config: xem bản cấu hình cuối cùng', body: [
    'Lệnh này không chạy gì cả: chỉ đọc file, ghép với `env_file` và biến môi trường, báo lỗi cú pháp, rồi in YAML đã nội suy.',
    { pre: ['cd ~/tutor', 'docker compose config --quiet          # chỉ báo lỗi; im lặng nghĩa là hợp lệ', 'docker compose config                  # in bản đã nội suy', 'docker compose config | grep -A14 "  api:"   # chỉ xem service api', 'docker compose config --services       # chỉ liệt kê tên service'], cap: 'Bốn cách dùng, theo thứ tự nên thử' },
    { ul: ['Nếu biến `${X}` chưa đặt, compose in cảnh báo và thay bằng chuỗi rỗng: dấu hiệu cấu hình thiếu.', 'Bản in ra chứa mật khẩu thật. Đừng dán nó vào chat hay ticket.'] }
  ] },
  { tag: 'Cú pháp', title: 'Xem thứ container đang chạy: env, inspect, port', body: [
    { pre: ['docker exec tutor-api env                      # môi trường của tiến trình trong container', 'docker exec tutor-api env | grep -E "^(DB|REDIS)_"', "docker inspect tutor-api --format '{{json .Config.Env}}'     # cùng thông tin, dạng JSON, chạy được cả khi container đang Restarting", "docker inspect tutor-api --format '{{.HostConfig.RestartPolicy.Name}}'", "docker inspect tutor-api --format '{{.Config.User}} {{.HostConfig.ReadonlyRootfs}}'", 'docker port tutor-api                          # cổng nào được publish và bind vào địa chỉ nào'], cap: 'Các lệnh đọc cấu hình đang hiệu lực' },
    { tbl: [['Muốn biết', 'Lệnh', 'Dấu hiệu cần chú ý'], ['Biến môi trường', '`docker exec ... env`', 'Thiếu `REDIS_PASSWORD`, `DB_HOST` sai tên service'], ['Cổng publish', '`docker port`', '`0.0.0.0:5432` nghĩa là lộ ra Internet; `127.0.0.1:8888` là an toàn'], ['Chính sách khởi động lại', '`inspect ... RestartPolicy.Name`', '`no` nghĩa là chết là mất; `unless-stopped` là đúng cho dịch vụ'], ['Quyền chạy', '`inspect ... Config.User`', 'Rỗng nghĩa là root']] },
    { note: '`docker exec` chỉ chạy được khi container đang Up. Container đang `Restarting` thì dùng `docker inspect` và `docker logs`.', kind: 'tip' }
  ] },
  { tag: 'Quy trình', title: 'Đối chiếu: từ log đến cấu hình', body: [
    'Mỗi lỗi kết nối của API đều để lại dấu vết trong log. Biến thông điệp lỗi thành câu hỏi về cấu hình:',
    { tbl: [['Log của API', 'Câu hỏi về config', 'Lệnh kiểm tra'], ['`password authentication failed for user "app"`', 'Container nhận mật khẩu nào, DB giữ mật khẩu nào?', '`docker inspect tutor-api` (Config.Env), rồi so với role trong Postgres'], ['`NOAUTH Authentication required`', 'API có `REDIS_PASSWORD` không?', '`docker exec tutor-api env | grep REDIS`'], ['`ECONNREFUSED postgres:5432`', '`DB_HOST` có đúng tên service không? DB đã Up chưa?', '`docker compose config`, `docker ps`'], ['`EROFS: read-only file system`', 'Có `read_only` mà thiếu `tmpfs: /tmp` không?', '`docker inspect` (ReadonlyRootfs), `docker compose config`']] },
    { ul: ['Bước 1: đọc `docker logs --tail 30` để biết lỗi chính xác.', 'Bước 2: xem lớp "đang chạy" bằng `inspect` hoặc `exec env`.', 'Bước 3: xem lớp "sẽ áp dụng" bằng `docker compose config`.', 'Bước 4: nếu hai lớp lệch nhau, chạy `docker compose up -d` để tạo lại container, không dùng `restart`.'] }
  ] }
];

D.quiz = C.QZ(105, [
  ['Bạn sửa DB_PASSWORD trong docker-compose.yml nhưng API vẫn dùng mật khẩu cũ. Lệnh nào áp dụng cấu hình mới?', 'docker compose up -d (tạo lại container)', ['docker compose restart api', 'docker logs tutor-api', 'docker compose config --quiet'], 'restart chạy lại cùng container với env cũ; up -d mới tạo lại container khi cấu hình đổi.'],
  ['docker compose config khác docker exec tutor-api env ở điểm nào?', 'config in bản sẽ áp dụng từ file; exec env in thứ container thực sự đang có', ['Hai lệnh luôn cho kết quả giống hệt nhau', 'config chỉ chạy được khi container đang Up', 'exec env đọc file compose'], 'Hai lệnh khác nhau chính là cách phát hiện cấu hình bị lệch: file đã đổi nhưng container chưa được tạo lại.'],
  ['Container API đang ở trạng thái Restarting. Lệnh nào vẫn đọc được biến môi trường của nó?', "docker inspect tutor-api --format '{{json .Config.Env}}'", ['docker exec tutor-api env', 'docker attach tutor-api', 'docker compose exec api env'], 'exec cần container đang chạy; inspect đọc cấu hình đã lưu nên dùng được cả khi Restarting.'],
  ['docker port tutor-postgres in ra 5432/tcp -> 0.0.0.0:5432. Điều đó nghĩa là gì?', 'Cổng DB bind mọi địa chỉ, có thể lộ ra Internet', ['Chỉ máy chủ gọi được cổng này', 'Postgres chỉ nhận kết nối từ container khác', 'Cổng đang bị ufw chặn'], 'Cần 127.0.0.1:5432:5432 trong compose. Docker thêm luật NAT riêng nên ufw không chặn được cổng publish.'],
  ['Log API báo NOAUTH Authentication required. Bước kiểm tra cấu hình đầu tiên?', 'Xem API có biến REDIS_PASSWORD không: docker exec tutor-api env | grep REDIS', ['Tắt requirepass của Redis', 'Đổi cổng Redis', 'docker compose down -v'], 'NOAUTH là Redis đòi mật khẩu mà client không gửi. Kiểm tra biến phía client, đừng gỡ bảo mật phía server.'],
  ['RestartPolicy.Name là no trên container API chạy production. Vấn đề là gì?', 'Tiến trình chết là container dừng hẳn, không tự chạy lại', ['API không đọc được biến môi trường', 'Container chạy bằng root', 'Cổng bị publish ra Internet'], 'Dịch vụ cần restart: unless-stopped để tự hồi phục sau lỗi hoặc sau khi VPS khởi động lại.']
]);

D.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { stack(s); },
  items: [
    { text: 'Kiểm tra cú pháp compose (chỉ báo lỗi, im lặng là hợp lệ).', hint: 'docker compose config --quiet', check: R(/^docker compose config --quiet$/) },
    { text: 'Liệt kê tên các service mà compose sẽ chạy.', hint: 'docker compose config --services', check: R(/^docker compose config --services$/) },
    { text: 'In bản cấu hình đã nội suy và đọc khối service api.', hint: 'docker compose config', check: R(/^docker compose config$/) },
    { text: 'Xem biến môi trường THỰC SỰ trong container API.', hint: 'docker exec tutor-api env', check: R(/^docker exec tutor-api env$/) },
    { text: 'Lọc riêng các biến kết nối DB_ (hai lệnh nối bằng đường ống).', hint: 'docker exec tutor-api env | grep DB_', check: R(/^grep .*DB_/) },
    { text: 'Đọc cùng thông tin bằng inspect dạng JSON (dùng được cả khi container Restarting).', hint: "docker inspect tutor-api --format '{{json .Config.Env}}'", check: R(/^docker inspect tutor-api --format \S*json \.Config\.Env/) },
    { text: 'Cổng nào của API được publish, bind vào địa chỉ nào?', hint: 'docker port tutor-api', check: R(/^docker port tutor-api$/) },
    { text: 'Cổng của Postgres có an toàn không? Xem địa chỉ bind.', hint: 'docker port tutor-postgres', check: R(/^docker port tutor-postgres$/) },
    { text: 'Xem chính sách khởi động lại của API.', hint: "docker inspect tutor-api --format '{{.HostConfig.RestartPolicy.Name}}'", check: R(/^docker inspect tutor-api --format \S*RestartPolicy\.Name/) },
    { text: 'Xem API chạy bằng user nào và hệ thống tệp có read-only không.', hint: "docker inspect tutor-api --format '{{.Config.User}} {{.HostConfig.ReadonlyRootfs}}'", check: R(/^docker inspect tutor-api --format \S*Config\.User/) },
    { text: 'Đọc 20 dòng log cuối của API để chắc chắn nó chạy đúng cấu hình này.', hint: 'docker logs tutor-api --tail 20', check: R(/^docker logs tutor-api --tail 20$/) },
    { text: 'Ghi các biến DB_* và REDIS_* thực tế vào ~/tutor/api-env-audit.txt để lưu làm bằng chứng.', hint: "docker exec tutor-api env | grep -E '^(DB|REDIS)_' > ~/tutor/api-env-audit.txt", check: function (s) { var t = txt(s, TD + '/api-env-audit.txt'); return /DB_HOST=postgres/.test(t) && /REDIS_HOST=redis/.test(t); } }
  ]
};

D.debugs = [
  {
    id: 'cfg1d1', title: 'Đã sửa mật khẩu trong compose mà API vẫn Restarting',
    host: 'vps', user: 'haidangphan',
    symptom: L('$ docker ps', 'tutor-api    Restarting (1) 4 seconds ago', '', '$ docker logs tutor-api --tail 3', 'error: password authentication failed for user "app"', '[Nest] ERROR [TypeOrmModule] Unable to connect to the database. Retrying (1)...'),
    story: 'Hôm qua API mang mật khẩu DB sai nên sập. Sáng nay đồng nghiệp báo "đã sửa DB_PASSWORD trong docker-compose.yml rồi" nhưng API vẫn sập. Đừng đổi mật khẩu trong Postgres: mật khẩu của role app là Ab12cd34ef56.',
    goal: 'API chạy ổn định (running) và nhận đúng mật khẩu DB.',
    hints: ['Đọc log trước, rồi so hai lớp: `grep DB_PASSWORD docker-compose.yml` (file) với `docker inspect tutor-api --format \'{{json .Config.Env}}\'` (container).', 'File đã đúng nhưng container còn giữ mật khẩu cũ vì chưa được tạo lại. `docker compose restart` không nạp lại env.', 'Chạy `docker compose up -d` để compose thấy cấu hình đổi và tạo lại container api.'],
    fix: ['docker logs tutor-api --tail 3', 'grep DB_PASSWORD docker-compose.yml', "docker inspect tutor-api --format '{{json .Config.Env}}'", 'docker compose up -d', 'docker ps'],
    cause: 'Lớp file đã đúng nhưng lớp "đang chạy" còn cũ. Container chỉ nhận env khi được tạo; sửa file xong phải up -d. So sánh docker compose config / grep file với docker inspect là cách nhanh nhất để thấy sự lệch.',
    setup: function (s) {
      stack(s, { compose: { api: 'good', pg: 'good', redis: 'good', apiRedisPw: true, apiDbPw: 'Old-Pass-0000' }, after: function (s2) {
        var p = TD + '/docker-compose.yml'; s2.fs.put(p, txt(s2, p).replace('Old-Pass-0000', 'Ab12cd34ef56'), { owner: s2.user });
      } });
    },
    check: function (s) { var a = ct(s, 'tutor-api'); return !!a && a.state === 'running' && a.env.DB_PASSWORD === 'Ab12cd34ef56' && !!ct(s, 'tutor-redis'); }
  }
];

})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
