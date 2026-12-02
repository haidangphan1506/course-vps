(function (G) {
'use strict';
/* Bài jq: đọc và lọc JSON trên dòng lệnh. Đặt sau nhóm Công cụ văn bản (tx4). Lab chỉ dùng phần jq mà shell mô phỏng hỗ trợ:
   đường dẫn (.a.b, .a[0], .a[]), length, keys, select(đường dẫn so sánh giá trị), ống '|', cờ -r -c -s. */
var C = G.COURSE;

var DATA = {
  'users.json': JSON.stringify({
    service: 'edutrack', version: '1.4.2',
    users: [
      { id: 1, name: 'An', role: 'admin', active: true, tags: ['ops', 'dev'] },
      { id: 2, name: 'Bình', role: 'teacher', active: true, tags: ['math'] },
      { id: 3, name: 'Châu', role: 'student', active: false, tags: [] },
      { id: 4, name: 'Dũng', role: 'student', active: true, tags: ['ielts', 'math'] }
    ]
  }, null, 2),
  'events.ndjson': [
    '{"ts":"2026-10-27T09:00:01Z","level":"info","msg":"server started","port":3000}',
    '{"ts":"2026-10-27T09:00:07Z","level":"error","msg":"db timeout","port":5432}',
    '{"ts":"2026-10-27T09:01:15Z","level":"warn","msg":"slow query","port":5432}',
    '{"ts":"2026-10-27T09:02:40Z","level":"error","msg":"disk full","port":0}'
  ].join('\n'),
  'broken.json': '{"name": "An", "role": "admin",}'
};
function base(s) {
  C.TXT.base(s, {
    setup: function (s2) {
      var own = { owner: s2.user, mode: 420 };
      s2.fs.put('/usr/bin/jq', 'ELF', { owner: 'root', mode: 493 });
      Object.keys(DATA).forEach(function (k) { s2.fs.put(s2.home + '/lab/' + k, DATA[k] + '\n', own); });
    },
    setup2: function (s3, S) { if (S && S.pkgs) S.pkgs.jq = { ver: '1.7.1-3build1', manual: true }; }
  });
}
/* lệnh jq thành công, nhắc tới file và khớp mọi regex */
function J_(file) {
  var res = Array.prototype.slice.call(arguments, 1);
  return function (s) {
    return s.hist.some(function (h) {
      if (h.code !== 0 || !/^jq /.test(h.cmd) || h.cmd.indexOf(file) < 0) return false;
      for (var i = 0; i < res.length; i++) if (!res[i].test(h.cmd)) return false;
      return true;
    });
  };
}

var T = {
  id: 'jq1', group: 'Công cụ văn bản', short: 'jq',
  title: 'jq: đọc và lọc JSON trên dòng lệnh',
  dek: 'Vì sao không dùng grep/sed cho JSON; đường dẫn, duyệt mảng, ống dẫn, select, map và các hàm hay dùng; cờ -r -c -s -e; JSON Lines (log NDJSON), đọc kết quả của curl và docker inspect; lỗi thường gặp và cách dùng trong script.'
};
C.insertAfter('tx4', T);

T.theory = [
  { tag: 'Khái niệm', title: 'jq là gì và vì sao cần nó', body: [
    '**jq** là công cụ dòng lệnh để **đọc, lọc và biến đổi JSON**, giống `grep`/`awk` nhưng hiểu cấu trúc: đối tượng, mảng, chuỗi, số. API, `docker inspect`, `kubectl`, log của ứng dụng Node.js đều trả JSON, nên jq là công cụ bạn sẽ gặp thường xuyên trên VPS.',
    { pre: ['sudo apt install -y jq          # cài đặt', 'jq --version', 'echo \'{"name":"An","age":20}\' | jq .   # "." là toàn bộ đầu vào, in đẹp có màu', 'jq . users.json                       # đọc từ file'], cap: 'Cài và thử' },
    { note: 'Đừng dùng `grep`, `sed` hay regex để lấy giá trị từ JSON. Khoảng trắng, xuống dòng, thứ tự khoá, dấu thoát đều có thể đổi mà JSON vẫn hợp lệ, khi đó mẫu regex hỏng một cách im lặng. jq phân tích đúng cú pháp nên không bị các lỗi này.', kind: 'warn' }
  ] },
  { tag: 'Cú pháp', title: 'Đường dẫn: lấy một giá trị', body: [
    'Bộ lọc của jq bắt đầu bằng `.` (đầu vào hiện tại). Nối tên khoá để đi sâu vào, số trong ngoặc vuông để chọn phần tử mảng. Với dữ liệu mẫu `users.json`:',
    { tbl: [['Bộ lọc', 'Ý nghĩa', 'Kết quả với users.json'], ['`.service`', 'Giá trị của khoá service', '`"edutrack"`'], ['`.users[0]`', 'Phần tử đầu của mảng (đếm từ 0)', 'cả đối tượng của An'], ['`.users[0].name`', 'Đi sâu nhiều cấp', '`"An"`'], ['`.users[-1].name`', 'Phần tử cuối (số âm đếm từ cuối)', '`"Dũng"`'], ['`.missing`', 'Khoá không tồn tại', '`null` (không phải lỗi)'], ['`.["service"]`', 'Dạng ngoặc, dùng khi khoá có ký tự lạ', 'giống `.service`']] },
    { pre: ['jq .service users.json', 'jq .users[0].name users.json', 'jq \'.users[0].tags[1]\' users.json    # "dev"'], cap: 'Ví dụ' },
    { note: 'Nên đặt bộ lọc trong **nháy đơn**. Các ký tự `[`, `]`, `|`, `(`, `"`, `$` có nghĩa với shell; không có nháy, `.users[]` có thể bị shell hiểu là glob.', kind: 'tip' }
  ] },
  { tag: 'Cú pháp', title: 'Duyệt mảng bằng [] và ống dẫn |', body: [
    '`.[]` **trải** mảng (hoặc các giá trị của đối tượng) thành từng phần tử riêng, mỗi phần tử một kết quả. Dấu `|` bên trong jq đưa kết quả bộ lọc trái sang bộ lọc phải, giống ống dẫn của shell nhưng xử lý từng phần tử.',
    { pre: ['jq \'.users[]\' users.json                      # in từng đối tượng người dùng', 'jq \'.users[].name\' users.json                 # tên của từng người', 'jq \'.users[] | .name\' users.json               # tương đương, viết bằng ống', 'jq \'.users | length\' users.json                # số phần tử mảng: 4', 'jq \'.users[0] | keys\' users.json               # danh sách khoá, đã sắp xếp'], cap: 'Duyệt và đếm' },
    { tbl: [['Hàm', 'Tác dụng', 'Ví dụ'], ['`length`', 'Độ dài mảng, số khoá của đối tượng, số ký tự của chuỗi', '`.users | length`'], ['`keys`', 'Mảng tên khoá, sắp theo bảng chữ cái', '`.users[0] | keys`'], ['`select(điều kiện)`', 'Chỉ giữ phần tử thoả điều kiện', '`.users[] | select(.role == "admin")`']] }
  ] },
  { tag: 'Cú pháp', title: 'Lọc bằng select', body: [
    '`select(...)` đi sau ống dẫn: phần tử nào thoả điều kiện thì đi tiếp, còn lại bị bỏ. Điều kiện dùng `==` `!=` `<` `<=` `>` `>=`. Chuỗi trong điều kiện phải có **nháy kép**, nên đặt cả bộ lọc trong nháy đơn.',
    { pre: ['jq \'.users[] | select(.role == "student")\' users.json', 'jq \'.users[] | select(.active == true) | .name\' users.json', 'jq \'.users[] | select(.id > 2) | .name\' users.json'], cap: 'Lọc theo giá trị' },
    { ul: ['So sánh chuỗi dùng `"..."`; số, `true`, `false`, `null` viết trần', 'Kết hợp điều kiện bằng `and`/`or` và `not` (jq đầy đủ): `select(.active and .role == "student")`', 'Chuỗi chứa: `select(.msg | contains("db"))`; khớp regex: `select(.msg | test("^db"))`', 'Không phần tử nào thoả điều kiện thì jq **không in gì** (không phải lỗi)'] }
  ] },
  { tag: 'Cú pháp', title: 'Tạo kết quả mới: object, mảng, map', body: [
    'Ngoài việc lấy giá trị, jq dựng JSON mới. Các cú pháp sau có trong jq đầy đủ trên VPS thật (shell mô phỏng trong bài chỉ hỗ trợ phần cơ bản ở các mục trên):',
    { pre: ['jq \'.users[] | {name, role}\' users.json                  # chọn vài khoá làm object mới', 'jq \'.users[] | {ten: .name, vai_tro: .role}\' users.json   # đổi tên khoá', 'jq \'[.users[] | select(.active) | .name]\' users.json      # gom vào MỘT mảng', 'jq \'.users | map(.name)\' users.json                         # tương đương [.users[] | .name]', 'jq \'.users | map(select(.active)) | length\' users.json      # đếm người đang hoạt động', 'jq \'.users | group_by(.role) | map({role: .[0].role, n: length})\' users.json', 'jq -r \'.users[] | "\\(.id): \\(.name)"\' users.json             # nội suy chuỗi'], cap: 'Dựng dữ liệu mới' },
    { tbl: [['Hàm hay dùng', 'Tác dụng'], ['`map(f)`', 'Áp `f` cho mọi phần tử mảng, trả mảng mới'], ['`sort_by(.k)`, `unique`, `group_by(.k)`', 'Sắp xếp, bỏ trùng, gom nhóm'], ['`first`, `last`, `add`', 'Phần tử đầu/cuối; cộng các phần tử (số, chuỗi, mảng)'], ['`has("k")`, `type`', 'Kiểm tra có khoá; kiểu của giá trị'], ['`.a // "mặc định"`', 'Giá trị mặc định khi `.a` là null hoặc không có'], ['`to_entries`, `from_entries`', 'Chuyển đối tượng ↔ mảng cặp key/value']] }
  ] },
  { tag: 'Bảng tra', title: 'Các cờ quan trọng: -r -c -s -e', body: [
    { tbl: [['Cờ', 'Tác dụng', 'Khi nào dùng'], ['`-r`', 'In chuỗi **không** có nháy kép (raw)', 'Gán vào biến shell, đưa vào ống dẫn cho `xargs`/`sort`'], ['`-c`', 'In mỗi kết quả trên **một dòng** (compact)', 'Biến JSON thành một dòng cho `grep`/`wc -l`'], ['`-s`', 'Slurp: gom mọi giá trị đầu vào thành **một mảng**', 'File có nhiều JSON liền nhau (JSON Lines)'], ['`-e`', 'Mã thoát theo kết quả: `false`/`null` thành mã 1', 'Dùng trong `if jq -e ...; then` ở script'], ['`-n`', 'Không đọc đầu vào, chạy bộ lọc với `null`', 'Tự dựng JSON'], ['`--arg k v`', 'Truyền biến shell vào bộ lọc **an toàn**', 'Thay vì ghép chuỗi vào bộ lọc']] },
    { pre: ['jq .service users.json            # "edutrack"   (có nháy)', 'jq -r .service users.json         # edutrack     (không nháy)', 'jq -r \'.users[].name\' users.json | sort', 'jq -c \'.users[]\' users.json        # mỗi người một dòng JSON', 'ver=$(jq -r .version users.json); echo "v$ver"', 'role=student; jq --arg r "$role" \'.users[] | select(.role == $r) | .name\' users.json'], cap: 'Ví dụ' },
    { note: 'Trong script luôn dùng `-r` khi gán kết quả chuỗi vào biến, nếu không biến chứa cả dấu nháy kép (`"edutrack"`). Truyền giá trị bằng `--arg`, đừng ghép biến shell trực tiếp vào bộ lọc.', kind: 'warn' }
  ] },
  { tag: 'Mẫu', title: 'JSON Lines: log mỗi dòng một JSON', body: [
    'Nhiều ứng dụng ghi log dạng **JSON Lines** (NDJSON): mỗi dòng là một JSON độc lập, như `events.ndjson`. jq tự đọc từng dòng nên không cần `-s` để lọc; dùng `-s` khi cần đếm hoặc gom cả file.',
    { pre: ['jq -r \'select(.level == "error") | .msg\' events.ndjson      # các lỗi', 'jq -c \'select(.port == 5432)\' events.ndjson                  # sự kiện về cổng 5432', 'jq -s length events.ndjson                                    # tổng số sự kiện: 4', 'jq -s \'map(select(.level == "error")) | length\' events.ndjson # số lỗi: 2', 'tail -f app.log | jq -r \'select(.level == "error") | .msg\'      # theo dõi trực tiếp'], cap: 'Đọc log NDJSON' },
    { ul: ['Một dòng không phải JSON hợp lệ (dòng log thường lẫn vào) làm jq báo `parse error` và dừng. Với log lẫn lộn, lọc trước bằng `grep \'^{\'`', 'Ghép với `sort | uniq -c` để thống kê: `jq -r .level events.ndjson | sort | uniq -c`'] }
  ] },
  { tag: 'Mẫu', title: 'jq trong công việc quản trị VPS', body: [
    { pre: ['curl -s https://api.example.com/users | jq -r \'.[].email\'', 'docker inspect web | jq -r \'.[0].State.Status\'', 'docker inspect web | jq \'.[0].NetworkSettings.Ports\'', 'docker ps --format \'{{json .}}\' | jq -r \'.Names + "  " + .Status\'', 'journalctl -u myapp -o json | jq -r \'.MESSAGE\' | head', 'jq empty config.json && echo "JSON hợp lệ"   # kiểm tra cú pháp'], cap: 'Công thức hay dùng' },
    { tbl: [['Việc', 'Cách làm'], ['Kiểm tra file JSON có hợp lệ', '`jq empty file.json` (không in gì, mã thoát 0 nếu hợp lệ)'], ['Định dạng lại cho dễ đọc', '`jq . file.json` (nén lại: `jq -c .`)'], ['Sửa một giá trị rồi ghi file', '`jq \'.version = "1.5.0"\' f.json > f.tmp && mv f.tmp f.json`'], ['Gộp hai file', '`jq -s \'.[0] * .[1]\' a.json b.json`']] },
    { note: 'jq **không sửa file tại chỗ**. Đừng viết `jq ... f.json > f.json`: shell cắt file về rỗng trước khi jq kịp đọc. Ghi ra file tạm rồi `mv`, hoặc dùng `sponge` (gói moreutils).', kind: 'warn' }
  ] },
  { tag: 'Xử lý lỗi', title: 'Lỗi thường gặp', body: [
    { tbl: [['Thông báo / triệu chứng', 'Nguyên nhân', 'Cách sửa'], ['`parse error: Invalid numeric literal`', 'Đầu vào không phải JSON: thường là trang HTML lỗi, hoặc `curl` in thêm tiến trình', 'Dùng `curl -s`; xem đầu vào thật trước: `curl -s URL | head`'], ['`parse error: Expected another key-value pair`', 'JSON có dấu phẩy thừa ở cuối (JSON không cho phép), như trong `broken.json`', 'Xoá dấu phẩy thừa; JSON không có chú thích và không dùng nháy đơn'], ['Kết quả là `null`', 'Sai tên khoá (phân biệt hoa thường) hoặc sai cấp', 'Xem cấu trúc bằng `jq keys` hoặc `jq .` rồi đi từng cấp'], ['`Cannot iterate over null`', 'Dùng `.[]` trên giá trị không phải mảng', 'Kiểm tra đường dẫn; dùng `.users[]?` để bỏ qua lỗi'], ['Biến shell có nháy kép bao quanh', 'Quên `-r`', 'Thêm `-r`'], ['`jq: command not found`', 'Chưa cài jq (hoặc không có trong PATH của cron)', '`sudo apt install -y jq`; trong cron dùng `/usr/bin/jq`']] }
  ] },
  { tag: 'Bài tập', title: 'Cách làm bài tập', body: [
    'Thư mục `~/lab` có ba file: `users.json` (đối tượng lồng nhau, mảng `users`), `events.ndjson` (log JSON Lines) và `broken.json` (JSON hỏng). Làm từng yêu cầu trong tab Lab.',
    { ul: ['Bắt đầu bằng `jq . users.json` để nhìn cấu trúc trước khi viết bộ lọc', 'Shell mô phỏng hỗ trợ: đường dẫn, `.[]`, `|`, `length`, `keys`, `select(đường dẫn so sánh giá trị)` và cờ `-r -c -s`. `map`, `{...}`, `--arg` chỉ có trên máy thật: hãy thử trên VPS của bạn', 'Mỗi bài tự chấm theo lệnh bạn đã chạy thành công'] }
  ] }
];

T.quiz = C.QZ(7, [
  ['Vì sao không nên dùng `grep` để lấy giá trị `name` từ file JSON?', 'JSON có thể đổi cách trình bày (khoảng trắng, xuống dòng, thứ tự khoá, ký tự thoát) mà vẫn hợp lệ, nên mẫu grep dễ hỏng', ['grep không đọc được file .json', 'grep chỉ đọc được file dưới 1 MB', 'JSON luôn nằm trên một dòng nên grep lấy cả dòng'], 'jq hiểu cú pháp JSON nên không phụ thuộc cách trình bày.'],
  ['`jq .users[0].name users.json` in `"An"`. Muốn in `An` không có nháy thì thêm gì?', 'Cờ `-r` (raw output)', ['Cờ `-c`', 'Cờ `-s`', 'Đặt tên khoá trong nháy kép'], '`-r` rất quan trọng khi gán kết quả vào biến hoặc đưa vào ống dẫn.'],
  ['Khác biệt giữa `.users` và `.users[]` là gì?', '`.users` trả cả mảng; `.users[]` trả từng phần tử, mỗi phần tử một kết quả', ['Hai bộ lọc giống hệt nhau', '`.users[]` chỉ trả phần tử đầu', '`.users` trả độ dài mảng'], '`[]` "trải" mảng; thường đi kèm ống dẫn tới bộ lọc tiếp theo.'],
  ['Cách nào đếm số người dùng trong `users.json`?', '`jq \'.users | length\' users.json`', ['`jq length users.json` (cho ra 4)', '`jq \'.users[] | length\' users.json`', '`jq count users.json`'], '`jq length` trên đối tượng gốc đếm **khoá** (3), không đếm người dùng. `.users[] | length` tính độ dài từng người.'],
  ['Bộ lọc nào chỉ lấy tên những người có role là student?', '`.users[] | select(.role == "student") | .name`', ['`.users | select(.role == student)`', '`.users[].role == "student" | .name`', '`.users[] | .name | select(student)`'], 'Chuỗi phải có nháy kép trong bộ lọc, và `select` đi sau ống dẫn để lọc từng phần tử.'],
  ['Cho `events.ndjson` (mỗi dòng một JSON). Lệnh nào đếm **tổng số** sự kiện?', '`jq -s length events.ndjson`', ['`jq length events.ndjson` (in độ dài của từng dòng)', '`jq -r length events.ndjson`', '`jq -c . events.ndjson`'], 'Không có `-s`, jq xử lý từng dòng riêng nên `length` chạy trên từng đối tượng (số khoá). `-s` gom cả file vào một mảng.'],
  ['Vì sao `jq \'.a = 1\' f.json > f.json` làm mất dữ liệu?', 'Shell cắt f.json về rỗng trước khi jq đọc; phải ghi ra file tạm rồi mv', ['jq không hỗ trợ phép gán', 'jq luôn xoá khoá a', 'Phải thêm cờ -i'], 'Cùng nguyên tắc với `sort f > f`. jq không có cờ `-i` như sed.'],
  ['Trong script, giá trị người dùng nhập nên đưa vào bộ lọc jq bằng cách nào?', '`jq --arg r "$role" \'... select(.role == $r)\'`', ['Ghép biến vào bộ lọc bằng nháy kép bao ngoài', 'Dùng `eval` cho bộ lọc', 'Không thể truyền biến vào jq'], '`--arg` truyền giá trị như một chuỗi an toàn, không bị hiểu thành mã bộ lọc.']
]);

T.lab = {
  host: 'vps', user: 'haidangphan',
  setup: function (s) { base(s); },
  items: [
    { text: 'Thư mục `~/lab` có `users.json`, `events.ndjson`, `broken.json`. In đẹp toàn bộ `users.json` bằng bộ lọc `.`.', hint: 'jq . users.json', check: J_('users.json', /^jq \.? ?users\.json$/) },
    { text: 'Lấy giá trị khoá `service` của `users.json`.', hint: 'jq .service users.json', check: J_('users.json', /\.service/) },
    { text: 'Lấy `version` **không có nháy kép** bằng cờ `-r`.', hint: 'jq -r .version users.json', check: J_('users.json', /^jq -\w*r\w* \.version/) },
    { text: 'Lấy **tên** của người dùng đầu tiên (phần tử số 0 của mảng `users`).', hint: "jq '.users[0].name' users.json", check: J_('users.json', /\.users\[0\]\.name/) },
    { text: 'In tên của **mọi** người dùng, mỗi tên một dòng, không nháy (`-r`, `.users[].name`).', hint: "jq -r '.users[].name' users.json", check: J_('users.json', /^jq -\w*r\w* .*\.users\[\]\.name/) },
    { text: 'Đếm số người dùng trong mảng `users` (ống dẫn tới `length`). Kết quả phải là 4.', hint: "jq '.users | length' users.json", check: J_('users.json', /\.users ?\| ?length/) },
    { text: 'Liệt kê các **khoá** của đối tượng gốc trong `users.json` (hàm `keys`).', hint: 'jq keys users.json', check: J_('users.json', /keys/) },
    { text: 'Chỉ lấy người dùng có `role` là `student` (dùng `select`). Phải ra Châu và Dũng.', hint: "jq '.users[] | select(.role == \"student\")' users.json", check: J_('users.json', /select\(\.role ?== ?"?student"?\)/) },
    { text: 'Tên của những người `active` là `true`, in dạng thô (`-r`). Phải ra An, Bình, Dũng.', hint: "jq -r '.users[] | select(.active == true) | .name' users.json", check: J_('users.json', /^jq -\w*r\w* /, /select\(\.active ?== ?true\)/, /\.name/) },
    { text: 'In mỗi người dùng **trên một dòng** JSON (cờ `-c`).', hint: "jq -c '.users[]' users.json", check: J_('users.json', /^jq -\w*c\w* /, /\.users\[\]/) },
    { text: 'Đọc từ đầu vào chuẩn: dùng `cat users.json | jq ...` để lấy `.service`.', hint: 'cat users.json | jq .service', check: function (s) { return s.hist.some(function (h) { return h.code === 0 && /^cat users\.json \| jq .*\.service/.test(h.cmd); }); } },
    { text: 'Với log JSON Lines `events.ndjson`, in nội dung `msg` của các sự kiện có `level` là `error` (ra 2 dòng: db timeout, disk full).', hint: "jq -r 'select(.level == \"error\") | .msg' events.ndjson", check: J_('events.ndjson', /select\(\.level ?== ?"?error"?\)/, /\.msg/) },
    { text: 'Đếm **tổng số** sự kiện trong `events.ndjson` bằng slurp (`-s` rồi `length`). Phải ra 4.', hint: 'jq -s length events.ndjson', check: J_('events.ndjson', /^jq -\w*s\w* length/) },
    { text: 'Chạy `jq . broken.json` để thấy jq báo lỗi cú pháp (file có dấu phẩy thừa ở cuối). Lệnh sẽ thất bại, đó là điều mong đợi.', hint: 'jq . broken.json', check: function (s) { return s.hist.some(function (h) { return h.code !== 0 && /^jq .*broken\.json/.test(h.cmd); }); } }
  ]
};

T.debugs = [];
})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
