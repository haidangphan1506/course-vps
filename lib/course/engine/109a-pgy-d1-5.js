(function (G) {
'use strict';
/* Chương 9 (nhóm "PostgreSQL GĐ2: Intermediate"): ngày 1-5 của tài liệu "PostgreSQL từ Core đến Advanced - Giai đoạn 2: Intermediate"
   (schema EduTrack, container pg-edutrack, database edutrack, user duongpd): CTE, window functions, UPSERT/MERGE, JSONB/array/range.
   Mỗi bài: lý thuyết theo ngày, bài tập tự làm (kèm đáp án) và quiz. Lab SQL chưa có: học viên tự gõ trong psql thật. Dữ liệu nằm trong DATA (JSON). */
var C = G.COURSE;
var GROUP = 'PostgreSQL GĐ2: Intermediate';
var DATA = [
 {
  "day": 1,
  "short": "Ngày 1: CTE, đệ quy, LATERAL",
  "title": "PostgreSQL GĐ2 ngày 1: CTE, CTE đệ quy và LATERAL",
  "dek": "Viết truy vấn nhiều bước bằng WITH, duyệt dữ liệu dạng cây bằng WITH RECURSIVE và làm top-N của mỗi nhóm bằng LATERAL.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "CTE: truy vấn có tên",
    "body": [
     "CTE (Common Table Expression) là một \"bảng tạm có tên\" chỉ tồn tại trong đúng một câu lệnh. Bài tính công nợ (Q17 ở Giai đoạn 1) được viết lại thành từng bước có tên, đọc từ trên xuống như một câu chuyện.",
     {
      "pre": [
       "WITH phai_thu AS (",
       "    SELECT a.student_id, sum(c.fee_per_session) AS tien",
       "    FROM attendance a",
       "    JOIN sessions se ON se.id = a.session_id",
       "    JOIN classes c    ON c.id = se.class_id",
       "    WHERE a.present",
       "    GROUP BY a.student_id",
       "), da_dong AS (",
       "    SELECT student_id, sum(amount) AS tien",
       "    FROM payments",
       "    GROUP BY student_id",
       ")",
       "SELECT s.id, s.full_name,",
       "       COALESCE(pt.tien, 0) AS phai_thu,",
       "       COALESCE(dd.tien, 0) AS da_dong,",
       "       COALESCE(dd.tien, 0) - COALESCE(pt.tien, 0) AS so_du",
       "FROM students s",
       "LEFT JOIN phai_thu pt ON pt.student_id = s.id",
       "LEFT JOIN da_dong dd ON dd.student_id = s.id",
       "ORDER BY s.id;"
      ],
      "cap": "Chỉ có một từ khóa WITH ở đầu, các CTE ngăn cách bằng dấu phẩy"
     },
     {
      "pre": [
       " id |    full_name     | phai_thu  |  da_dong   |   so_du",
       "----+------------------+-----------+------------+------------",
       "  1 | Nguyễn Minh Anh  | 600000.00 | 1000000.00 |  400000.00",
       "  2 | Trần Gia Bảo    | 360000.00 |  540000.00 |  180000.00",
       "  3 | Lê Thu Hà        | 860000.00 | 1000000.00 |  140000.00",
       "  4 | Phạm Quốc Huy    | 250000.00 |  500000.00 |  250000.00",
       "  5 | Hoàng Khánh Linh | 400000.00 |          0 | -400000.00",
       "  6 | Vũ Tuấn Kiệt     | 600000.00 | 1200000.00 |  600000.00",
       "  7 | Đặng Bảo Ngọc    | 180000.00 |  540000.00 |  360000.00",
       "  8 | Bùi Anh Tú       | 300000.00 |  600000.00 |  300000.00",
       "  9 | Ngô Phương Thảo  |         0 |          0 |          0"
      ],
      "cap": "Kết quả mong đợi (9 dòng; so_du dương là đã đóng trước, âm là còn nợ)"
     },
     "Mỗi CTE chỉ nhìn thấy các CTE đứng trước nó, nên CTE sau dùng được kết quả của CTE trước:",
     {
      "pre": [
       "WITH thang AS (",
       "    SELECT date_trunc('month', paid_at) AS thang, sum(amount) AS tong",
       "    FROM payments",
       "    GROUP BY 1",
       "), tb AS (",
       "    SELECT avg(tong) AS muc_tb FROM thang",
       ")",
       "SELECT to_char(t.thang, 'YYYY-MM') AS thang, t.tong,",
       "       round(tb.muc_tb, 0) AS trung_binh,",
       "       t.tong > tb.muc_tb AS tren_trung_binh",
       "FROM thang t",
       "CROSS JOIN tb",
       "ORDER BY t.thang;",
       "-- 2026-10 | 600000.00  | 2690000 | f",
       "-- 2026-11 | 4780000.00 | 2690000 | t"
      ],
      "cap": "CTE tb dùng kết quả của thang"
     },
     {
      "note": "Từ PostgreSQL 12, CTE không còn bị \"bắt buộc tính trước\": planner có thể gộp CTE vào truy vấn chính. Kiểm soát bằng WITH x AS MATERIALIZED (...) (luôn tính riêng một lần) hoặc NOT MATERIALIZED (luôn gộp). Mặc định: dùng một lần thì gộp, dùng nhiều lần thì tính một lần.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "CTE đệ quy: bảng cây và hello world",
    "body": [
     "Chương trình học có cấu trúc cây môn > chương > bài, lưu bằng bảng tự tham chiếu (parent_id trỏ về chính id).",
     {
      "pre": [
       "CREATE TABLE curriculum (",
       "    id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
       "    parent_id  integer REFERENCES curriculum (id) ON DELETE CASCADE,",
       "    title      text     NOT NULL,",
       "    sort_order smallint NOT NULL DEFAULT 0",
       ");",
       "CREATE INDEX curriculum_parent_id_idx ON curriculum (parent_id);"
      ],
      "cap": "Tạo bảng curriculum"
     },
     {
      "pre": [
       "INSERT INTO curriculum (parent_id, title, sort_order) VALUES",
       " (NULL, 'Toán 9', 1),",
       " (1, 'Chương 1: Hệ phương trình', 1),",
       " (2, 'Bài 1: Hệ hai phương trình bậc nhất hai ẩn', 1),",
       " (2, 'Bài 2: Giải hệ bằng phương pháp thế', 2),",
       " (2, 'Bài 3: Giải hệ bằng phương pháp cộng', 3),",
       " (1, 'Chương 2: Hàm số y = ax^2', 2),",
       " (6, 'Bài 1: Hàm số y = ax^2', 1),",
       " (6, 'Bài 2: Đồ thị hàm số y = ax^2', 2),",
       " (NULL, 'Vật lý 11', 2),",
       " (9, 'Chương 1: Dao động', 1),",
       " (10, 'Bài 1: Dao động điều hòa', 1),",
       " (10, 'Bài 2: Con lắc lò xo', 2),",
       " (10, 'Bài 3: Con lắc đơn', 3);"
      ],
      "cap": "Nạp 13 nút (INSERT 0 13)"
     },
     "Hello world của đệ quy là đếm từ 1 tới 5. Phần neo (anchor) chạy một lần, UNION ALL nối kết quả mỗi vòng, phần đệ quy lấy dòng vòng trước để sinh dòng mới và phải có điều kiện dừng; khi không sinh thêm dòng nào thì kết thúc.",
     {
      "pre": [
       "WITH RECURSIVE n (i) AS (",
       "    SELECT 1",
       "  UNION ALL",
       "    SELECT i + 1 FROM n WHERE i < 5",
       ")",
       "SELECT i FROM n;"
      ],
      "cap": "Kết quả: 5 dòng i = 1..5"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "In mục lục có thụt lề và hai dạng truy vấn cây",
    "body": [
     "Mỗi vòng đệ quy tăng depth thêm 1 để thụt lề bằng repeat, và ghép sort_path (001.002.003) để sắp xếp đúng thứ tự cây; lpad đệm cho đủ 3 chữ số.",
     {
      "pre": [
       "WITH RECURSIVE tree AS (",
       "    SELECT id, parent_id, title, 0 AS depth,",
       "           lpad(sort_order::text, 3, '0') AS sort_path",
       "    FROM curriculum",
       "    WHERE parent_id IS NULL",
       "  UNION ALL",
       "    SELECT c.id, c.parent_id, c.title, t.depth + 1,",
       "           t.sort_path || '.' || lpad(c.sort_order::text, 3, '0')",
       "    FROM curriculum c",
       "    JOIN tree t ON c.parent_id = t.id",
       ")",
       "SELECT id, repeat('  ', depth) || title AS muc_luc",
       "FROM tree",
       "ORDER BY sort_path;"
      ],
      "cap": "In mục lục chương trình học"
     },
     {
      "pre": [
       " id |                    muc_luc",
       "----+------------------------------------------------",
       "  1 | Toán 9",
       "  2 |   Chương 1: Hệ phương trình",
       "  3 |     Bài 1: Hệ hai phương trình bậc nhất hai ẩn",
       "  4 |     Bài 2: Giải hệ bằng phương pháp thế",
       "  5 |     Bài 3: Giải hệ bằng phương pháp cộng",
       "  6 |   Chương 2: Hàm số y = ax^2",
       "  7 |     Bài 1: Hàm số y = ax^2",
       "  8 |     Bài 2: Đồ thị hàm số y = ax^2",
       "  9 | Vật lý 11",
       " 10 |   Chương 1: Dao động",
       " 11 |     Bài 1: Dao động điều hòa",
       " 12 |     Bài 2: Con lắc lò xo",
       " 13 |     Bài 3: Con lắc đơn"
      ],
      "cap": "Kết quả mong đợi (13 dòng)"
     },
     "Hậu duệ của một nút (mọi bài thuộc Chương 2, id = 6) đi từ cha xuống con:",
     {
      "pre": [
       "WITH RECURSIVE con AS (",
       "    SELECT id, title FROM curriculum WHERE id = 6",
       "  UNION ALL",
       "    SELECT c.id, c.title FROM curriculum c JOIN con ON c.parent_id = con.id",
       ")",
       "SELECT id, title FROM con ORDER BY id;"
      ],
      "cap": "Hậu duệ: ra 3 dòng (id 6, 7, 8)"
     },
     "Tổ tiên của một nút (breadcrumb từ \"Bài 2: Con lắc lò xo\", id = 12, lên gốc) đi ngược từ con lên cha:",
     {
      "pre": [
       "WITH RECURSIVE cha AS (",
       "    SELECT id, parent_id, title, 0 AS bac FROM curriculum WHERE id = 12",
       "  UNION ALL",
       "    SELECT c.id, c.parent_id, c.title, cha.bac + 1",
       "    FROM curriculum c JOIN cha ON c.id = cha.parent_id",
       ")",
       "SELECT string_agg(title, ' < ' ORDER BY bac) AS duong_dan FROM cha;"
      ],
      "cap": "Tổ tiên: ra \"Bài 2: Con lắc lò xo < Chương 1: Dao động < Vật lý 11\""
     },
     {
      "note": "Nếu dữ liệu có vòng lặp (A là cha của B, B là cha của A), đệ quy chạy mãi. Hai cách phòng: giới hạn độ sâu (WHERE depth < 10), hoặc dùng mệnh đề CYCLE id SET is_cycle USING path (PostgreSQL 14 trở lên) để tự đánh dấu và dừng khi gặp nút đã đi qua.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "LATERAL: top-N của mỗi nhóm",
    "body": [
     "Bài toán: với mỗi lớp lấy 2 buổi học đã dạy gần nhất. Subquery thường không tham chiếu được bảng đứng trước trong FROM; LATERAL cho phép điều đó, nên LIMIT 2 áp dụng riêng cho từng lớp.",
     {
      "pre": [
       "SELECT c.name AS lop, x.session_date, x.topic",
       "FROM classes c",
       "CROSS JOIN LATERAL (",
       "    SELECT s.session_date, s.topic",
       "    FROM sessions s",
       "    WHERE s.class_id = c.id AND s.status = 'done'",
       "    ORDER BY s.session_date DESC",
       "    LIMIT 2",
       ") x",
       "ORDER BY c.id, x.session_date DESC;"
      ],
      "cap": "CROSS JOIN LATERAL"
     },
     {
      "pre": [
       "         lop          | session_date |               topic",
       "----------------------+--------------+-----------------------------------",
       " Toán 9 - Nhóm A      | 2026-11-16   | Hàm số y = ax^2",
       " Toán 9 - Nhóm A      | 2026-11-09   | Giải bài toán bằng cách lập hệ PT",
       " Vật lý 11 - Nhóm B   | 2026-11-10   | Con lắc lò xo",
       " Vật lý 11 - Nhóm B   | 2026-11-03   | Dao động điều hòa",
       " Toán 12 - Luyện thi  | 2026-11-11   | Tích phân cơ bản",
       " Toán 12 - Luyện thi  | 2026-11-04   | Khảo sát hàm số",
       " Tiếng Anh 10         | 2026-11-12   | Conditional sentences",
       " Tiếng Anh 10         | 2026-11-05   | Present perfect"
      ],
      "cap": "Kết quả mong đợi (8 dòng)"
     },
     {
      "note": "Lớp \"Vật lý 12 - Cấp tốc\" chưa dạy buổi nào nên không xuất hiện. Muốn giữ lại (giá trị NULL) hãy đổi thành LEFT JOIN LATERAL (...) x ON true.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Lỗi thường gặp",
    "title": "Bảng xử lý lỗi ngày 1",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: recursive query \"tree\" does not have the form non-recursive-term UNION recursive-term",
        "Thiếu UNION giữa phần neo và phần đệ quy",
        "Viết phần neo UNION ALL phần đệ quy"
       ],
       [
        "Truy vấn đệ quy chạy mãi",
        "Dữ liệu có vòng lặp hoặc thiếu điều kiện dừng",
        "Thêm WHERE depth < N hoặc CYCLE; Ctrl+C để hủy"
       ],
       [
        "ERROR: WITH clause containing a data-modifying statement must be at the top level",
        "Đặt CTE sửa dữ liệu trong subquery",
        "Chuyển WITH lên đầu câu lệnh"
       ],
       [
        "ERROR: invalid reference to FROM-clause entry for table \"c\"",
        "Subquery tham chiếu bảng bên trái mà thiếu LATERAL",
        "Thêm LATERAL"
       ],
       [
        "Cây in sai thứ tự",
        "Sắp xếp theo title hay id thay vì đường dẫn",
        "Dựng sort_path rồi ORDER BY sort_path"
       ],
       [
        "CTE chạy chậm hơn subquery",
        "Bị MATERIALIZED khi dùng nhiều lần",
        "Thử NOT MATERIALIZED (đo bằng EXPLAIN ở Giai đoạn 3)"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 1)",
    "body": [
     "Tự làm trong psql trước khi xem đáp án:",
     {
      "ul": [
       "Dùng CTE tính số buổi done của mỗi lớp, rồi liệt kê lớp có số buổi lớn hơn mức trung bình các lớp có dạy.",
       "Viết truy vấn đệ quy sinh 7 ngày liên tiếp từ 2026-12-07 (dùng ngày thay cho số).",
       "Đếm số bài học (nút lá, không có con) thuộc mỗi môn gốc (Toán 9, Vật lý 11).",
       "Dùng LATERAL: với mỗi học sinh có đóng tiền, lấy khoản đóng lớn nhất (số tiền và ngày)."
      ]
     },
     {
      "pre": [
       "WITH so_buoi AS (",
       "    SELECT class_id, count(*) AS n",
       "    FROM sessions WHERE status = 'done'",
       "    GROUP BY class_id",
       ")",
       "SELECT c.name, sb.n",
       "FROM so_buoi sb",
       "JOIN classes c ON c.id = sb.class_id",
       "WHERE sb.n > (SELECT avg(n) FROM so_buoi)",
       "ORDER BY c.id;"
      ],
      "cap": "Đáp án 1 (kết quả: Toán 9 - Nhóm A, n = 3)"
     },
     {
      "pre": [
       "WITH RECURSIVE ngay (d) AS (",
       "    SELECT date '2026-12-07'",
       "  UNION ALL",
       "    SELECT d + 1 FROM ngay WHERE d < date '2026-12-13'",
       ")",
       "SELECT d, to_char(d, 'Dy') AS thu FROM ngay;"
      ],
      "cap": "Đáp án 2 (7 dòng, 2026-12-07 Mon đến 2026-12-13 Sun)"
     },
     {
      "pre": [
       "WITH RECURSIVE t AS (",
       "    SELECT id, title AS goc, id AS cur FROM curriculum WHERE parent_id IS NULL",
       "  UNION ALL",
       "    SELECT t.id, t.goc, c.id FROM curriculum c JOIN t ON c.parent_id = t.cur",
       ")",
       "SELECT goc, count(*) AS so_bai",
       "FROM t",
       "WHERE NOT EXISTS (SELECT 1 FROM curriculum k WHERE k.parent_id = t.cur)",
       "GROUP BY goc",
       "ORDER BY goc DESC;"
      ],
      "cap": "Đáp án 3 (Vật lý 11 = 3, Toán 9 = 5)"
     },
     {
      "pre": [
       "SELECT s.id, s.full_name, x.amount, x.paid_at::date AS ngay",
       "FROM students s",
       "CROSS JOIN LATERAL (",
       "    SELECT p.amount, p.paid_at FROM payments p",
       "    WHERE p.student_id = s.id",
       "    ORDER BY p.amount DESC, p.paid_at LIMIT 1",
       ") x",
       "ORDER BY s.id;"
      ],
      "cap": "Đáp án 4 (7 học sinh có đóng tiền; ví dụ HS 6 = 1200000.00 ngày 2026-11-05)"
     }
    ]
   }
  ],
  "quiz": [
   [
    "CTE trong PostgreSQL là gì?",
    "Một bảng tạm có tên, tồn tại trong đúng một câu lệnh, khai báo bằng WITH",
    [
     "Một bảng vật lý lưu lâu dài trong database",
     "Một index tăng tốc truy vấn",
     "Một function viết bằng PL/pgSQL"
    ],
    "CTE giúp chia truy vấn dài thành các bước có tên, đọc từ trên xuống."
   ],
   [
    "Khi khai báo nhiều CTE trong một câu lệnh, cú pháp đúng là gì?",
    "Một từ khóa WITH ở đầu, các CTE ngăn cách bằng dấu phẩy; mỗi CTE chỉ thấy các CTE đứng trước nó",
    [
     "Mỗi CTE phải có một từ khóa WITH riêng",
     "Các CTE ngăn cách bằng dấu chấm phẩy",
     "CTE đứng trước nhìn thấy được CTE đứng sau"
    ],
    "Ví dụ phai_thu và da_dong rồi dùng cả hai trong truy vấn chính."
   ],
   [
    "CTE đệ quy gồm những phần nào?",
    "Phần neo (chạy một lần), UNION ALL, và phần đệ quy có điều kiện dừng",
    [
     "Chỉ cần một SELECT tự gọi chính nó, không cần UNION",
     "Hai SELECT nối bằng JOIN",
     "Một vòng FOR trong PL/pgSQL"
    ],
    "Thiếu UNION giữa neo và đệ quy sẽ báo lỗi \"does not have the form non-recursive-term UNION recursive-term\"."
   ],
   [
    "Làm sao phòng đệ quy chạy mãi khi dữ liệu cây có vòng lặp?",
    "Giới hạn độ sâu bằng WHERE depth < N hoặc dùng mệnh đề CYCLE (PostgreSQL 14+)",
    [
     "Thêm DISTINCT vào SELECT",
     "Dùng UNION ALL thay cho UNION",
     "Đặt LIMIT 1 ở truy vấn chính bắt buộc"
    ],
    "CYCLE tự đánh dấu và dừng khi gặp nút đã đi qua."
   ],
   [
    "Vì sao cần sort_path khi in mục lục cây bằng CTE đệ quy?",
    "Để ORDER BY theo đường dẫn từ gốc xuống, nên cây ra đúng thứ tự cha trước con",
    [
     "Để tăng tốc đệ quy",
     "Để tránh vòng lặp",
     "Vì ORDER BY id luôn lỗi"
    ],
    "Sắp theo title hay id sẽ làm cây in sai thứ tự."
   ],
   [
    "LATERAL dùng để làm gì và khác INNER/LEFT thế nào khi nhóm không có dòng?",
    "Cho subquery tham chiếu bảng bên trái, như LIMIT 2 riêng từng lớp; CROSS JOIN LATERAL làm mất lớp rỗng, muốn giữ dùng LEFT JOIN LATERAL ... ON true",
    [
     "Để subquery chạy song song nhiều luồng",
     "Để biến subquery thành CTE đệ quy",
     "CROSS JOIN LATERAL luôn giữ lớp không có buổi nào"
    ],
    "Lớp Vật lý 12 chưa dạy buổi nào nên biến mất nếu dùng CROSS JOIN LATERAL."
   ],
   [
    "Từ PostgreSQL 12, MATERIALIZED / NOT MATERIALIZED trong CTE có tác dụng gì?",
    "MATERIALIZED luôn tính CTE riêng một lần; NOT MATERIALIZED cho planner gộp CTE vào truy vấn chính",
    [
     "Quyết định CTE được lưu vĩnh viễn trên đĩa",
     "Chỉ dùng cho CTE đệ quy",
     "Bật hoặc tắt index cho CTE"
    ],
    "Mặc định CTE dùng một lần thì gộp, dùng nhiều lần thì tính một lần."
   ]
  ]
 },
 {
  "day": 2,
  "short": "Ngày 2: Window (1) xếp hạng",
  "title": "PostgreSQL GĐ2 ngày 2: window functions, xếp hạng và phân vùng",
  "dek": "OVER và PARTITION BY, row_number, rank, dense_rank, ntile, top-N theo nhóm bằng ROW_NUMBER và DISTINCT ON.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Window function là gì",
    "body": [
     "GROUP BY gom nhiều dòng thành một dòng. Window function tính trên một \"cửa sổ\" các dòng liên quan nhưng giữ nguyên từng dòng chi tiết, nên vừa thấy từng khoản thu, vừa thấy tổng và tỷ trọng của nó.",
     {
      "pre": [
       "SELECT id, student_id, amount,",
       "       sum(amount) OVER () AS tong_tat_ca,",
       "       round(100.0 * amount / sum(amount) OVER (), 1) AS ty_trong",
       "FROM payments",
       "ORDER BY id;",
       "-- tong_tat_ca = 5380000.00 ở mọi dòng",
       "-- id 1: 800000.00 -> 14.9 | id 2: 540000.00 -> 10.0 | id 3: 1000000.00 -> 18.6",
       "-- id 4: 500000.00 -> 9.3  | id 5: 1200000.00 -> 22.3 | id 6: 540000.00 -> 10.0",
       "-- id 7: 200000.00 -> 3.7  | id 8: 600000.00 -> 11.2   (8 rows)"
      ],
      "cap": "sum(amount) OVER () chạy trên toàn bộ kết quả nhưng không gom dòng"
     },
     "PARTITION BY chia cửa sổ theo nhóm; hàm chỉ tính trong nhóm của dòng hiện tại, mỗi dòng vẫn còn nguyên.",
     {
      "pre": [
       "SELECT id, student_id, method, amount,",
       "       sum(amount) OVER (PARTITION BY method) AS tong_theo_pt,",
       "       count(*)    OVER (PARTITION BY student_id) AS so_lan_dong",
       "FROM payments",
       "ORDER BY method, id;",
       "-- cash:     tong_theo_pt = 1080000.00 (id 2, 6)",
       "-- momo:     tong_theo_pt =  700000.00 (id 4, 7; HS 1 có so_lan_dong = 2)",
       "-- transfer: tong_theo_pt = 3600000.00 (id 1, 3, 5, 8)   (8 rows)"
      ],
      "cap": "Tổng theo phương thức và số lần đóng của từng học sinh"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "row_number, rank, dense_rank, ntile",
    "body": [
     "ORDER BY bên trong OVER quyết định thứ tự xếp hạng. Ta xếp hạng học sinh theo tổng tiền đã đóng; chú ý các học sinh hòa điểm.",
     {
      "pre": [
       "SELECT student_id, tong,",
       "       row_number() OVER (ORDER BY tong DESC, student_id) AS rn,",
       "       rank()       OVER (ORDER BY tong DESC)             AS rk,",
       "       dense_rank() OVER (ORDER BY tong DESC)             AS drk",
       "FROM (SELECT student_id, sum(amount) AS tong",
       "      FROM payments GROUP BY student_id) t",
       "ORDER BY rn;"
      ],
      "cap": "So sánh ba hàm xếp hạng"
     },
     {
      "pre": [
       " student_id |    tong    | rn | rk | drk",
       "------------+------------+----+----+-----",
       "          6 | 1200000.00 |  1 |  1 |   1",
       "          1 | 1000000.00 |  2 |  2 |   2",
       "          3 | 1000000.00 |  3 |  2 |   2",
       "          8 |  600000.00 |  4 |  4 |   3",
       "          2 |  540000.00 |  5 |  5 |   4",
       "          7 |  540000.00 |  6 |  5 |   4",
       "          4 |  500000.00 |  7 |  7 |   5"
      ],
      "cap": "Kết quả mong đợi (7 dòng)"
     },
     {
      "tbl": [
       [
        "Hàm",
        "Xử lý hòa điểm",
        "Ví dụ (1.2tr, 1tr, 1tr, 0.6tr)"
       ],
       [
        "row_number()",
        "Luôn 1, 2, 3... không trùng, bắt buộc thêm khóa phá hòa",
        "1, 2, 3, 4"
       ],
       [
        "rank()",
        "Hòa thì cùng hạng, hạng sau nhảy cóc",
        "1, 2, 2, 4"
       ],
       [
        "dense_rank()",
        "Hòa thì cùng hạng, hạng sau liền kề",
        "1, 2, 2, 3"
       ],
       [
        "ntile(n)",
        "Chia đều thành n nhóm",
        "ntile(2): 1, 1, 2, 2"
       ]
      ]
     },
     {
      "pre": [
       "SELECT student_id, tong, ntile(3) OVER (ORDER BY tong DESC, student_id) AS nhom",
       "FROM (SELECT student_id, sum(amount) AS tong",
       "      FROM payments GROUP BY student_id) t",
       "ORDER BY nhom, student_id;"
      ],
      "cap": "ntile(3): 7 học sinh chia thành nhóm 3, 2, 2 người (nhóm đầu nhận phần dư)"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Top-N cho từng nhóm",
    "body": [
     "Đây là mẫu dùng nhiều nhất của window function. Window function không đặt được trong WHERE, nên bọc trong subquery rồi lọc ở truy vấn ngoài.",
     {
      "pre": [
       "SELECT student_id, amount, paid_at::date AS ngay",
       "FROM (SELECT p.*,",
       "             row_number() OVER (PARTITION BY student_id",
       "                                ORDER BY amount DESC, paid_at) AS rn",
       "      FROM payments p) x",
       "WHERE rn = 1",
       "ORDER BY student_id;"
      ],
      "cap": "Mỗi học sinh lấy khoản đóng lớn nhất (7 dòng; HS 1 = 800000.00 ngày 2026-11-01, HS 6 = 1200000.00 ngày 2026-11-05)"
     },
     {
      "pre": [
       "SELECT student_id, amount, rank() OVER (ORDER BY amount DESC) AS hang",
       "FROM payments",
       "WHERE rank() OVER (ORDER BY amount DESC) = 1;",
       "-- ERROR: window functions are not allowed in WHERE"
      ],
      "cap": "Lọc trực tiếp theo window trong WHERE sẽ lỗi"
     },
     {
      "note": "Thứ tự xử lý: FROM, WHERE, GROUP BY, HAVING, window functions, SELECT, ORDER BY. Window chạy sau WHERE nên WHERE không dùng được kết quả của nó.",
      "kind": "tip"
     },
     "DISTINCT ON là lối tắt riêng của PostgreSQL, cho kết quả giống hệt:",
     {
      "pre": [
       "SELECT DISTINCT ON (student_id) student_id, amount, paid_at::date AS ngay",
       "FROM payments",
       "ORDER BY student_id, amount DESC, paid_at;"
      ],
      "cap": "DISTINCT ON (student_id): giữ dòng đầu tiên của mỗi nhóm theo ORDER BY"
     },
     "Cột đầu của ORDER BY phải trùng với cột trong DISTINCT ON; các cột sau quyết định dòng nào là \"đầu tiên\". DISTINCT ON ngắn hơn ROW_NUMBER nhưng chỉ có ở PostgreSQL và chỉ lấy được top 1; cần top 3 trở lên vẫn dùng ROW_NUMBER."
    ]
   },
   {
    "tag": "Lỗi thường gặp",
    "title": "Bảng xử lý lỗi ngày 2",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: window functions are not allowed in WHERE",
        "Lọc trực tiếp theo kết quả window",
        "Bọc trong subquery/CTE rồi lọc ở truy vấn ngoài"
       ],
       [
        "ERROR: column must appear in the GROUP BY clause (khi trộn window và GROUP BY)",
        "Window chạy sau GROUP BY, chỉ dùng được cột đã gom hoặc hàm tổng hợp",
        "Gom nhóm trước trong subquery rồi đặt window ở truy vấn ngoài"
       ],
       [
        "row_number cho kết quả khác nhau mỗi lần chạy",
        "ORDER BY trong OVER không đủ khóa phá hòa",
        "Thêm cột duy nhất (như id) vào cuối ORDER BY"
       ],
       [
        "ERROR: SELECT DISTINCT ON expressions must match initial ORDER BY expressions",
        "ORDER BY không bắt đầu bằng cột của DISTINCT ON",
        "Đặt cột đó đầu tiên trong ORDER BY"
       ],
       [
        "Hạng bị nhảy cóc ngoài ý muốn",
        "Dùng rank thay vì dense_rank",
        "Chọn hàm đúng theo nhu cầu"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 2)",
    "body": [
     "Tự làm trong psql trước khi xem đáp án:",
     {
      "ul": [
       "Với mỗi khoản thu, hiển thị id, amount và chênh lệch so với trung bình của cùng phương thức thanh toán (làm tròn 0 chữ số).",
       "Xếp hạng các lớp theo học phí/buổi giảm dần trong từng môn (subject) bằng dense_rank.",
       "Với mỗi lớp, lấy buổi học done gần nhất (dùng ROW_NUMBER).",
       "Chia các lớp thành 2 nhóm \"học phí cao\" (1) và \"học phí thấp\" (2) bằng ntile(2).",
       "Lấy 2 khoản đóng lớn nhất của mỗi phương thức thanh toán."
      ]
     },
     {
      "pre": [
       "SELECT id, method, amount,",
       "       round(amount - avg(amount) OVER (PARTITION BY method), 0) AS chenh_tb",
       "FROM payments",
       "ORDER BY method, id;"
      ],
      "cap": "Đáp án 1 (cash: 0, 0; momo: 150000, -150000; transfer: -100000, 100000, 300000, -300000)"
     },
     {
      "pre": [
       "SELECT subject, name, fee_per_session,",
       "       dense_rank() OVER (PARTITION BY subject ORDER BY fee_per_session DESC) AS hang",
       "FROM classes",
       "ORDER BY subject, hang, id;"
      ],
      "cap": "Đáp án 2 (english: Tiếng Anh 10 = 1; math: Toán 12 = 1, Toán 9 = 2; physics: Vật lý 12 = 1, Vật lý 11 = 2)"
     },
     {
      "pre": [
       "SELECT class_id, session_date, topic",
       "FROM (SELECT s.*, row_number() OVER (PARTITION BY class_id",
       "                                     ORDER BY session_date DESC) AS rn",
       "      FROM sessions s WHERE status = 'done') x",
       "WHERE rn = 1",
       "ORDER BY class_id;"
      ],
      "cap": "Đáp án 3 (4 dòng: lớp 1 = 2026-11-16, lớp 2 = 11-10, lớp 3 = 11-11, lớp 4 = 11-12)"
     },
     {
      "pre": [
       "SELECT name, fee_per_session,",
       "       ntile(2) OVER (ORDER BY fee_per_session DESC, id) AS nhom",
       "FROM classes",
       "ORDER BY nhom, id;"
      ],
      "cap": "Đáp án 4 (nhóm 1: Vật lý 11, Toán 12, Vật lý 12; nhóm 2: Toán 9, Tiếng Anh 10)"
     },
     {
      "pre": [
       "SELECT method, amount, student_id",
       "FROM (SELECT p.*, row_number() OVER (PARTITION BY method",
       "                                     ORDER BY amount DESC, id) AS rn",
       "      FROM payments p) x",
       "WHERE rn <= 2",
       "ORDER BY method, rn;"
      ],
      "cap": "Đáp án 5 (6 dòng: cash 2, momo 2, transfer 2)"
     }
    ]
   }
  ],
  "quiz": [
   [
    "Window function khác hàm tổng hợp với GROUP BY ở điểm nào?",
    "Window tính trên cửa sổ các dòng liên quan nhưng giữ nguyên từng dòng chi tiết; GROUP BY gom nhiều dòng thành một",
    [
     "Window luôn nhanh hơn GROUP BY",
     "Window gom dòng mạnh hơn GROUP BY",
     "Window chỉ dùng được với kiểu số"
    ],
    "Nhờ vậy vừa thấy từng khoản thu vừa thấy tổng và tỷ trọng."
   ],
   [
    "sum(amount) OVER () khác sum(amount) OVER (PARTITION BY method) thế nào?",
    "Cái đầu cửa sổ là toàn bộ kết quả; cái sau chia cửa sổ theo từng phương thức",
    [
     "Hai cái giống hệt nhau",
     "Cái đầu báo lỗi vì OVER rỗng",
     "Cái sau gom các dòng thành một dòng"
    ],
    "PARTITION BY chia nhóm nhưng không làm mất dòng."
   ],
   [
    "Với điểm 1.2tr, 1tr, 1tr, 0.6tr, dãy rank() và dense_rank() lần lượt là gì?",
    "rank: 1, 2, 2, 4; dense_rank: 1, 2, 2, 3",
    [
     "rank: 1, 2, 3, 4; dense_rank: 1, 2, 2, 4",
     "rank: 1, 2, 2, 3; dense_rank: 1, 2, 2, 4",
     "Cả hai đều 1, 2, 2, 4"
    ],
    "rank nhảy cóc sau hạng hòa, dense_rank liền kề; row_number luôn 1, 2, 3, 4 và cần khóa phá hòa."
   ],
   [
    "Vì sao không viết WHERE rank() OVER (...) = 1 được và cách khắc phục?",
    "Window chạy sau WHERE; hãy bọc trong subquery/CTE rồi lọc ở truy vấn ngoài",
    [
     "Vì rank() chưa được hỗ trợ trong WHERE của PostgreSQL 17 nhưng có trong HAVING",
     "Vì phải đặt DISTINCT trước",
     "Vì rank() luôn trả NULL"
    ],
    "Lỗi: window functions are not allowed in WHERE."
   ],
   [
    "DISTINCT ON (student_id) cần điều kiện gì ở ORDER BY và hạn chế gì?",
    "ORDER BY phải bắt đầu bằng cột trong DISTINCT ON; chỉ lấy được top 1 mỗi nhóm và chỉ có ở PostgreSQL",
    [
     "ORDER BY phải bỏ trống; lấy được top N bất kỳ",
     "ORDER BY phải bắt đầu bằng cột bất kỳ; chạy được mọi hệ CSDL",
     "Cần thêm GROUP BY student_id"
    ],
    "Cần top 3 trở lên thì dùng ROW_NUMBER."
   ],
   [
    "Vì sao row_number cho kết quả khác nhau mỗi lần chạy và cách sửa?",
    "ORDER BY trong OVER thiếu khóa phá hòa; thêm cột duy nhất như id vào cuối ORDER BY",
    [
     "Do cache của server; chạy lại ANALYZE",
     "Do múi giờ khác nhau; đặt lại timezone",
     "Do row_number là hàm ngẫu nhiên"
    ],
    "Khi có giá trị hòa, thứ tự các dòng hòa không xác định."
   ],
   [
    "ntile(3) chia 7 dòng thành các nhóm cỡ bao nhiêu?",
    "3, 2, 2 (nhóm đầu nhận phần dư)",
    [
     "2, 2, 3",
     "3, 3, 1",
     "Báo lỗi vì 7 không chia hết cho 3"
    ],
    "ntile chia đều nhất có thể, phần dư dồn vào các nhóm đầu."
   ]
  ]
 },
 {
  "day": 3,
  "short": "Ngày 3: Window (2) LAG, frame",
  "title": "PostgreSQL GĐ2 ngày 3: LAG/LEAD, frame và lũy kế",
  "dek": "So sánh dòng trước/sau bằng lag, lead; tổng lũy kế, tăng trưởng theo tháng, trung bình trượt với ROWS BETWEEN, bẫy last_value và mệnh đề WINDOW.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "LAG và LEAD",
    "body": [
     "lag(cột, n) lấy giá trị của dòng đứng trước n dòng trong cùng phân vùng, lead lấy dòng sau. Buổi đầu của mỗi lớp không có dòng trước nên trả NULL; có thể đặt mặc định bằng tham số thứ ba: lag(x, 1, 0).",
     {
      "pre": [
       "SELECT class_id, session_date,",
       "       session_date - lag(session_date) OVER (PARTITION BY class_id",
       "                                              ORDER BY session_date) AS cach_buoi_truoc",
       "FROM sessions",
       "WHERE status = 'done'",
       "ORDER BY class_id, session_date;",
       "-- lớp 1: 2026-11-02 (null), 11-09 (7), 11-16 (7)",
       "-- lớp 2: 11-03 (null), 11-10 (7) | lớp 3: 11-04 (null), 11-11 (7)",
       "-- lớp 4: 11-05 (null), 11-12 (7)   (9 rows)"
      ],
      "cap": "Khoảng cách giữa các buổi học liên tiếp của mỗi lớp"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Báo cáo theo tháng: lũy kế và tăng trưởng",
    "body": [
     "Dùng bảng payments_big (rải trên 11 tháng của 2026). Trước hết gom theo tháng bằng CTE, sau đó áp window lên kết quả đã gom. Mệnh đề WINDOW w AS (...) khai báo cửa sổ có tên một lần để dùng lại nhiều chỗ bằng OVER w; nó đứng sau FROM/WHERE/GROUP BY, trước ORDER BY.",
     {
      "pre": [
       "WITH thang AS (",
       "    SELECT date_trunc('month', paid_at) AS thang, sum(amount) AS tong",
       "    FROM payments_big",
       "    GROUP BY 1",
       ")",
       "SELECT to_char(thang, 'YYYY-MM') AS thang, tong,",
       "       sum(tong) OVER w                           AS luy_ke,",
       "       tong - lag(tong) OVER w                    AS chenh_lech,",
       "       round(100.0 * (tong - lag(tong) OVER w) / lag(tong) OVER w, 1) AS pct",
       "FROM thang",
       "WINDOW w AS (ORDER BY thang)",
       "ORDER BY thang;"
      ],
      "cap": "Lũy kế, chênh lệch và phần trăm tăng trưởng"
     },
     {
      "pre": [
       "  thang  |    tong    |   luy_ke    | chenh_lech |  pct",
       "---------+------------+-------------+------------+--------",
       " 2026-01 | 5035300000 |  5035300000 |     (null) | (null)",
       " 2026-02 | 4666200000 |  9701500000 | -369100000 |   -7.3",
       " 2026-03 | 5302500000 | 15004000000 |  636300000 |   13.6",
       " 2026-04 | 4999500000 | 20003500000 | -303000000 |   -5.7",
       " 2026-05 | 5029800000 | 25033300000 |   30300000 |    0.6",
       " 2026-06 | 4999500000 | 30032800000 |  -30300000 |   -0.6",
       " 2026-07 | 5060100000 | 35092900000 |   60600000 |    1.2",
       " 2026-08 | 5090400000 | 40183300000 |   30300000 |    0.6",
       " 2026-09 | 4999500000 | 45182800000 |  -90900000 |   -1.8",
       " 2026-10 | 5120700000 | 50303500000 |  121200000 |    2.4",
       " 2026-11 | 4696500000 | 55000000000 | -424200000 |   -8.3"
      ],
      "cap": "Kết quả mong đợi (11 dòng)"
     },
     {
      "note": "Có ORDER BY trong cửa sổ nên sum thành tổng lũy kế từ tháng đầu đến tháng hiện tại. Mẫu số lag(...) bằng 0 sẽ chia cho 0: dùng NULLIF(lag(x) OVER w, 0).",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Frame: cửa sổ trượt, ROWS và RANGE",
    "body": [
     "Khi có ORDER BY, mỗi dòng có một frame là tập con các dòng dùng để tính. Cú pháp: ROWS BETWEEN <đầu> AND <cuối> với các mốc UNBOUNDED PRECEDING, n PRECEDING, CURRENT ROW, n FOLLOWING, UNBOUNDED FOLLOWING.",
     {
      "pre": [
       "WITH thang AS (",
       "    SELECT date_trunc('month', paid_at) AS thang, sum(amount) AS tong",
       "    FROM payments_big GROUP BY 1",
       ")",
       "SELECT to_char(thang, 'YYYY-MM') AS thang, tong,",
       "       round(avg(tong) OVER (ORDER BY thang",
       "                             ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING), 0) AS tb_3_thang",
       "FROM thang",
       "ORDER BY thang;",
       "-- 2026-01: 4850750000 | 2026-02: 5001333333 | 2026-03: 4989400000",
       "-- 2026-04: 5110600000 | 2026-05: 5009600000 | ...  (11 rows)"
      ],
      "cap": "Trung bình 3 tháng: tháng này, ngay trước, ngay sau (tháng đầu/cuối chỉ có 2 giá trị)"
     },
     "Khi có ORDER BY mà không viết frame, mặc định là RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW. RANGE coi các dòng bằng giá trị là cùng một nhóm (peer), còn ROWS đếm từng dòng; khác biệt lộ ra khi có giá trị trùng.",
     {
      "pre": [
       "SELECT v,",
       "       sum(v) OVER (ORDER BY v)                          AS mac_dinh_range,",
       "       sum(v) OVER (ORDER BY v ROWS UNBOUNDED PRECEDING) AS rows_tung_dong",
       "FROM (VALUES (1), (2), (2), (3)) AS t (v);",
       "--  v | mac_dinh_range | rows_tung_dong",
       "--  1 |              1 |              1",
       "--  2 |              5 |              3",
       "--  2 |              5 |              5",
       "--  3 |              8 |              8"
      ],
      "cap": "Hai dòng v = 2 là peer nên RANGE cộng cả hai cùng lúc"
     }
    ]
   },
   {
    "tag": "Cẩn thận",
    "title": "Bẫy của last_value và đếm lũy kế có điều kiện",
    "body": [
     "Frame mặc định dừng ở dòng hiện tại, nên last_value chỉ đổi theo từng dòng thay vì trả giá trị cuối của nhóm. Muốn lấy giá trị cuối của cả nhóm phải mở frame tới UNBOUNDED FOLLOWING.",
     {
      "pre": [
       "SELECT session_date,",
       "       left(topic, 14) AS chu_de,",
       "       left(first_value(topic) OVER w, 14) AS dau_tien,",
       "       left(last_value(topic) OVER w, 14) AS cuoi_sai,",
       "       left(last_value(topic) OVER (PARTITION BY class_id ORDER BY session_date",
       "            ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING), 14) AS cuoi_dung",
       "FROM sessions",
       "WHERE class_id = 1 AND status = 'done'",
       "WINDOW w AS (PARTITION BY class_id ORDER BY session_date)",
       "ORDER BY session_date;"
      ],
      "cap": "cuoi_sai theo từng dòng, cuoi_dung luôn là \"Hàm số y = ax^...\""
     },
     "FILTER (WHERE ...) dùng được cả với hàm tổng hợp chạy dạng window, ví dụ đếm lũy kế số buổi có mặt của từng học sinh:",
     {
      "pre": [
       "SELECT a.student_id, se.session_date, a.present,",
       "       count(*) FILTER (WHERE a.present) OVER (",
       "           PARTITION BY a.student_id ORDER BY se.session_date",
       "       ) AS so_buoi_co_mat_luy_ke",
       "FROM attendance a",
       "JOIN sessions se ON se.id = a.session_id",
       "WHERE a.student_id IN (3, 4)",
       "ORDER BY a.student_id, se.session_date;"
      ],
      "cap": "HS 3: 1, 2, 3, 4; HS 4: 1, 1 (buổi vắng không cộng)"
     }
    ]
   },
   {
    "tag": "Lỗi thường gặp",
    "title": "Bảng xử lý lỗi ngày 3",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "lag/lead trả NULL ở dòng đầu/cuối",
        "Không có dòng trước/sau",
        "Bình thường; dùng tham số mặc định lag(x, 1, 0) hoặc COALESCE"
       ],
       [
        "Tổng lũy kế ra cùng một số cho các dòng trùng ngày",
        "Frame mặc định là RANGE, các dòng bằng nhau là peer",
        "Viết ROWS UNBOUNDED PRECEDING hoặc thêm khóa duy nhất"
       ],
       [
        "last_value không ra giá trị cuối nhóm",
        "Frame mặc định dừng ở dòng hiện tại",
        "ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING"
       ],
       [
        "ERROR: window \"w\" does not exist",
        "Gõ sai tên hoặc đặt WINDOW sai chỗ",
        "WINDOW đứng sau GROUP BY/HAVING, trước ORDER BY"
       ],
       [
        "Chia cho 0 khi tính phần trăm tăng trưởng",
        "Giá trị tháng trước bằng 0",
        "Dùng NULLIF(lag(x) OVER w, 0) ở mẫu số"
       ],
       [
        "Kết quả window sai khi gom nhóm chưa đúng",
        "Áp window lên dữ liệu chưa gom",
        "Gom bằng CTE trước, rồi mới áp window"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 3)",
    "body": [
     "Tự làm trong psql trước khi xem đáp án:",
     {
      "ul": [
       "Với mỗi khoản thu của từng học sinh (theo thời gian), hiển thị số tiền và số tiền lần đóng trước của chính học sinh đó.",
       "Tính tổng thu lũy kế theo ngày (toàn bộ payments, sắp theo thời gian, chỉ dùng ROWS).",
       "Với mỗi lớp, hiện từng buổi done kèm tên buổi kế tiếp (lead).",
       "Từ payments_big, tính phần trăm đóng góp của mỗi phương thức thanh toán vào tổng của từng tháng (lấy tháng 2026-01)."
      ]
     },
     {
      "pre": [
       "SELECT student_id, paid_at::date AS ngay, amount,",
       "       lag(amount) OVER (PARTITION BY student_id ORDER BY paid_at) AS lan_truoc",
       "FROM payments",
       "ORDER BY student_id, paid_at;"
      ],
      "cap": "Đáp án 1 (HS 1: lan_truoc null rồi 800000.00 cho khoản 200000.00)"
     },
     {
      "pre": [
       "SELECT paid_at::date AS ngay, amount,",
       "       sum(amount) OVER (ORDER BY paid_at, id",
       "                         ROWS UNBOUNDED PRECEDING) AS luy_ke",
       "FROM payments",
       "ORDER BY paid_at, id;"
      ],
      "cap": "Đáp án 2 (lũy kế cuối cùng = 5380000.00)"
     },
     {
      "pre": [
       "SELECT class_id, session_date,",
       "       left(topic, 20) AS chu_de,",
       "       left(lead(topic) OVER (PARTITION BY class_id ORDER BY session_date), 20) AS ke_tiep",
       "FROM sessions",
       "WHERE status = 'done'",
       "ORDER BY class_id, session_date;"
      ],
      "cap": "Đáp án 3 (9 dòng; buổi cuối mỗi lớp có ke_tiep = null)"
     },
     {
      "pre": [
       "SELECT to_char(thang, 'YYYY-MM') AS thang, method, tong,",
       "       round(100.0 * tong / sum(tong) OVER (PARTITION BY thang), 1) AS pct",
       "FROM (SELECT date_trunc('month', paid_at) AS thang, method, sum(amount) AS tong",
       "      FROM payments_big GROUP BY 1, 2) t",
       "WHERE thang = '2026-01-01'",
       "ORDER BY method;"
      ],
      "cap": "Đáp án 4 (2026-01: cash 33.7, momo 33.1, transfer 33.1)"
     }
    ]
   }
  ],
  "quiz": [
   [
    "lag(x) và lead(x) lấy giá trị nào, và dòng đầu/cuối cho kết quả gì?",
    "lag lấy dòng trước, lead lấy dòng sau trong cùng phân vùng; dòng không có hàng xóm trả NULL",
    [
     "lag lấy dòng sau, lead lấy dòng trước; dòng đầu trả 0",
     "Cả hai đều lấy giá trị lớn nhất của phân vùng",
     "Báo lỗi nếu dòng không có hàng xóm"
    ],
    "Có thể đặt giá trị mặc định bằng tham số thứ ba hoặc COALESCE."
   ],
   [
    "Tính phần trăm tăng trưởng theo tháng bằng lag, nên phòng lỗi nào?",
    "Chia cho 0 khi tháng trước bằng 0: dùng NULLIF(lag(x) OVER w, 0) ở mẫu số",
    [
     "Lỗi tràn số vì tổng quá lớn",
     "Lỗi thiếu GROUP BY",
     "Không có lỗi nào xảy ra"
    ],
    "Tháng đầu không có tháng trước nên pct cũng là NULL."
   ],
   [
    "Mệnh đề WINDOW w AS (ORDER BY thang) có lợi gì và đặt ở đâu?",
    "Khai báo cửa sổ có tên một lần, dùng lại bằng OVER w; đặt sau GROUP BY/HAVING, trước ORDER BY",
    [
     "Tăng tốc truy vấn gấp đôi; đặt cuối câu sau LIMIT",
     "Bắt buộc phải có cho mọi window function; đặt ngay sau SELECT",
     "Tạo bảng tạm lưu cửa sổ; đặt sau FROM"
    ],
    "Sai tên hoặc sai chỗ sẽ báo window \"w\" does not exist."
   ],
   [
    "Frame mặc định khi có ORDER BY là gì và hệ quả?",
    "RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW; các dòng bằng giá trị là peer nên lũy kế ra cùng số",
    [
     "ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING",
     "ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING",
     "Không có frame, luôn dùng toàn bộ phân vùng"
    ],
    "Với (1, 2, 2, 3): RANGE ra 1, 5, 5, 8; ROWS ra 1, 3, 5, 8."
   ],
   [
    "Vì sao last_value(x) OVER w thường không ra giá trị cuối nhóm và cách sửa?",
    "Frame mặc định dừng ở dòng hiện tại; mở frame bằng ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING",
    [
     "last_value có lỗi trong PostgreSQL 17; dùng max",
     "Vì thiếu PARTITION BY; thêm DISTINCT",
     "Vì cần ORDER BY DESC; không cần đổi frame"
    ],
    "Cột cuoi_sai chỉ đổi theo từng dòng, cuoi_dung luôn là giá trị cuối nhóm."
   ],
   [
    "ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING cho trung bình trượt tính trên mấy dòng?",
    "Dòng hiện tại cộng dòng ngay trước và ngay sau; tháng đầu và cuối chỉ có 2 giá trị",
    [
     "Luôn đúng 3 dòng, thiếu thì báo lỗi",
     "Chỉ dòng hiện tại",
     "Toàn bộ phân vùng"
    ],
    "Ví dụ tb_3_thang của 2026-01 chỉ trung bình 2 tháng."
   ],
   [
    "FILTER (WHERE ...) dùng với window thế nào?",
    "count(*) FILTER (WHERE present) OVER (...) chỉ đếm các dòng thỏa điều kiện trong cửa sổ, ví dụ lũy kế số buổi có mặt",
    [
     "FILTER chỉ dùng với GROUP BY, không dùng với OVER",
     "FILTER loại dòng khỏi kết quả cuối",
     "FILTER thay thế ORDER BY trong OVER"
    ],
    "FILTER dùng được cả với hàm tổng hợp chạy dạng window."
   ]
  ]
 },
 {
  "day": 4,
  "short": "Ngày 4: UPSERT, MERGE, CSV",
  "title": "PostgreSQL GĐ2 ngày 4: UPSERT, MERGE, CTE sửa dữ liệu và nhập CSV",
  "dek": "INSERT ... ON CONFLICT với EXCLUDED và mẹo xmax = 0, MERGE (PG 15+), CTE sửa dữ liệu để di chuyển dòng, nhập CSV qua bảng staging bằng \\copy.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "INSERT ... ON CONFLICT",
    "body": [
     "UPSERT = UPDATE + INSERT: dòng chưa có thì thêm, đã có (trùng khóa) thì xử lý theo ý bạn. Điều kiện \"trùng\" là một ràng buộc UNIQUE hoặc khóa chính, ví dụ student_code.",
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO students (student_code, full_name, grade, school)",
       "VALUES ('HS2026009', 'Ngô Phương Thảo', 9, 'THCS Cầu Giấy (cơ sở 2)'),",
       "       ('HS2026020', 'Lý Hoàng Yến',   11, 'THPT Kim Liên')",
       "ON CONFLICT (student_code) DO UPDATE",
       "    SET school = EXCLUDED.school,",
       "        grade = EXCLUDED.grade",
       "RETURNING student_code, school, (xmax = 0) AS la_dong_moi;",
       "ROLLBACK;",
       "-- HS2026009 | THCS Cầu Giấy (cơ sở 2) | f",
       "-- HS2026020 | THPT Kim Liên           | t     (INSERT 0 2)"
      ],
      "cap": "DO UPDATE: dùng BEGIN ... ROLLBACK để giữ nguyên dữ liệu mẫu"
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "ON CONFLICT (student_code)",
        "Chỉ rõ ràng buộc UNIQUE dùng để phát hiện trùng"
       ],
       [
        "DO UPDATE SET school = EXCLUDED.school",
        "EXCLUDED là bảng giả chứa giá trị đang định chèn; tên bảng thật là dòng hiện có"
       ],
       [
        "(xmax = 0) AS la_dong_moi",
        "xmax bằng 0 nghĩa là dòng vừa chèn mới; khác 0 là dòng cũ vừa được cập nhật"
       ]
      ]
     },
     "DO NOTHING bỏ qua lặng lẽ dòng trùng, chỉ dòng mới được trả về qua RETURNING; phù hợp khi chạy lại script nhập liệu (idempotent).",
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO students (student_code, full_name, grade)",
       "VALUES ('HS2026001', 'Trùng mã', 9), ('HS2026021', 'Phạm Gia Hân', 10)",
       "ON CONFLICT (student_code) DO NOTHING",
       "RETURNING student_code, full_name;",
       "ROLLBACK;"
      ],
      "cap": "DO NOTHING: chỉ HS2026021 được trả về (INSERT 0 1)"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "UPSERT cộng dồn và ghi đè",
    "body": [
     "Mẫu hay dùng: bảng thống kê theo ngày, mỗi lần có dữ liệu mới thì cộng dồn mà không cần kiểm tra tồn tại trước.",
     {
      "pre": [
       "CREATE TABLE daily_stats (",
       "    stat_date     date PRIMARY KEY,",
       "    sessions_done integer       NOT NULL DEFAULT 0,",
       "    revenue       numeric(12,2) NOT NULL DEFAULT 0",
       ");"
      ],
      "cap": "Tạo bảng daily_stats"
     },
     {
      "pre": [
       "INSERT INTO daily_stats (stat_date, sessions_done, revenue)",
       "VALUES ('2026-11-02', 1, 200000)",
       "ON CONFLICT (stat_date) DO UPDATE",
       "    SET sessions_done = daily_stats.sessions_done + EXCLUDED.sessions_done,",
       "        revenue       = daily_stats.revenue + EXCLUDED.revenue;",
       "INSERT INTO daily_stats (stat_date, sessions_done, revenue)",
       "VALUES ('2026-11-02', 1, 150000)",
       "ON CONFLICT (stat_date) DO UPDATE",
       "    SET sessions_done = daily_stats.sessions_done + EXCLUDED.sessions_done,",
       "        revenue       = daily_stats.revenue + EXCLUDED.revenue;",
       "SELECT * FROM daily_stats;",
       "-- 2026-11-02 | 2 | 350000.00"
      ],
      "cap": "Chạy hai lần: lần 1 chèn mới, lần 2 cộng dồn"
     },
     "Phép cộng nằm trong một câu lệnh nên an toàn khi nhiều kết nối ghi cùng lúc (không bị mất cập nhật). Khi muốn dựng lại số liệu từ nguồn gốc thì ghi đè bằng EXCLUDED để chạy lại bao nhiêu lần cũng ra cùng kết quả:",
     {
      "pre": [
       "INSERT INTO daily_stats (stat_date, sessions_done, revenue)",
       "SELECT s.session_date, count(*), sum(c.fee_per_session)",
       "FROM sessions s JOIN classes c ON c.id = s.class_id",
       "WHERE s.status = 'done'",
       "GROUP BY s.session_date",
       "ON CONFLICT (stat_date) DO UPDATE",
       "    SET sessions_done = EXCLUDED.sessions_done, revenue = EXCLUDED.revenue;"
      ],
      "cap": "Ghi đè từ nguồn (INSERT 0 9; mỗi ngày 1 buổi, từ 2026-11-02 đến 2026-11-16)"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "MERGE (PostgreSQL 15 trở lên)",
    "body": [
     "MERGE là chuẩn SQL cho bài toán \"đồng bộ bảng đích theo bảng nguồn\", xử lý cả ba tình huống (khớp, không khớp ở đích, không khớp ở nguồn) trong một câu. Ví dụ cập nhật học phí từ danh sách thay đổi:",
     {
      "pre": [
       "BEGIN;",
       "CREATE TEMP TABLE fee_update (class_id integer, new_fee numeric(12,2));",
       "INSERT INTO fee_update VALUES (1, 220000), (3, 300000), (99, 100000);",
       "MERGE INTO classes c",
       "USING fee_update f ON c.id = f.class_id",
       "WHEN MATCHED AND c.fee_per_session <> f.new_fee THEN",
       "    UPDATE SET fee_per_session = f.new_fee",
       "WHEN NOT MATCHED THEN",
       "    DO NOTHING;",
       "SELECT id, fee_per_session FROM classes ORDER BY id;",
       "ROLLBACK;"
      ],
      "cap": "MERGE 1: chỉ lớp 1 đổi 200000 thành 220000; lớp 3 giữ nguyên nên bỏ qua; lớp 99 không có ở đích"
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "MERGE INTO classes c USING fee_update f ON ...",
        "Bảng đích, bảng nguồn và điều kiện ghép dòng"
       ],
       [
        "WHEN MATCHED AND ... THEN UPDATE",
        "Dòng khớp và có thay đổi thì cập nhật"
       ],
       [
        "WHEN NOT MATCHED THEN DO NOTHING",
        "Dòng nguồn không có ở đích thì bỏ qua; có thể đổi thành INSERT để thêm mới"
       ]
      ]
     },
     {
      "note": "MERGE ... RETURNING chỉ có từ PostgreSQL 17. Với ca đơn giản (một khóa duy nhất), INSERT ... ON CONFLICT thường gọn và nhanh hơn; MERGE mạnh hơn khi cần điều kiện phức tạp hoặc cả DELETE.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "CTE sửa dữ liệu: di chuyển dòng trong một lệnh",
    "body": [
     "DELETE ... RETURNING có thể là CTE, và dòng bị xóa chuyển thẳng sang INSERT trong cùng câu: nguyên tử, không sợ mất dòng giữa chừng. Ví dụ lưu trữ (archive) các buổi học bị hủy:",
     {
      "pre": [
       "CREATE TABLE sessions_archive (LIKE sessions INCLUDING DEFAULTS);",
       "",
       "BEGIN;",
       "WITH moved AS (",
       "    DELETE FROM sessions WHERE status = 'cancelled' RETURNING *",
       ")",
       "INSERT INTO sessions_archive SELECT * FROM moved;",
       "SELECT (SELECT count(*) FROM sessions_archive) AS trong_archive,",
       "       (SELECT count(*) FROM sessions WHERE status = 'cancelled') AS con_trong_sessions;",
       "ROLLBACK;",
       "-- trong_archive = 1 | con_trong_sessions = 0"
      ],
      "cap": "Tạo bảng archive rồi di chuyển (trong rollback)"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Nhập CSV qua bảng staging",
    "body": [
     "Quy trình chuẩn: (1) nạp thô vào bảng staging không ràng buộc, (2) kiểm tra/làm sạch, (3) INSERT ... SELECT ... ON CONFLICT vào bảng thật. Dòng grade = 'abc' là dữ liệu bẩn nên cột staging phải là text.",
     {
      "pre": [
       "CREATE TABLE students_import (",
       "    student_code text, full_name text, grade text, school text",
       ");",
       "",
       "-- students_new.csv:",
       "student_code,full_name,grade,school",
       "HS2026030,Trịnh Minh Khôi,10,THPT Chu Văn An",
       "HS2026001,Nguyễn Minh Anh,9,THCS Cầu Giấy (cơ sở 2)",
       "HS2026031,Đào Thu Trang,abc,THPT Đống Đa"
      ],
      "cap": "Bảng staging và file CSV ~/postgres-learning/students_new.csv"
     },
     "psql chạy trong container nên đẩy file từ máy bạn qua stdin bằng \\copy ... FROM STDIN thay vì dùng đường dẫn. Dùng -i (không -t) để nhận stdin; fish chuyển hướng nội dung file vào stdin của lệnh.",
     {
      "pre": [
       "cd ~/postgres-learning",
       "docker exec -i pg-edutrack psql -U duongpd -d edutrack \\",
       "  -c \"\\copy students_import FROM STDIN WITH (FORMAT csv, HEADER true)\" < students_new.csv"
      ],
      "cap": "Kết quả: COPY 3"
     },
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO students (student_code, full_name, grade, school)",
       "SELECT student_code, full_name, grade::smallint, school",
       "FROM students_import",
       "WHERE grade ~ '^[0-9]{1,2}$'",
       "ON CONFLICT (student_code) DO UPDATE",
       "    SET school = EXCLUDED.school",
       "RETURNING student_code, school, (xmax = 0) AS la_dong_moi;",
       "ROLLBACK;",
       "-- HS2026030 | THPT Chu Văn An         | t  (mới)",
       "-- HS2026001 | THCS Cầu Giấy (cơ sở 2) | f  (cập nhật)   INSERT 0 2",
       "",
       "TRUNCATE students_import;"
      ],
      "cap": "Làm sạch và nạp bảng thật, chỉ nhận dòng hợp lệ (~ là toán tử khớp biểu thức chính quy)"
     },
     {
      "note": "COPY thẳng vào bảng thật sẽ dừng hẳn khi gặp dòng lỗi (invalid input syntax for type smallint: \"abc\"); đó là lý do cần bảng staging kiểu text.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Lỗi thường gặp",
    "title": "Bảng xử lý lỗi ngày 4",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: there is no unique or exclusion constraint matching the ON CONFLICT specification",
        "Cột trong ON CONFLICT (...) không có UNIQUE/PK",
        "Thêm ràng buộc UNIQUE cho đúng các cột đó"
       ],
       [
        "ERROR: ON CONFLICT DO UPDATE command cannot affect row a second time",
        "Một câu INSERT chứa hai dòng trùng khóa",
        "Khử trùng nguồn trước (DISTINCT ON)"
       ],
       [
        "ERROR: column reference \"school\" is ambiguous (trong DO UPDATE)",
        "Không phân biệt dòng cũ và EXCLUDED",
        "Viết rõ students.school và EXCLUDED.school"
       ],
       [
        "ERROR: syntax error at or near \"MERGE\"",
        "Server dưới PostgreSQL 15",
        "Dùng ON CONFLICT, hoặc nâng cấp"
       ],
       [
        "\\copy: No such file or directory",
        "Đường dẫn file là đường dẫn trong container",
        "Dùng stdin: ... FROM STDIN ... < file.csv"
       ],
       [
        "ERROR: invalid input syntax for type smallint: \"abc\"",
        "COPY thẳng vào bảng có kiểu số gặp dữ liệu bẩn",
        "Nạp vào staging kiểu text trước"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 4)",
    "body": [
     "Tự làm trong psql trước khi xem đáp án:",
     {
      "ul": [
       "Viết UPSERT thêm gia sư mới ('Hoàng Minh Tú', 'tu.hoang@haiphan.org', '0903333444'); trùng email thì cập nhật phone. Chạy hai lần trong transaction rồi rollback, kiểm tra bằng RETURNING.",
       "Dùng CTE sửa dữ liệu: xóa phiếu thu momo của học sinh 1 và đưa vào bảng tạm removed trong cùng câu; đếm số dòng đã chuyển (transaction + rollback).",
       "Viết MERGE đồng bộ daily_stats: nguồn là số buổi done theo ngày từ sessions; khớp thì cập nhật sessions_done, chưa có thì chèn mới (thử trong rollback)."
      ]
     },
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO tutors (full_name, email, phone)",
       "VALUES ('Hoàng Minh Tú', 'tu.hoang@haiphan.org', '0903333444')",
       "ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone",
       "RETURNING email, phone, (xmax = 0) AS moi;",
       "INSERT INTO tutors (full_name, email, phone)",
       "VALUES ('Hoàng Minh Tú', 'tu.hoang@haiphan.org', '0909999888')",
       "ON CONFLICT (email) DO UPDATE SET phone = EXCLUDED.phone",
       "RETURNING email, phone, (xmax = 0) AS moi;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án 1 (lần 1: moi = t, phone 0903333444; lần 2: moi = f, phone 0909999888)"
     },
     {
      "pre": [
       "BEGIN;",
       "CREATE TEMP TABLE removed (LIKE payments INCLUDING DEFAULTS);",
       "WITH d AS (DELETE FROM payments WHERE student_id = 1 AND method = 'momo' RETURNING *)",
       "INSERT INTO removed SELECT * FROM d;",
       "SELECT count(*) AS so_dong_chuyen FROM removed;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án 2 (so_dong_chuyen = 1)"
     },
     {
      "pre": [
       "BEGIN;",
       "MERGE INTO daily_stats d",
       "USING (SELECT session_date AS ngay, count(*) AS n",
       "       FROM sessions WHERE status = 'done' GROUP BY 1) s",
       "ON d.stat_date = s.ngay",
       "WHEN MATCHED THEN UPDATE SET sessions_done = s.n",
       "WHEN NOT MATCHED THEN INSERT (stat_date, sessions_done) VALUES (s.ngay, s.n);",
       "SELECT count(*) AS so_ngay FROM daily_stats;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án 3 (MERGE 9; so_ngay = 9)"
     }
    ]
   }
  ],
  "quiz": [
   [
    "EXCLUDED trong ON CONFLICT DO UPDATE là gì?",
    "Bảng giả chứa giá trị đang định chèn; tên bảng thật chỉ dòng hiện có",
    [
     "Danh sách các dòng bị xóa",
     "Tên của ràng buộc UNIQUE bị vi phạm",
     "Bảng tạm chứa dòng đã bị rollback"
    ],
    "Ví dụ SET school = EXCLUDED.school."
   ],
   [
    "Làm sao phân biệt dòng mới chèn với dòng vừa cập nhật khi UPSERT?",
    "RETURNING (xmax = 0): true là dòng mới, false là dòng cũ được cập nhật",
    [
     "RETURNING ctid = 0",
     "Dùng COUNT(*) trước và sau",
     "Không thể phân biệt trong PostgreSQL"
    ],
    "xmax bằng 0 nghĩa là dòng vừa được chèn."
   ],
   [
    "DO NOTHING khác DO UPDATE thế nào, và lợi ích?",
    "DO NOTHING bỏ qua lặng lẽ dòng trùng, RETURNING chỉ trả dòng mới; giúp script nhập liệu chạy lại được (idempotent)",
    [
     "DO NOTHING báo lỗi dừng cả câu lệnh",
     "DO NOTHING xóa dòng cũ",
     "DO NOTHING chỉ dùng được với MERGE"
    ],
    "DO UPDATE xử lý dòng trùng bằng cách cập nhật."
   ],
   [
    "Vì sao bộ đếm cộng dồn bằng UPSERT an toàn khi nhiều kết nối ghi đồng thời?",
    "Phép cộng daily_stats.x + EXCLUDED.x nằm trong một câu lệnh nên không bị mất cập nhật",
    [
     "Vì PostgreSQL tự khóa toàn bảng",
     "Vì mỗi kết nối có bản sao riêng của bảng",
     "Không an toàn; luôn phải SELECT trước rồi UPDATE"
    ],
    "Khác với việc đọc rồi ghi ở hai câu lệnh riêng."
   ],
   [
    "Khi nào dùng MERGE thay cho INSERT ... ON CONFLICT, và yêu cầu phiên bản?",
    "MERGE (PostgreSQL 15+) khi cần điều kiện phức tạp hoặc cả DELETE; ca một khóa duy nhất thì ON CONFLICT gọn và nhanh hơn",
    [
     "MERGE có từ PostgreSQL 9; luôn nhanh hơn ON CONFLICT",
     "MERGE chỉ chèn, không cập nhật được",
     "MERGE chỉ chạy được trong CTE"
    ],
    "MERGE ... RETURNING chỉ có từ PostgreSQL 17."
   ],
   [
    "Lợi ích của CTE sửa dữ liệu WITH moved AS (DELETE ... RETURNING *) INSERT ... SELECT * FROM moved?",
    "Di chuyển dòng giữa bảng trong một câu lệnh nguyên tử, không sợ mất dòng giữa chừng",
    [
     "Nhanh hơn vì bỏ qua WAL",
     "Tự động nhân bản dòng sang mọi bảng",
     "Chỉ xóa dòng chứ không chèn"
    ],
    "WITH chứa lệnh sửa dữ liệu phải ở cấp cao nhất của câu lệnh."
   ],
   [
    "Vì sao nhập CSV nên qua bảng staging thay vì COPY thẳng vào bảng thật?",
    "COPY dừng hẳn khi gặp dòng bẩn; staging kiểu text nạp thô, rồi lọc dòng hợp lệ và UPSERT vào bảng thật",
    [
     "COPY không hỗ trợ CSV",
     "Staging nhanh hơn gấp 100 lần",
     "Bảng thật không cho phép COPY"
    ],
    "Ví dụ dòng grade = abc làm COPY lỗi invalid input syntax for type smallint."
   ]
  ]
 },
 {
  "day": 5,
  "short": "Ngày 5: JSONB, array, EXCLUDE",
  "title": "PostgreSQL GĐ2 ngày 5: JSONB, array, range và ràng buộc EXCLUDE",
  "dek": "Lưu và truy vấn jsonb, cột mảng text[], kiểu khoảng tsrange với cột sinh tự động, và chặn trùng lịch bằng EXCLUDE USING gist.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "JSONB: lưu và truy cập giá trị",
    "body": [
     "jsonb lưu JSON dạng nhị phân, truy vấn được và đánh index được (Giai đoạn 3). Hợp để lưu thông tin phụ, thay đổi cấu trúc thường xuyên (hồ sơ, cấu hình). Thêm cột profile và tags vào bảng students rồi nạp dữ liệu cho HS 1, 3, 6:",
     {
      "pre": [
       "ALTER TABLE students",
       "    ADD COLUMN profile jsonb NOT NULL DEFAULT '{}'::jsonb,",
       "    ADD COLUMN tags    text[] NOT NULL DEFAULT '{}';",
       "",
       "UPDATE students SET",
       "  profile = '{\"goal\": \"Thi vào lớp 10 chuyên\", \"zalo\": \"0912345601\",",
       "              \"contacts\": {\"mother\": \"Lan\", \"father\": \"Hùng\"}}',",
       "  tags    = ARRAY['toan', 'can-kem']",
       "WHERE id = 1;",
       "UPDATE students SET",
       "  profile = '{\"goal\": \"Tăng điểm Vật lý\", \"contacts\": {\"mother\": \"Hoa\"}}',",
       "  tags    = ARRAY['ly']",
       "WHERE id = 3;",
       "UPDATE students SET",
       "  profile = '{\"goal\": \"Luyện thi đại học khối A\", \"zalo\": \"0912345606\"}',",
       "  tags    = ARRAY['toan', 'ly', 'thi-dai-hoc']",
       "WHERE id = 6;"
      ],
      "cap": "Thêm cột và cập nhật dữ liệu mẫu"
     },
     {
      "pre": [
       "SELECT id, full_name,",
       "       profile ->> 'goal'                  AS muc_tieu,",
       "       profile -> 'contacts' ->> 'mother'  AS me,",
       "       profile #>> '{contacts,father}'     AS bo",
       "FROM students",
       "WHERE profile <> '{}'",
       "ORDER BY id;"
      ],
      "cap": "Truy cập giá trị (3 dòng: HS 1 mẹ Lan bố Hùng; HS 3 mẹ Hoa; HS 6 không có)"
     },
     {
      "tbl": [
       [
        "Toán tử",
        "Ý nghĩa",
        "Kiểu trả về"
       ],
       [
        "-> 'khóa'",
        "Lấy giá trị theo khóa (hoặc -> 0 cho phần tử mảng)",
        "jsonb"
       ],
       [
        "->> 'khóa'",
        "Như trên nhưng trả về text",
        "text"
       ],
       [
        "#>> '{a,b}'",
        "Lấy theo đường dẫn lồng nhau, trả text",
        "text"
       ],
       [
        "@>",
        "Bên trái chứa bên phải",
        "boolean"
       ],
       [
        "? 'khóa'",
        "Có khóa cấp cao nhất này không",
        "boolean"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "JSONB: lọc, cập nhật một phần, dựng JSON",
    "body": [
     {
      "pre": [
       "SELECT id, full_name",
       "FROM students",
       "WHERE profile @> '{\"contacts\": {\"mother\": \"Lan\"}}'",
       "   OR profile ? 'zalo'",
       "ORDER BY id;"
      ],
      "cap": "Lọc bằng chứa (@>) và có khóa (?): ra HS 1 và HS 6"
     },
     "jsonb_set(đối_tượng, đường_dẫn, giá_trị_jsonb) thay đúng một phần mà không ghi lại cả đối tượng:",
     {
      "pre": [
       "BEGIN;",
       "UPDATE students",
       "SET profile = jsonb_set(profile, '{contacts,mother}', '\"Lan Anh\"')",
       "WHERE id = 1",
       "RETURNING profile -> 'contacts' AS contacts;",
       "ROLLBACK;"
      ],
      "cap": "Kết quả: {\"father\": \"Hùng\", \"mother\": \"Lan Anh\"}"
     },
     "Chiều ngược lại, dựng JSON ngay trong SQL để trả thẳng cho API:",
     {
      "pre": [
       "SELECT jsonb_build_object(",
       "         'id', s.id,",
       "         'ten', s.full_name,",
       "         'lop', (SELECT jsonb_agg(c.name ORDER BY c.id)",
       "                 FROM enrollments e JOIN classes c ON c.id = e.class_id",
       "                 WHERE e.student_id = s.id)",
       "       ) AS ket_qua",
       "FROM students s",
       "WHERE s.id IN (1, 3)",
       "ORDER BY s.id;"
      ],
      "cap": "HS 1: {\"id\": 1, \"lop\": [\"Toán 9 - Nhóm A\"], \"ten\": \"Nguyễn Minh Anh\"}; HS 3 có 2 lớp"
     },
     {
      "note": "JSONB rất tiện nhưng không thay cho cột thường. Dữ liệu cần ràng buộc, khóa ngoại, JOIN, thống kê thường xuyên thì làm cột/bảng riêng; chỉ dùng JSONB cho phần thật sự linh hoạt, ít JOIN (profile.goal ở đây chỉ để hiển thị).",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Array: ANY, @>, unnest, array_agg",
    "body": [
     {
      "pre": [
       "SELECT id, full_name, tags, cardinality(tags) AS so_tag",
       "FROM students",
       "WHERE 'toan' = ANY (tags)",
       "ORDER BY id;"
      ],
      "cap": "Học sinh có tag toan: HS 1 {toan,can-kem} so_tag 2; HS 6 {toan,ly,thi-dai-hoc} so_tag 3"
     },
     {
      "pre": [
       "SELECT id, full_name",
       "FROM students",
       "WHERE tags @> ARRAY['toan', 'ly']",
       "ORDER BY id;"
      ],
      "cap": "Chứa cả hai tag: chỉ HS 6"
     },
     {
      "pre": [
       "SELECT t AS tag, count(*) AS so_hs, array_agg(id ORDER BY id) AS cac_hs",
       "FROM students, unnest(tags) AS t",
       "GROUP BY t",
       "ORDER BY t;"
      ],
      "cap": "Thống kê tag: can-kem {1}, ly {3,6}, thi-dai-hoc {6}, toan {1,6}"
     },
     {
      "tbl": [
       [
        "Biểu thức",
        "Ý nghĩa"
       ],
       [
        "'toan' = ANY (tags)",
        "Có phần tử nào của mảng bằng 'toan' không"
       ],
       [
        "tags @> ARRAY['toan', 'ly']",
        "Mảng bên trái chứa tất cả phần tử bên phải"
       ],
       [
        "unnest(tags)",
        "Tách mảng thành nhiều dòng, mỗi phần tử một dòng"
       ],
       [
        "array_agg(id ORDER BY id)",
        "Gom nhiều dòng ngược lại thành một mảng"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Range và cột sinh tự động",
    "body": [
     "Kiểu range biểu diễn một khoảng giá trị (int4range, daterange, tsrange, tstzrange). Mỗi buổi học là khoảng từ giờ bắt đầu đến giờ kết thúc; thêm cột sinh tự động period để luôn đồng bộ với các cột có sẵn.",
     {
      "pre": [
       "ALTER TABLE sessions ADD COLUMN period tsrange GENERATED ALWAYS AS (",
       "    tsrange(session_date + start_time,",
       "            session_date + start_time + duration_minutes * interval '1 minute')",
       ") STORED;",
       "",
       "SELECT id, class_id, period FROM sessions WHERE class_id = 1 ORDER BY id;",
       "-- 1  | 1 | [\"2026-11-02 19:00:00\",\"2026-11-02 20:30:00\")",
       "-- 2  | 1 | [\"2026-11-09 19:00:00\",\"2026-11-09 20:30:00\")",
       "-- 3  | 1 | [\"2026-11-16 19:00:00\",\"2026-11-16 20:30:00\")",
       "-- 11 | 1 | [\"2026-12-07 19:00:00\",\"2026-12-07 20:30:00\")"
      ],
      "cap": "Cột GENERATED ... STORED"
     },
     "Dấu [ ) nghĩa là đóng ở đầu, mở ở cuối: gồm giờ bắt đầu, không gồm giờ kết thúc, nên hai buổi liền kề (kết thúc 20:30, bắt đầu 20:30) không bị coi là trùng. Toán tử @> kiểm tra khoảng chứa một giá trị (hoặc khoảng khác); && kiểm tra hai khoảng chồng lấn.",
     {
      "pre": [
       "SELECT id, class_id, period",
       "FROM sessions",
       "WHERE period @> timestamp '2026-11-03 20:00';"
      ],
      "cap": "Buổi nào đang diễn ra lúc 20:00 ngày 2026-11-03: ra id 4, lớp 2"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "EXCLUDE: chặn trùng lịch",
    "body": [
     "UNIQUE chỉ chặn hai giá trị bằng nhau. Với khoảng thời gian cần chặn hai khoảng chồng lấn, đó là việc của EXCLUDE. Nó cần extension btree_gist để dùng = cùng && trong một index.",
     {
      "pre": [
       "CREATE EXTENSION IF NOT EXISTS btree_gist;",
       "ALTER TABLE sessions ADD CONSTRAINT sessions_no_overlap",
       "    EXCLUDE USING gist (class_id WITH =, period WITH &&)",
       "    WHERE (status <> 'cancelled');"
      ],
      "cap": "Ràng buộc chống trùng giờ trong cùng lớp"
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "EXCLUDE USING gist",
        "Ràng buộc loại trừ, thực thi bằng index GiST"
       ],
       [
        "class_id WITH =",
        "Chỉ so sánh các buổi cùng lớp"
       ],
       [
        "period WITH &&",
        "Trong cùng lớp, hai buổi không được chồng lấn thời gian"
       ],
       [
        "WHERE (status <> 'cancelled')",
        "Buổi đã hủy không tính, nên có thể xếp lại giờ đó"
       ]
      ]
     },
     {
      "pre": [
       "INSERT INTO sessions (class_id, session_date, start_time, duration_minutes, topic)",
       "VALUES (1, '2026-11-02', '19:30', 60, 'Buổi trùng giờ');",
       "-- ERROR: conflicting key value violates exclusion constraint \"sessions_no_overlap\"",
       "-- DETAIL: Key (class_id, period)=(1, [\"2026-11-02 19:30:00\",\"2026-11-02 20:30:00\")) conflicts",
       "--     with existing key (class_id, period)=(1, [\"2026-11-02 19:00:00\",\"2026-11-02 20:30:00\"))."
      ],
      "cap": "Thử chèn buổi trùng giờ: database từ chối"
     },
     "Ràng buộc này đúng ngay cả khi hai người đặt lịch cùng lúc từ hai máy, điều mà kiểm tra ở tầng ứng dụng khó đảm bảo. EXCLUDE trên chỉ chặn trong một lớp; trùng giữa các lớp của cùng một gia sư kiểm tra bằng self-join dùng &&:",
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO sessions (class_id, session_date, start_time, duration_minutes, topic)",
       "VALUES (2, '2026-11-02', '19:30', 60, 'Vật lý (tạm, để kiểm thử)');",
       "SELECT a.id AS buoi_a, b.id AS buoi_b, c1.tutor_id",
       "FROM sessions a",
       "JOIN sessions b ON a.id < b.id AND a.period && b.period",
       "JOIN classes c1 ON c1.id = a.class_id",
       "JOIN classes c2 ON c2.id = b.class_id AND c2.tutor_id = c1.tutor_id",
       "WHERE a.status <> 'cancelled' AND b.status <> 'cancelled';",
       "ROLLBACK;"
      ],
      "cap": "Kết quả: buoi_a = 1, buoi_b = 14, tutor_id = 1"
     },
     {
      "note": "Muốn chặn luôn ở DB, thêm cột tutor_id vào sessions (phi chuẩn hóa có chủ đích) rồi đổi ràng buộc thành EXCLUDE (tutor_id WITH =, period WITH &&).",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Lỗi thường gặp",
    "title": "Bảng xử lý lỗi ngày 5",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: data type ... has no default operator class for access method \"gist\"",
        "Thiếu extension btree_gist cho cột kiểu thường",
        "CREATE EXTENSION btree_gist;"
       ],
       [
        "ERROR: generation expression is not immutable",
        "Dùng hàm phụ thuộc múi giờ/thời điểm trong cột sinh tự động",
        "Dùng tsrange (không múi giờ) hoặc hàm bọc IMMUTABLE"
       ],
       [
        "ERROR: conflicting key value violates exclusion constraint",
        "Hai khoảng chồng lấn",
        "Chọn giờ khác hoặc đặt buổi cũ thành cancelled"
       ],
       [
        "ERROR: invalid input syntax for type json",
        "JSON sai cú pháp (nháy đơn, thiếu dấu phẩy)",
        "Khóa và chuỗi trong JSON dùng nháy kép"
       ],
       [
        "->> trả text nên so sánh số sai",
        "Giá trị JSON là chuỗi",
        "Ép kiểu (profile ->> 'x')::int"
       ],
       [
        "Truy vấn JSONB chậm",
        "Chưa có index GIN",
        "Giai đoạn 3: CREATE INDEX ... USING gin"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 5)",
    "body": [
     "Tự làm trong psql trước khi xem đáp án:",
     {
      "ul": [
       "Tìm học sinh có profile chứa khóa goal bắt đầu bằng 'Thi' hoặc 'Luyện' (dùng ->> và LIKE).",
       "Thêm tag 'vip' cho học sinh 6 bằng array_append (transaction + rollback) và hiển thị mảng mới.",
       "Liệt kê các buổi học bắt đầu hoặc kết thúc trong khoảng 19:00-20:00 ngày 2026-11-09 (dùng period && tsrange(...)).",
       "Dùng jsonb_each_text để liệt kê các cặp khóa/giá trị cấp một của profile học sinh 6.",
       "Tạo JSON mảng các buổi done của lớp 1: mỗi phần tử gồm ngay và chu_de (jsonb_agg và jsonb_build_object)."
      ]
     },
     {
      "pre": [
       "SELECT id, full_name, profile ->> 'goal' AS muc_tieu",
       "FROM students",
       "WHERE profile ->> 'goal' LIKE 'Thi%' OR profile ->> 'goal' LIKE 'Luyện%'",
       "ORDER BY id;"
      ],
      "cap": "Đáp án 1 (HS 1 và HS 6)"
     },
     {
      "pre": [
       "BEGIN;",
       "UPDATE students SET tags = array_append(tags, 'vip') WHERE id = 6",
       "RETURNING id, tags;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án 2 (tags = {toan,ly,thi-dai-hoc,vip})"
     },
     {
      "pre": [
       "SELECT id, class_id, period",
       "FROM sessions",
       "WHERE period && tsrange('2026-11-09 19:00', '2026-11-09 20:00')",
       "ORDER BY id;"
      ],
      "cap": "Đáp án 3 (1 dòng: id 2, lớp 1, [\"2026-11-09 19:00:00\",\"2026-11-09 20:30:00\"))"
     },
     {
      "pre": [
       "SELECT key, value",
       "FROM students, jsonb_each_text(profile)",
       "WHERE id = 6",
       "ORDER BY key;"
      ],
      "cap": "Đáp án 4 (goal = Luyện thi đại học khối A; zalo = 0912345606)"
     },
     {
      "pre": [
       "SELECT jsonb_agg(jsonb_build_object('ngay', session_date, 'chu_de', left(topic, 12))",
       "                 ORDER BY session_date) AS buoi_hoc",
       "FROM sessions",
       "WHERE class_id = 1 AND status = 'done';"
      ],
      "cap": "Đáp án 5 (mảng 3 phần tử: ngày 2026-11-02, 11-09, 11-16 với chu_de cắt 12 ký tự)"
     }
    ]
   }
  ],
  "quiz": [
   [
    "Khác biệt giữa -> và ->> trên jsonb?",
    "-> trả jsonb, ->> trả text",
    [
     "-> trả text, ->> trả jsonb",
     "Cả hai đều trả text",
     "-> lấy theo khóa, ->> chỉ lấy theo chỉ số mảng"
    ],
    "Muốn so sánh số phải ép kiểu: (profile ->> 'x')::int."
   ],
   [
    "Toán tử @> và ? trên jsonb dùng để làm gì?",
    "@> kiểm tra bên trái chứa bên phải; ? kiểm tra có khóa cấp cao nhất này không",
    [
     "@> lấy giá trị theo khóa; ? so sánh bằng",
     "? kiểm tra chứa; @> kiểm tra có khóa",
     "Cả hai đều chỉ dùng với mảng"
    ],
    "Ví dụ profile @> '{\"contacts\": {\"mother\": \"Lan\"}}' OR profile ? 'zalo'."
   ],
   [
    "jsonb_set dùng để làm gì?",
    "Thay đúng một phần của jsonb theo đường dẫn mà không ghi lại cả đối tượng",
    [
     "Chuyển text thành jsonb",
     "Xóa toàn bộ khóa trong jsonb",
     "Gom nhiều dòng thành mảng jsonb"
    ],
    "jsonb_agg gom dòng thành mảng, jsonb_build_object dựng đối tượng."
   ],
   [
    "Khi nào KHÔNG nên dùng JSONB?",
    "Khi dữ liệu cần ràng buộc, khóa ngoại, JOIN hay thống kê thường xuyên: dùng cột/bảng riêng",
    [
     "Khi dữ liệu thay đổi cấu trúc thường xuyên",
     "Khi lưu cấu hình hoặc hồ sơ phụ",
     "Khi muốn đánh index GIN"
    ],
    "JSONB chỉ cho phần thật sự linh hoạt, ít JOIN."
   ],
   [
    "Phân biệt ANY, @> và unnest với cột mảng tags.",
    "'toan' = ANY (tags) kiểm tra có phần tử; tags @> ARRAY[...] kiểm tra chứa tất cả; unnest tách mảng thành từng dòng",
    [
     "ANY tách mảng thành dòng; unnest kiểm tra chứa; @> kiểm tra có phần tử",
     "Cả ba đều gom dòng thành mảng",
     "ANY chỉ dùng cho số, @> chỉ dùng cho text"
    ],
    "array_agg làm chiều ngược lại: gom dòng thành mảng."
   ],
   [
    "Khoảng tsrange hiển thị [ ) nghĩa là gì và hệ quả?",
    "Đóng ở đầu, mở ở cuối: hai buổi liền kề (kết thúc 20:30, bắt đầu 20:30) không bị coi là trùng",
    [
     "Mở ở đầu, đóng ở cuối; buổi liền kề bị coi là trùng",
     "Đóng cả hai đầu",
     "Mở cả hai đầu"
    ],
    "Toán tử && kiểm tra hai khoảng chồng lấn."
   ],
   [
    "Vì sao cần EXCLUDE thay UNIQUE để chặn trùng lịch, và cần extension nào?",
    "UNIQUE chỉ chặn giá trị bằng nhau; EXCLUDE USING gist chặn khoảng chồng lấn, cần btree_gist để dùng = cùng && trong một index",
    [
     "UNIQUE chặn được khoảng chồng lấn nhưng chậm; không cần extension",
     "EXCLUDE cần extension pg_trgm",
     "EXCLUDE chỉ chạy ở tầng ứng dụng"
    ],
    "Ràng buộc đúng cả khi hai người đặt lịch cùng lúc."
   ]
  ]
 }
];
DATA.forEach(function (d) {
  C.lessons.push({
    id: 'pgy' + d.day, group: GROUP, short: d.short, title: d.title, dek: d.dek,
    theory: d.theory, quiz: C.QZ(300 + d.day, d.quiz),
    lab: { host: 'vps', user: 'haidangphan', items: [] }, debugs: []
  });
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
