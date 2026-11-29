(function (G) {
'use strict';
/* Bài cfg3: đọc và kiểm tra cấu hình Redis (INFO, CONFIG GET, redis.conf). */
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

var PW = 'Rd-4mNq8Zt2Lw9';
function rl(s) { var r = ct(s, 'tutor-redis'); return r && r.redisLive; }
function RQ(re) { return function (s) { return s.hist.some(function (h) { return h.code === 0 && /^docker exec (-e \S+ )?tutor-redis redis-cli /.test(h.cmd) && re.test(String(h.cmd).replace(/["']/g, '')); }); }; }

var D = {
  id: 'cfg3', group: 'Cơ sở dữ liệu', short: 'Đọc config Redis',
  title: 'Redis: đọc và kiểm tra cấu hình bằng redis-cli (INFO, CONFIG GET) và redis.conf',
  dek: 'Redis cũng có hai lớp: redis.conf bạn viết và cấu hình server đang dùng. Học dùng redis-cli INFO và CONFIG GET để kiểm tra bộ nhớ, chính sách xoá khoá, lưu trữ (RDB/AOF) và xác thực, rồi sửa redis.conf đúng cách.',
  theory: [], quiz: [], lab: null, debugs: []
};
place(D, 'cfg2');

D.theory = [
  { tag: 'Khái niệm', title: 'Redis dùng làm gì và vì sao cần đọc config', body: [
    'Trên dự án, Redis là **cache và nơi giữ session/rate-limit**. Hai mặc định của Redis dễ gây sự cố trên VPS nhỏ: **không giới hạn bộ nhớ** (`maxmemory 0`) và **không có mật khẩu**. Config sai thường không lỗi ngay mà chỉ nổ khi RAM đầy.',
    { tbl: [['Muốn biết', 'Lệnh', 'Giá trị đáng lo'], ['Có mật khẩu chưa', '`redis-cli ping`', '`PONG` không cần mật khẩu: ai cũng vào được'], ['Giới hạn RAM', '`CONFIG GET maxmemory`', '`0`: Redis ăn tới khi kernel giết (OOM)'], ['Khi đầy thì làm gì', '`CONFIG GET maxmemory-policy`', '`noeviction`: ghi thêm sẽ bị lỗi OOM; cache nên dùng `allkeys-lru`'], ['Có lưu xuống đĩa không', '`CONFIG GET appendonly`, `CONFIG GET save`', '`appendonly no` và save rỗng: restart là mất hết dữ liệu'], ['Redis đọc file nào', '`INFO server` (dòng config_file)', 'Rỗng: Redis chạy không có file, chỉ dùng mặc định']] }
  ] },
  { tag: 'Cú pháp', title: 'redis-cli trong container: xác thực và cách đọc config', body: [
    { pre: ['docker exec tutor-redis redis-cli ping                       # NOAUTH nếu có requirepass', 'docker exec -e REDISCLI_AUTH=Rd-4mNq8Zt2Lw9 tutor-redis redis-cli ping   # truyền mật khẩu qua biến môi trường, không lộ trong lịch sử lệnh', 'docker exec -e REDISCLI_AUTH=... tutor-redis redis-cli INFO server', 'docker exec -e REDISCLI_AUTH=... tutor-redis redis-cli INFO memory', 'docker exec -e REDISCLI_AUTH=... tutor-redis redis-cli INFO persistence', 'docker exec -e REDISCLI_AUTH=... tutor-redis redis-cli INFO keyspace', 'docker exec -e REDISCLI_AUTH=... tutor-redis redis-cli CONFIG GET maxmemory'], cap: 'INFO cho trạng thái theo từng phần; CONFIG GET cho giá trị cấu hình' },
    { ul: ['`-a mật_khẩu` cũng chạy nhưng in cảnh báo và mật khẩu nằm trong lịch sử lệnh; ưu tiên `REDISCLI_AUTH`.', '`INFO` không đối số in tất cả; thêm tên phần (`server`, `memory`, `persistence`, `keyspace`) để đọc gọn.', 'Nếu `CONFIG` đã bị đổi tên trong redis.conf (`rename-command CONFIG ""`) thì `CONFIG GET` báo unknown command: đó là chủ ý bảo mật, hãy đọc `redis.conf` thay thế.'] }
  ] },
  { tag: 'Cú pháp', title: 'Đọc INFO memory và chính sách khi đầy', body: [
    { pre: ['# Memory', 'used_memory_human:18.20M', 'maxmemory:268435456', 'maxmemory_human:256.00M', 'maxmemory_policy:allkeys-lru'], cap: 'Ví dụ INFO memory của một cache khoẻ' },
    { tbl: [['maxmemory-policy', 'Khi đầy', 'Dùng cho'], ['`noeviction` (mặc định)', 'Từ chối lệnh ghi: `OOM command not allowed`', 'Redis là nơi lưu dữ liệu chính, không được mất khoá'], ['`allkeys-lru`', 'Xoá khoá ít dùng gần đây nhất', 'Cache thuần'], ['`volatile-lru`', 'Chỉ xoá khoá có TTL', 'Vừa cache vừa có khoá không được xoá'], ['`allkeys-random`', 'Xoá ngẫu nhiên', 'Hiếm khi cần']] },
    { note: 'Đặt `maxmemory` **thấp hơn** giới hạn bộ nhớ của container (ví dụ mem_limit 512m thì maxmemory 256mb), vì Redis còn tốn bộ nhớ cho bộ đệm và sao chép nội bộ.', kind: 'tip' }
  ] },
  { tag: 'Cú pháp', title: 'redis.conf và nạp lại', body: [
    { pre: ['# ~/tutor/redis/redis.conf', 'requirepass Rd-4mNq8Zt2Lw9', 'maxmemory 256mb', 'maxmemory-policy allkeys-lru', 'appendonly yes            # ghi nhật ký AOF để sống sót qua restart', '', '# compose: mount file và chỉ cho Redis đọc nó', 'command: redis-server /usr/local/etc/redis/redis.conf'], cap: 'Các dòng cần có cho cache an toàn' },
    { ul: ['Redis chỉ đọc redis.conf **lúc khởi động**. Sửa file xong phải `docker compose restart redis` (file được mount nên không cần tạo lại container).', '`CONFIG SET` đổi tức thì nhưng mất khi restart, trừ khi chạy `CONFIG REWRITE`. Nguồn sự thật phải là redis.conf.', 'Sau khi restart, **luôn kiểm chứng** bằng `CONFIG GET` hoặc `INFO`: tin server, đừng tin file.'] },
    { note: 'Bật `appendonly yes` làm tăng dung lượng đĩa và tốn I/O. Với cache thuần có thể tắt, nhưng phải biết đó là chủ ý chứ không phải mặc định bị bỏ quên.', kind: 'warn' }
  ] }
];

D.quiz = C.QZ(107, [
  ['redis-cli CONFIG GET maxmemory trả về 0. Điều đó nghĩa là gì?', 'Redis không bị giới hạn bộ nhớ, có thể ăn hết RAM của container hoặc VPS', ['Redis đã hết bộ nhớ', 'Redis tắt bộ nhớ đệm', 'Redis chỉ dùng 0 byte'], '0 nghĩa là không giới hạn. Trên VPS nhỏ, đó là tiền đề cho OOM kill.'],
  ['Redis dùng làm cache thuần, chính sách nào hợp lý khi đầy?', 'allkeys-lru', ['noeviction', 'Không cần chính sách', 'volatile-ttl với khoá không có TTL'], 'allkeys-lru xoá khoá ít dùng nhất để nhường chỗ. noeviction sẽ làm các lệnh ghi báo OOM.'],
  ['API báo "OOM command not allowed when used memory > maxmemory". Hai thông số cần kiểm tra?', 'maxmemory và maxmemory-policy (đang noeviction)', ['requirepass và bind', 'appendonly và save', 'port và databases'], 'Redis đã chạm maxmemory và chính sách noeviction từ chối ghi. Cache nên đổi sang allkeys-lru hoặc tăng giới hạn.'],
  ['Bạn sửa maxmemory trong redis.conf (được mount vào container). Cần làm gì để áp dụng?', 'docker compose restart redis rồi kiểm chứng bằng CONFIG GET maxmemory', ['Không cần làm gì, Redis tự đọc lại', 'docker compose down -v', 'Đổi cổng Redis'], 'Redis chỉ đọc file lúc khởi động. Volume dữ liệu không liên quan nên không cần xoá gì.'],
  ['Vì sao nên truyền mật khẩu bằng REDISCLI_AUTH thay cho tuỳ chọn -a?', 'Tránh in cảnh báo và tránh để mật khẩu trong dòng lệnh/lịch sử shell', ['REDISCLI_AUTH chạy nhanh hơn', '-a không hoạt động với Redis 7', 'REDISCLI_AUTH bỏ qua kiểm tra mật khẩu'], 'Cả hai đều xác thực. Biến môi trường chỉ giảm lộ mật khẩu trên dòng lệnh.'],
  ['INFO persistence cho thấy aof_enabled:0 và CONFIG GET save rỗng. Hệ quả khi restart container?', 'Dữ liệu trong Redis mất hết', ['Không đổi gì', 'Redis tự phục hồi từ Postgres', 'Redis không khởi động được'], 'Không có AOF lẫn RDB nghĩa là không có gì để nạp lại. Với cache có thể chấp nhận, với session thì không.']
]);

D.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { stack(s, { redisConf: ['requirepass Rd-4mNq8Zt2Lw9', 'bind 0.0.0.0', 'protected-mode yes'] }); },
  items: [
    { text: 'Ping Redis không mật khẩu: phải báo NOAUTH.', hint: 'docker exec tutor-redis redis-cli ping', check: function (s) { return s.hist.some(function (h) { return /^docker exec tutor-redis redis-cli ping$/.test(h.cmd); }); } },
    { text: 'Ping bằng mật khẩu truyền qua biến REDISCLI_AUTH (không cảnh báo, không lộ trong dòng lệnh redis-cli).', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli ping', check: function (s) { return s.hist.some(function (h) { return h.code === 0 && /^docker exec -e REDISCLI_AUTH=\S+ tutor-redis redis-cli ping$/.test(h.cmd); }); } },
    { text: 'Redis đọc file cấu hình nào? Xem INFO server, tìm dòng config_file.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli INFO server', check: RQ(/INFO server$/) },
    { text: 'Xem INFO memory: chú ý maxmemory và maxmemory_policy.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli INFO memory', check: RQ(/INFO memory$/) },
    { text: 'Hỏi thẳng giới hạn bộ nhớ: CONFIG GET maxmemory (0 là không giới hạn).', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli CONFIG GET maxmemory', check: RQ(/CONFIG GET maxmemory$/) },
    { text: 'Khi đầy Redis sẽ làm gì? CONFIG GET maxmemory-policy.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli CONFIG GET maxmemory-policy', check: RQ(/CONFIG GET maxmemory-policy$/) },
    { text: 'Dữ liệu có sống sót qua restart không? Xem INFO persistence.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli INFO persistence', check: RQ(/INFO persistence$/) },
    { text: 'Kiểm tra AOF: CONFIG GET appendonly.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli CONFIG GET appendonly', check: RQ(/CONFIG GET appendonly$/) },
    { text: 'Xem số khoá đang có: INFO keyspace.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli INFO keyspace', check: RQ(/INFO keyspace$/) },
    { text: 'Cổng Redis được publish ra đâu? Phải là 127.0.0.1.', hint: 'docker port tutor-redis', check: R(/^docker port tutor-redis$/) },
    { text: 'Đọc file redis.conf trên máy chủ để đối chiếu với giá trị server báo.', hint: 'cat ~/tutor/redis/redis.conf', check: R(/^cat .*redis\.conf$/) },
    { text: 'Bổ sung vào redis.conf: maxmemory 256mb, maxmemory-policy allkeys-lru, appendonly yes.', hint: "printf 'maxmemory 256mb\\nmaxmemory-policy allkeys-lru\\nappendonly yes\\n' >> ~/tutor/redis/redis.conf", check: function (s) { var t = txt(s, TD + '/redis/redis.conf'); return /^maxmemory 256mb$/m.test(t) && /^maxmemory-policy allkeys-lru$/m.test(t) && /^appendonly yes$/m.test(t); } },
    { text: 'Redis chỉ đọc file lúc khởi động: khởi động lại service redis.', hint: 'docker compose restart redis', check: function (s) { var l = rl(s); return !!l && l.maxmemory === '256mb' && l.policy === 'allkeys-lru' && l.appendonly === 'yes'; } },
    { text: 'Kiểm chứng bằng server, không bằng file: CONFIG GET maxmemory lần hai phải là 268435456.', hint: 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli CONFIG GET maxmemory', check: function (s) { var l = rl(s); return !!l && l.maxmemory === '256mb' && s.hist.filter(function (h) { return h.code === 0 && /redis-cli CONFIG GET maxmemory$/.test(h.cmd); }).length >= 2; } }
  ]
};

D.debugs = [
  {
    id: 'cfg3d1', title: 'API ghi cache lỗi "OOM command not allowed" dù Redis đang chạy',
    host: 'vps', user: 'haidangphan',
    symptom: L('$ docker logs tutor-api --tail 3', '[Nest] LOG  Nest application successfully started', 'ReplyError: OOM command not allowed when used memory > ' + "'maxmemory'" + '.', '    at parseError (ioredis/built/redis/parser.js)', '', '$ docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli ping', 'PONG'),
    story: 'Redis trả lời ping bình thường nhưng mọi lệnh ghi cache của API đều lỗi. Redis ở đây chỉ làm cache; không được tắt requirepass, và không được xoá volume hay dữ liệu Postgres.',
    goal: 'Redis (làm cache) tự xoá khoá cũ khi đầy, vẫn giữ mật khẩu, và có giới hạn bộ nhớ thật sự.',
    hints: ['Đọc phần bộ nhớ của server: `docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli INFO memory` cho thấy used_memory đã chạm maxmemory và policy là gì.', 'Hỏi riêng chính sách: `CONFIG GET maxmemory-policy` trả `noeviction`: đầy thì từ chối ghi. Cache phải chọn một chính sách xoá khoá, ví dụ `allkeys-lru`.', 'Sửa dòng `maxmemory-policy` trong `~/tutor/redis/redis.conf` (và nâng `maxmemory` lên 256mb), rồi `docker compose restart redis` và kiểm chứng lại bằng CONFIG GET.'],
    fix: ['docker logs tutor-api --tail 3', 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli INFO memory', 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli CONFIG GET maxmemory-policy', "sed -i 's/^maxmemory 20mb/maxmemory 256mb/; s/^maxmemory-policy noeviction/maxmemory-policy allkeys-lru/' ~/tutor/redis/redis.conf", 'docker compose restart redis', 'docker exec -e REDISCLI_AUTH=' + PW + ' tutor-redis redis-cli CONFIG GET maxmemory-policy'],
    cause: 'Redis có giới hạn bộ nhớ nhưng chính sách mặc định noeviction: khi đầy nó từ chối ghi thay vì xoá khoá cũ. Với cache, chính sách đúng là allkeys-lru. Cặp maxmemory và maxmemory-policy phải được đọc cùng nhau, rồi kiểm chứng bằng CONFIG GET sau khi restart.',
    setup: function (s) {
      stack(s, { redisConf: ['requirepass Rd-4mNq8Zt2Lw9', 'bind 0.0.0.0', 'protected-mode yes', 'maxmemory 20mb', 'maxmemory-policy noeviction'], after: function (s2) {
        var a = ct(s2, 'tutor-api'); if (a) { a.logs = ['[Nest] LOG  Nest application successfully started', "ReplyError: OOM command not allowed when used memory > 'maxmemory'.", '    at parseError (ioredis/built/redis/parser.js)']; }
      } });
    },
    check: function (s) { var l = rl(s), a = ct(s, 'tutor-api'); return !!l && !!l.requirepass && /^(allkeys|volatile)-/.test(l.policy) && l.maxmemory !== '0' && !!a && a.state === 'running'; }
  }
];

})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
