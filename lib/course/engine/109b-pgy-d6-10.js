(function (G) {
'use strict';
/* Chương 9b (nhóm "PostgreSQL GĐ2: Intermediate"): ngày 6-10 của tài liệu "PostgreSQL từ Core đến Advanced - Giai đoạn 2: Intermediate"
   (schema EduTrack, container pg-edutrack, database edutrack, user duongpd). Mỗi bài: lý thuyết theo ngày, bài tập tự làm và quiz.
   Lab SQL chưa có: học viên tự gõ trong psql thật. Dữ liệu nằm trong DATA (JSON). */
var C = G.COURSE;
var GROUP = 'PostgreSQL GĐ2: Intermediate';
var DATA = [
 {
  "day": 6,
  "short": "Ngày 6: Ôn tập tuần 3",
  "title": "PostgreSQL ngày 6: ôn tập tuần 3 (CTE, window, UPSERT, JSONB, range)",
  "dek": "Bảng đối chiếu công cụ của tuần 3 và bộ 8 bài tổng hợp CTE, đệ quy, window, LATERAL, UPSERT, JSONB, range.",
  "theory": [
   {
    "tag": "Tổng hợp",
    "title": "Bảng đối chiếu nhanh tuần 3",
    "body": [
     "Làm 8 bài dưới đây không mở lại các ngày trước; bí thì dùng \\h hoặc tra cú pháp trong phụ lục. Bài nào sai thì quay lại đúng mục của ngày đó.",
     {
      "tbl": [
       [
        "Bài toán",
        "Công cụ",
        "Ngày"
       ],
       [
        "Chia truy vấn dài thành bước",
        "WITH (CTE)",
        "1"
       ],
       [
        "Duyệt cây cha-con",
        "WITH RECURSIVE",
        "1"
       ],
       [
        "Top-N của mỗi nhóm",
        "LATERAL hoặc row_number() OVER",
        "1, 2"
       ],
       [
        "Xếp hạng",
        "rank, dense_rank, ntile",
        "2"
       ],
       [
        "So với dòng trước, lũy kế",
        "lag, sum() OVER (ORDER BY)",
        "3"
       ],
       [
        "Nhập không trùng",
        "ON CONFLICT, MERGE",
        "4"
       ],
       [
        "Dữ liệu linh hoạt",
        "jsonb, text[]",
        "5"
       ],
       [
        "Chặn chồng lịch",
        "tsrange + EXCLUDE",
        "5"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Ôn tập",
    "title": "Bài 1-2: CTE + window và đệ quy",
    "body": [
     "Bài 1: với mỗi học sinh có đóng tiền, tính tổng đã đóng và phần trăm đóng góp vào tổng thu toàn trung tâm (1 chữ số thập phân).",
     {
      "pre": [
       "WITH tong AS (",
       "    SELECT student_id, sum(amount) AS tien FROM payments GROUP BY student_id",
       ")",
       "SELECT t.student_id, s.full_name, t.tien,",
       "       round(100.0 * t.tien / sum(t.tien) OVER (), 1) AS pct",
       "FROM tong t JOIN students s ON s.id = t.student_id",
       "ORDER BY pct DESC, t.student_id;"
      ],
      "cap": "Bài 1: sum() OVER () lấy tổng toàn bảng mà không gom nhóm"
     },
     {
      "pre": [
       " student_id |    full_name    |    tien    | pct",
       "------------+-----------------+------------+------",
       "          6 | Vũ Tuấn Kiệt    | 1200000.00 | 22.3",
       "          1 | Nguyễn Minh Anh | 1000000.00 | 18.6",
       "          3 | Lê Thu Hà       | 1000000.00 | 18.6",
       "          8 | Bùi Anh Tú      | 600000.00 | 11.2",
       "          2 | Trần Gia Bảo    | 540000.00 | 10.0",
       "          7 | Đặng Bảo Ngọc   | 540000.00 | 10.0",
       "          4 | Phạm Quốc Huy   | 500000.00 | 9.3"
      ],
      "cap": "Kết quả mong đợi (7 dòng)"
     },
     "Bài 2: in cây curriculum của \"Vật lý 11\", mỗi nút kèm số thứ tự dạng chương.bài bằng cách nối sort_order với dấu chấm.",
     {
      "pre": [
       "WITH RECURSIVE t AS (",
       "    SELECT id, title, sort_order::text AS so, 0 AS depth",
       "    FROM curriculum WHERE title = 'Vật lý 11'",
       "  UNION ALL",
       "    SELECT c.id, c.title, t.so || '.' || c.sort_order, t.depth + 1",
       "    FROM curriculum c JOIN t ON c.parent_id = t.id",
       ")",
       "SELECT so, repeat(' ', depth) || title AS muc",
       "FROM t ORDER BY string_to_array(so, '.')::int[];"
      ],
      "cap": "Bài 2: đệ quy, sắp theo mảng số nguyên"
     },
     {
      "pre": [
       "   so  |             muc",
       "-------+------------------------------",
       " 2     | Vật lý 11",
       " 2.1   |   Chương 1: Dao động",
       " 2.1.1 |     Bài 1: Dao động điều hòa",
       " 2.1.2 |     Bài 2: Con lắc lò xo",
       " 2.1.3 |     Bài 3: Con lắc đơn"
      ],
      "cap": "Kết quả mong đợi (5 dòng)"
     },
     {
      "note": "Sắp theo string_to_array(so, '.')::int[] để 2.10 đứng sau 2.9; sắp theo chuỗi thì 2.10 chen trước 2.2.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Ôn tập",
    "title": "Bài 3-4: window lũy kế và LATERAL",
    "body": [
     "Bài 3: cho mỗi học sinh vắng (present = false), hiện ngày vắng và số lần vắng lũy kế.",
     {
      "pre": [
       "SELECT a.student_id, se.session_date,",
       "       count(*) OVER (PARTITION BY a.student_id ORDER BY se.session_date, se.id) AS lan_vang",
       "FROM attendance a JOIN sessions se ON se.id = a.session_id",
       "WHERE NOT a.present",
       "ORDER BY a.student_id, se.session_date;"
      ],
      "cap": "Bài 3"
     },
     {
      "pre": [
       " student_id | session_date | lan_vang",
       "------------+--------------+----------",
       "          4 | 2026-11-10   |        1",
       "          5 | 2026-11-09   |        1",
       "          7 | 2026-11-12   |        1",
       "          8 | 2026-11-11   |        1"
      ],
      "cap": "Kết quả mong đợi (4 dòng)"
     },
     "Bài 4: với mỗi gia sư, lấy lớp có học phí/buổi cao nhất.",
     {
      "pre": [
       "SELECT t.full_name, x.name, x.fee_per_session",
       "FROM tutors t",
       "CROSS JOIN LATERAL (",
       "    SELECT c.name, c.fee_per_session FROM classes c",
       "    WHERE c.tutor_id = t.id",
       "    ORDER BY c.fee_per_session DESC, c.id LIMIT 1",
       ") x",
       "ORDER BY t.id;"
      ],
      "cap": "Bài 4: LATERAL + ORDER BY ... LIMIT 1"
     },
     {
      "pre": [
       "     full_name    |        name         | fee_per_session",
       "-----------------+---------------------+-----------------",
       " Phan Đăng Dương | Vật lý 12 - Cấp tốc |       280000.00",
       " Lê Hoàng Nam    | Toán 12 - Luyện thi |       300000.00"
      ],
      "cap": "Kết quả mong đợi (2 dòng)"
     }
    ]
   },
   {
    "tag": "Ôn tập",
    "title": "Bài 5-7: UPSERT, JSONB, range",
    "body": [
     "Bài 5: UPSERT daily_stats ngày 2026-11-30 (2 buổi, 400000đ) hai lần liên tiếp theo kiểu cộng dồn, trong transaction rồi rollback.",
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO daily_stats VALUES ('2026-11-30', 2, 400000)",
       "ON CONFLICT (stat_date) DO UPDATE",
       "    SET sessions_done = daily_stats.sessions_done + EXCLUDED.sessions_done,",
       "        revenue = daily_stats.revenue + EXCLUDED.revenue;",
       "(chạy lại đúng lệnh INSERT ... ON CONFLICT trên một lần nữa)",
       "SELECT * FROM daily_stats WHERE stat_date = '2026-11-30';",
       "ROLLBACK;"
      ],
      "cap": "Bài 5"
     },
     {
      "pre": [
       " stat_date  | sessions_done | revenue",
       "------------+---------------+-----------",
       " 2026-11-30 |             4 | 800000.00"
      ],
      "cap": "Kết quả mong đợi: cộng dồn đúng 2 lần"
     },
     "Bài 6: học sinh có profile chứa cả hai khóa goal và zalo, kèm số zalo.",
     {
      "pre": [
       "SELECT id, full_name, profile -&gt;&gt; 'zalo' AS zalo",
       "FROM students",
       "WHERE profile ?&amp; ARRAY['goal', 'zalo']",
       "ORDER BY id;"
      ],
      "cap": "Bài 6: ?&amp; kiểm tra có đủ mọi khóa trong mảng"
     },
     {
      "pre": [
       " id |    full_name    |    zalo",
       "----+-----------------+------------",
       "  1 | Nguyễn Minh Anh | 0912345601",
       "  6 | Vũ Tuấn Kiệt    | 0912345606"
      ],
      "cap": "Kết quả mong đợi (2 dòng)"
     },
     "Bài 7: buổi học nào nằm trọn trong khung 18:00-21:00 ngày thứ Hai 2026-11-02, dùng toán tử &lt;@ (nằm trong).",
     {
      "pre": [
       "SELECT id, class_id, period",
       "FROM sessions",
       "WHERE period &lt;@ tsrange('2026-11-02 18:00', '2026-11-02 21:00')",
       "ORDER BY id;"
      ],
      "cap": "Bài 7"
     },
     {
      "pre": [
       " id | class_id |                    period",
       "----+----------+-----------------------------------------------",
       "  1 |        1 | [\"2026-11-02 19:00:00\",\"2026-11-02 20:30:00\")"
      ],
      "cap": "Kết quả mong đợi (1 dòng)"
     }
    ]
   },
   {
    "tag": "Ôn tập",
    "title": "Bài 8: báo cáo tổng hợp",
    "body": [
     "Báo cáo tháng 2026-11 cho từng lớp: số buổi done, doanh thu = số buổi x học phí, và hạng doanh thu (rank) giữa các lớp có dạy.",
     {
      "pre": [
       "WITH dt AS (",
       "    SELECT c.id, c.name, count(*) AS so_buoi,",
       "           count(*) * c.fee_per_session AS doanh_thu",
       "    FROM sessions s JOIN classes c ON c.id = s.class_id",
       "    WHERE s.status = 'done' AND to_char(s.session_date, 'YYYY-MM') = '2026-11'",
       "    GROUP BY c.id, c.name, c.fee_per_session",
       ")",
       "SELECT name, so_buoi, doanh_thu, rank() OVER (ORDER BY doanh_thu DESC) AS hang",
       "FROM dt ORDER BY hang, name;"
      ],
      "cap": "Bài 8: gom nhóm trong CTE rồi xếp hạng bằng rank()"
     },
     {
      "pre": [
       "          name        | so_buoi | doanh_thu | hang",
       "---------------------+---------+-----------+------",
       " Toán 12 - Luyện thi |       2 | 600000.00 |    1",
       " Toán 9 - Nhóm A     |       3 | 600000.00 |    1",
       " Vật lý 11 - Nhóm B |        2 | 500000.00 |    3",
       " Tiếng Anh 10        |       2 | 360000.00 |    4"
      ],
      "cap": "Kết quả mong đợi (4 dòng): hai lớp đồng hạng 1, hạng kế là 3"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Checklist cuối ngày 6",
    "body": [
     "Tài liệu giao 8 bài ở các mục trên để tự giải trước, rồi mới so với đáp án.",
     {
      "ul": [
       "Giải được ít nhất 6/8 bài không xem lại.",
       "Biết tra cú pháp nhanh bằng \\h hoặc phụ lục.",
       "Sẵn sàng sang tuần 4: giao dịch và đồng thời."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Muốn lấy tổng toàn bảng cạnh từng dòng chi tiết (để tính phần trăm) mà không gom nhóm thì dùng gì?",
    "sum(x) OVER () (window không PARTITION BY)",
    [
     "GROUP BY không điều kiện",
     "HAVING sum(x)",
     "DISTINCT sum(x)"
    ],
    "Window function giữ nguyên từng dòng và thêm giá trị tổng."
   ],
   [
    "Vì sao sắp cây đệ quy bằng string_to_array(so, '.')::int[] thay vì sắp theo chuỗi?",
    "Sắp theo chuỗi làm 2.10 chen trước 2.2; ép sang mảng số nguyên sắp đúng thứ tự số",
    [
     "Chuỗi không sắp được",
     "Mảng chạy nhanh hơn 100 lần",
     "Để tránh lỗi cú pháp"
    ],
    "So sánh chuỗi theo từng ký tự, không theo giá trị số."
   ],
   [
    "Muốn lấy lớp học phí cao nhất của mỗi gia sư thì dùng mẫu nào?",
    "CROSS JOIN LATERAL với ORDER BY ... DESC LIMIT 1",
    [
     "GROUP BY tutor_id không có max",
     "UNION ALL hai bảng",
     "DISTINCT ON bắt buộc"
    ],
    "LATERAL cho phép subquery tham chiếu dòng bảng ngoài."
   ],
   [
    "Hai lớp doanh thu bằng nhau, rank() cho hạng ra sao?",
    "Cùng hạng 1 và hạng kế tiếp là 3 (nhảy hạng)",
    [
     "1 và 2 liên tục",
     "1 và 1 rồi 1",
     "Báo lỗi"
    ],
    "dense_rank() mới không nhảy hạng."
   ],
   [
    "Toán tử jsonb ?&amp; ARRAY['goal','zalo'] nghĩa là gì?",
    "Profile chứa tất cả các khóa trong mảng",
    [
     "Chứa ít nhất một khóa",
     "Không chứa khóa nào",
     "Giá trị khóa bằng chuỗi goal và zalo"
    ],
    "?| mới là \"một trong các khóa\"."
   ],
   [
    "Toán tử range &lt;@ dùng để làm gì?",
    "Kiểm tra giá trị/khoảng nằm trọn trong một khoảng khác",
    [
     "Kiểm tra hai khoảng giao nhau",
     "Nối hai khoảng",
     "Lấy cận trên"
    ],
    "&amp;&amp; là toán tử giao nhau."
   ]
  ]
 },
 {
  "day": 7,
  "short": "Ngày 7: Transaction, ACID",
  "title": "PostgreSQL ngày 7: transaction, ACID và SAVEPOINT",
  "dek": "Bảng wallets, ACID, BEGIN/COMMIT/ROLLBACK, transaction aborted, SAVEPOINT và DDL rollback được.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "ACID và bảng ví wallets",
    "body": [
     "Mỗi câu lệnh đơn lẻ là một transaction tự động (autocommit). Muốn gộp nhiều lệnh thành một khối thì bọc bằng BEGIN ... COMMIT. Để thấy rõ giao dịch tiền, tạo bảng wallets với ràng buộc không cho âm; bảng này dùng cho cả tuần.",
     {
      "pre": [
       "CREATE TABLE wallets (",
       "    student_id integer PRIMARY KEY REFERENCES students (id) ON DELETE CASCADE,",
       "    balance    numeric(12,2) NOT NULL DEFAULT 0 CHECK (balance &gt;= 0),",
       "    updated_at timestamptz   NOT NULL DEFAULT now()",
       ");",
       "INSERT INTO wallets (student_id, balance)",
       "VALUES (1, 400000), (2, 180000), (3, 140000), (4, 250000);",
       "",
       "-- kết quả: CREATE TABLE / INSERT 0 4"
      ],
      "cap": "Tạo bảng wallets"
     },
     {
      "tbl": [
       [
        "Chữ cái",
        "Tính chất",
        "Ví dụ chuyển tiền"
       ],
       [
        "A (Atomicity)",
        "Làm hết hoặc không làm gì",
        "Trừ ví A rồi lỗi, ví B chưa cộng thì hoàn lại cả hai"
       ],
       [
        "C (Consistency)",
        "Không vi phạm ràng buộc",
        "Không cho số dư âm (CHECK balance &gt;= 0)"
       ],
       [
        "I (Isolation)",
        "Giao dịch đồng thời không giẫm chân nhau",
        "Hai người cùng rút một ví (ngày 8-9)"
       ],
       [
        "D (Durability)",
        "Đã COMMIT thì không mất, kể cả mất điện",
        "Dữ liệu ghi qua WAL (Giai đoạn 4)"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "BEGIN, COMMIT, ROLLBACK",
    "body": [
     "Chuyển 100.000đ từ ví học sinh 1 sang ví học sinh 2:",
     {
      "pre": [
       "BEGIN;",
       "UPDATE wallets SET balance = balance - 100000 WHERE student_id = 1;",
       "UPDATE wallets SET balance = balance + 100000 WHERE student_id = 2;",
       "SELECT student_id, balance FROM wallets ORDER BY student_id;",
       "COMMIT;"
      ],
      "cap": "Chuyển tiền trong một transaction"
     },
     {
      "pre": [
       "BEGIN",
       "UPDATE 1",
       "UPDATE 1",
       " student_id | balance",
       "------------+-----------",
       "          1 | 300000.00",
       "          2 | 280000.00",
       "          3 | 140000.00",
       "          4 | 250000.00",
       "(4 rows)",
       "",
       "COMMIT"
      ],
      "cap": "Kết quả mong đợi"
     },
     {
      "note": "Trong ứng dụng NestJS + Drizzle: đặt toàn bộ thao tác trong db.transaction(async (tx) =&gt; { ... }). Hàm ném lỗi thì tự ROLLBACK, chạy xong thì COMMIT. Đừng tự gọi BEGIN qua một kết nối bất kỳ của pool, vì lệnh sau có thể rơi sang kết nối khác.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Transaction bị aborted",
    "body": [
     "Ví học sinh 3 chỉ có 140.000đ mà chuyển 500.000đ: lệnh trừ vi phạm CHECK. Điều đáng chú ý là chuyện xảy ra sau lỗi: transaction rơi vào trạng thái aborted, mọi lệnh tiếp theo bị từ chối cho đến khi ROLLBACK.",
     {
      "pre": [
       "BEGIN;",
       "SELECT 1;",
       "UPDATE wallets SET balance = balance - 500000 WHERE student_id = 3;",
       "SELECT balance FROM wallets WHERE student_id = 4;",
       "ROLLBACK;"
      ],
      "cap": "Gây lỗi rồi thử chạy tiếp"
     },
     {
      "pre": [
       "BEGIN",
       " ?column?",
       "----------",
       "        1",
       "",
       "ERROR: new row for relation \"wallets\" violates check constraint \"wallets_balance_check\"",
       "DETAIL: Failing row contains (3, -360000.00, 2026-11-30 09:00:00.123456+07).",
       "ERROR: current transaction is aborted, commands ignored until end of transaction block",
       "ROLLBACK"
      ],
      "cap": "Kết quả mong đợi"
     },
     {
      "note": "Dấu nhắc psql edutrack=* là đang trong transaction, edutrack=! là transaction đã abort. Quên COMMIT rồi thoát psql thì thay đổi bị rollback hết.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "SAVEPOINT: rollback một phần",
    "body": [
     "SAVEPOINT đặt một mốc trong transaction để quay lại riêng phần sau mốc, không hủy cả transaction. Hữu ích khi xử lý hàng loạt, bỏ qua dòng lỗi.",
     {
      "pre": [
       "BEGIN;",
       "UPDATE wallets SET balance = balance + 50000 WHERE student_id = 4;",
       "SAVEPOINT thu_rut;",
       "SELECT 1/0;",
       "ROLLBACK TO thu_rut;",
       "SELECT balance FROM wallets WHERE student_id = 4;",
       "COMMIT;"
      ],
      "cap": "Giữ khoản +50000, bỏ phần lỗi"
     },
     {
      "pre": [
       "BEGIN",
       "UPDATE 1",
       "SAVEPOINT",
       "ERROR: division by zero",
       "ROLLBACK",
       "  balance",
       "-----------",
       " 300000.00",
       "(1 row)",
       "",
       "COMMIT"
      ],
      "cap": "Kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Lệnh",
        "Ý nghĩa"
       ],
       [
        "SAVEPOINT thu_rut",
        "Đánh dấu mốc tên thu_rut"
       ],
       [
        "ROLLBACK TO thu_rut",
        "Hoàn tác mọi thứ sau mốc, không kết thúc transaction"
       ],
       [
        "RELEASE SAVEPOINT thu_rut",
        "Bỏ mốc (giữ thay đổi), tùy chọn"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "DDL cũng rollback được",
    "body": [
     "Điểm đặc biệt của PostgreSQL: CREATE TABLE, ALTER TABLE cũng nằm trong transaction. Migration có thể chạy trong một transaction, lỗi giữa chừng thì không để lại nửa vời.",
     {
      "pre": [
       "BEGIN;",
       "ALTER TABLE wallets ADD COLUMN note text;",
       "\\d wallets      -- thấy cột note",
       "ROLLBACK;",
       "\\d wallets      -- cột note đã biến mất"
      ],
      "cap": "Thêm cột rồi hủy"
     },
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "current transaction is aborted, commands ignored...",
        "Một lệnh trước trong transaction đã lỗi",
        "Gõ ROLLBACK; (hoặc ROLLBACK TO savepoint)"
       ],
       [
        "WARNING: there is already a transaction in progress",
        "BEGIN khi đang trong transaction",
        "Bỏ BEGIN thừa"
       ],
       [
        "WARNING: there is no transaction in progress",
        "COMMIT/ROLLBACK khi chưa BEGIN",
        "Kiểm tra lại luồng lệnh"
       ],
       [
        "Transaction mở quá lâu, khóa tồn tại mãi",
        "Quên đóng transaction trong ứng dụng",
        "Đặt idle_in_transaction_session_timeout (ngày 9)"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 7)",
    "body": [
     {
      "ul": [
       "Bài 1: viết giao dịch \"đóng học phí bằng ví\": trừ 200000 từ ví học sinh 1 và thêm một dòng payments (method = 'cash', note = 'Tru tu vi'). Chạy trong transaction rồi ROLLBACK, kiểm tra số dư trước khi rollback.",
       "Bài 2: trong một transaction, thêm học sinh HX001, đặt savepoint, thêm học sinh có mã trùng HS2026001 (lỗi), ROLLBACK TO savepoint, thêm HX003. Đếm học sinh có mã bắt đầu bằng HX trước khi rollback toàn bộ (mong đợi: 2).",
       "Bài 3: thử BEGIN; ALTER TABLE wallets DROP COLUMN balance; ROLLBACK; rồi chứng minh cột vẫn còn bằng truy vấn information_schema.columns."
      ]
     },
     {
      "pre": [
       "BEGIN;",
       "UPDATE wallets SET balance = balance - 200000 WHERE student_id = 1;",
       "INSERT INTO payments (student_id, amount, method, note)",
       "VALUES (1, 200000, 'cash', 'Tru tu vi');",
       "SELECT balance FROM wallets WHERE student_id = 1;   -- 100000.00",
       "ROLLBACK;",
       "SELECT balance FROM wallets WHERE student_id = 1;   -- 300000.00"
      ],
      "cap": "Đáp án bài 1"
     },
     {
      "pre": [
       "BEGIN;",
       "INSERT INTO students (student_code, full_name, grade) VALUES ('HX001', 'A', 9);",
       "SAVEPOINT s1;",
       "INSERT INTO students (student_code, full_name, grade) VALUES ('HS2026001', 'Trùng', 9);",
       "-- ERROR: duplicate key value violates unique constraint \"students_student_code_key\"",
       "ROLLBACK TO s1;",
       "INSERT INTO students (student_code, full_name, grade) VALUES ('HX003', 'C', 9);",
       "SELECT count(*) AS so_hs_hx FROM students WHERE student_code LIKE 'HX%';   -- 2",
       "ROLLBACK;"
      ],
      "cap": "Đáp án bài 2"
     },
     {
      "pre": [
       "BEGIN;",
       "ALTER TABLE wallets DROP COLUMN balance;",
       "ROLLBACK;",
       "SELECT column_name FROM information_schema.columns",
       "WHERE table_name = 'wallets' ORDER BY ordinal_position;",
       "-- student_id, balance, updated_at (3 rows)"
      ],
      "cap": "Đáp án bài 3"
     },
     {
      "ul": [
       "Giải thích được ACID bằng ví dụ chuyển tiền.",
       "Biết transaction aborted và cách thoát.",
       "Dùng được SAVEPOINT và ROLLBACK TO.",
       "Biết DDL của PostgreSQL rollback được."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Chữ A trong ACID (Atomicity) nghĩa là gì?",
    "Làm hết hoặc không làm gì: lỗi giữa chừng thì hoàn lại cả khối",
    [
     "Dữ liệu luôn khả dụng",
     "Mọi người dùng thấy cùng dữ liệu",
     "Dữ liệu được mã hóa"
    ],
    "Ví dụ trừ ví A mà ví B chưa cộng thì rollback cả hai."
   ],
   [
    "Sau khi một lệnh trong transaction báo lỗi, các lệnh tiếp theo ra sao?",
    "Bị từ chối \"current transaction is aborted\" cho đến khi ROLLBACK",
    [
     "Vẫn chạy bình thường",
     "Tự động COMMIT",
     "Tự động chạy lại lệnh lỗi"
    ],
    "Phải ROLLBACK (hoặc ROLLBACK TO savepoint) để thoát trạng thái aborted."
   ],
   [
    "ROLLBACK TO thu_rut khác ROLLBACK ở điểm nào?",
    "Chỉ hoàn tác phần sau mốc và transaction vẫn tiếp tục",
    [
     "Hủy toàn bộ và đóng transaction",
     "Giống hệt ROLLBACK",
     "Commit phần trước mốc ngay lập tức"
    ],
    "Phần làm trước savepoint vẫn được giữ cho đến COMMIT."
   ],
   [
    "Điểm đặc biệt của DDL trong PostgreSQL là gì?",
    "ALTER/CREATE TABLE nằm trong transaction và rollback được",
    [
     "DDL luôn tự commit",
     "DDL không dùng được trong transaction",
     "DDL chỉ chạy bằng superuser"
    ],
    "Nhờ vậy migration chạy trong một transaction không để lại nửa vời."
   ],
   [
    "Dấu nhắc psql edutrack=! cho biết điều gì?",
    "Transaction hiện tại đã bị abort",
    [
     "Đang là superuser",
     "Đang chờ gõ tiếp câu lệnh",
     "Mất kết nối"
    ],
    "edutrack=* là đang trong transaction bình thường."
   ],
   [
    "Trong NestJS + Drizzle, vì sao không tự gọi BEGIN qua pool?",
    "Lệnh sau có thể rơi sang kết nối khác nên không cùng transaction",
    [
     "Pool không hỗ trợ BEGIN",
     "BEGIN làm chậm pool",
     "Drizzle cấm mọi SQL thô"
    ],
    "Dùng db.transaction(async (tx) =&gt; ...) để mọi lệnh đi chung một kết nối."
   ]
  ]
 },
 {
  "day": 8,
  "short": "Ngày 8: Isolation, MVCC",
  "title": "PostgreSQL ngày 8: mức cô lập (isolation) và MVCC",
  "dek": "MVCC và snapshot, ba mức cô lập, non-repeatable read, lost update, SERIALIZABLE và retry lỗi 40001.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "MVCC: mỗi giao dịch thấy một ảnh chụp",
    "body": [
     "PostgreSQL dùng MVCC: khi UPDATE nó không ghi đè dòng cũ mà tạo phiên bản mới; mỗi giao dịch chỉ thấy các phiên bản phù hợp với snapshot của mình, nên người đọc không chờ người ghi. Hai cột ẩn xmin (giao dịch tạo dòng) và xmax (giao dịch xóa/khóa) cùng ctid (vị trí vật lý) cho thấy điều đó.",
     {
      "pre": [
       "SELECT student_id, balance, xmin, xmax, ctid FROM wallets ORDER BY student_id;"
      ],
      "cap": "Xem cột ẩn"
     },
     {
      "pre": [
       " student_id | balance   | xmin | xmax | ctid",
       "------------+-----------+------+------+-------",
       "          1 | 300000.00 | 2946 | 2950 | (0,5)",
       "          2 | 280000.00 | 2946 |    0 | (0,6)",
       "          3 | 140000.00 | 2945 |    0 | (0,3)",
       "          4 | 300000.00 | 2948 |    0 | (0,8)"
      ],
      "cap": "Ví dụ kết quả (số xmin/ctid sẽ khác trên máy bạn)"
     },
     {
      "pre": [
       "BEGIN;",
       "SELECT ctid FROM wallets WHERE student_id = 2;          -- (0,6)",
       "UPDATE wallets SET balance = balance WHERE student_id = 2;",
       "SELECT ctid FROM wallets WHERE student_id = 2;          -- (0,10)",
       "ROLLBACK;"
      ],
      "cap": "UPDATE làm dòng chuyển sang vị trí mới"
     },
     "Các phiên bản cũ (dead tuple) sẽ được VACUUM dọn, chủ đề của Giai đoạn 4."
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Ba mức cô lập",
    "body": [
     {
      "tbl": [
       [
        "Mức",
        "Snapshot lấy khi nào",
        "Ghi chú"
       ],
       [
        "READ COMMITTED (mặc định)",
        "Mỗi câu lệnh lấy snapshot mới",
        "Dễ gặp non-repeatable read"
       ],
       [
        "REPEATABLE READ",
        "Một lần ở câu lệnh đầu của transaction",
        "Đọc lại luôn ra cùng kết quả; có thể bị lỗi serialization"
       ],
       [
        "SERIALIZABLE",
        "Như REPEATABLE READ + phát hiện xung đột logic",
        "Như chạy lần lượt từng giao dịch; cần retry"
       ]
      ]
     },
     "PostgreSQL không thực sự có READ UNCOMMITTED (yêu cầu thì chạy như READ COMMITTED): không bao giờ đọc được dữ liệu chưa commit (dirty read). Các ví dụ dưới chạy hai phiên A và B (hai cửa sổ psql).",
     {
      "pre": [
       "SHOW default_transaction_isolation;      -- read committed",
       "BEGIN ISOLATION LEVEL REPEATABLE READ;",
       "SHOW transaction_isolation;               -- repeatable read",
       "ROLLBACK;"
      ],
      "cap": "Xem và đổi mức cô lập"
     }
    ]
   },
   {
    "tag": "Hiện tượng",
    "title": "Non-repeatable read và REPEATABLE READ",
    "body": [
     "READ COMMITTED: trong cùng transaction của A, hai SELECT giống hệt nhau ra hai giá trị khác nhau vì B commit chen vào giữa.",
     {
      "pre": [
       "A: BEGIN;",
       "A: SELECT balance FROM wallets WHERE student_id = 1;   -- 400000.00",
       "B: UPDATE wallets SET balance = balance + 50000 WHERE student_id = 1;   -- autocommit",
       "A: SELECT balance FROM wallets WHERE student_id = 1;   -- 450000.00",
       "A: COMMIT;"
      ],
      "cap": "READ COMMITTED: cùng truy vấn, hai kết quả"
     },
     "Với REPEATABLE READ, snapshot cố định nên lần đọc thứ hai vẫn ra giá trị cũ; nhưng khi A cố ghi lên dòng mà B đã sửa sau snapshot của A, PostgreSQL từ chối thay vì ghi đè lặng lẽ.",
     {
      "pre": [
       "A: BEGIN ISOLATION LEVEL REPEATABLE READ;",
       "A: SELECT balance FROM wallets WHERE student_id = 1;   -- 400000.00",
       "B: UPDATE wallets SET balance = balance + 50000 WHERE student_id = 1;",
       "A: SELECT balance FROM wallets WHERE student_id = 1;   -- vẫn 400000.00",
       "A: UPDATE wallets SET balance = balance + 10000 WHERE student_id = 1;",
       "   ERROR: could not serialize access due to concurrent update",
       "A: ROLLBACK;"
      ],
      "cap": "REPEATABLE READ: đọc ổn định, ghi chồng bị từ chối"
     },
     {
      "note": "Ứng dụng phải bắt lỗi serialization và chạy lại toàn bộ transaction.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Hiện tượng",
    "title": "Lost update và cách tránh",
    "body": [
     "Lost update: hai người cùng đọc rồi ghi dựa trên giá trị cũ, một cập nhật bị ghi đè. Kiểu code nguy hiểm: đọc số dư ở ứng dụng, tính, rồi UPDATE ... SET balance = giá trị tính ở app.",
     {
      "pre": [
       "A, B: BEGIN;",
       "A: SELECT balance ...   -- 400000.00",
       "B: SELECT balance ...   -- 400000.00",
       "A: UPDATE wallets SET balance = 400000 - 100000 WHERE student_id = 1;  COMMIT;",
       "B: UPDATE wallets SET balance = 400000 - 50000  WHERE student_id = 1;  COMMIT;",
       "SELECT balance ...      -- 350000.00 thay vì 250000.00"
      ],
      "cap": "Lost update: lần rút 100.000 của A bị mất"
     },
     {
      "tbl": [
       [
        "Cách",
        "Cú pháp",
        "Khi nào dùng"
       ],
       [
        "Cập nhật tương đối trong một lệnh",
        "SET balance = balance - 100000",
        "Đơn giản nhất, nên là lựa chọn đầu tiên"
       ],
       [
        "Khóa dòng khi đọc",
        "SELECT ... FOR UPDATE",
        "Cần đọc, tính toán phức tạp rồi mới ghi (ngày 9)"
       ],
       [
        "Mức cô lập cao + retry",
        "REPEATABLE READ / SERIALIZABLE",
        "Logic nhiều bảng, chấp nhận thử lại"
       ]
      ]
     },
     "Với cập nhật tương đối, B bị chặn ở lệnh UPDATE cho đến khi A commit (khóa dòng), rồi cộng dồn đúng: 400.000 - 100.000 - 50.000 = 250.000. UPDATE tự đọc phiên bản mới nhất của dòng sau khi chờ xong, đó là cơ chế ở READ COMMITTED."
    ]
   },
   {
    "tag": "Hiện tượng",
    "title": "SERIALIZABLE và write skew",
    "body": [
     "SERIALIZABLE đảm bảo kết quả như thể các giao dịch chạy lần lượt. Ví dụ kinh điển là write skew: quy tắc tổng số dư ví 1 và ví 2 không được dưới 300.000. Cả hai giao dịch đọc tổng 400.000, mỗi bên trừ 80.000 ở một ví khác nhau; nếu cả hai thành công thì tổng còn 240.000, vi phạm quy tắc.",
     {
      "pre": [
       "A, B: BEGIN ISOLATION LEVEL SERIALIZABLE;",
       "A, B: SELECT sum(balance) FROM wallets WHERE student_id IN (1, 2);   -- 400000.00",
       "A: UPDATE wallets SET balance = balance - 80000 WHERE student_id = 1;",
       "B: UPDATE wallets SET balance = balance - 80000 WHERE student_id = 2;",
       "A: COMMIT;   -- ok",
       "B: COMMIT;   -- ERROR: could not serialize access due to read/write dependencies among transactions"
      ],
      "cap": "Hai phiên SERIALIZABLE"
     },
     "PostgreSQL phát hiện vòng phụ thuộc và hủy một giao dịch; ứng dụng chạy lại thì lần này sẽ thấy tổng mới.",
     {
      "note": "Quy tắc vàng với REPEATABLE READ/SERIALIZABLE: luôn có vòng lặp retry khi gặp SQLSTATE 40001 (serialization_failure) hoặc 40P01 (deadlock_detected). Đây là hành vi bình thường, không phải lỗi hệ thống.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 8) và lỗi thường gặp",
    "body": [
     {
      "ul": [
       "Bài 1: hiển thị xmin và xmax của dòng ví học sinh 3 trước và sau một UPDATE (trong transaction rồi rollback) để thấy xmin đổi.",
       "Bài 2: chạy SHOW transaction_isolation bên trong BEGIN ISOLATION LEVEL SERIALIZABLE.",
       "Bài 3: mở hai cửa sổ psql, tái hiện non-repeatable read bằng tay, rồi lặp lại với REPEATABLE READ và so sánh (không có đáp án SQL; ghi lại điều quan sát)."
      ]
     },
     {
      "pre": [
       "BEGIN;",
       "SELECT student_id, xmin FROM wallets WHERE student_id = 3;",
       "UPDATE wallets SET balance = balance WHERE student_id = 3;",
       "SELECT student_id, xmin FROM wallets WHERE student_id = 3;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án bài 1 (xmin ví dụ 2945 đổi thành 2973)"
     },
     {
      "pre": [
       "BEGIN ISOLATION LEVEL SERIALIZABLE;",
       "SHOW transaction_isolation;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án bài 2 (kết quả: serializable)"
     },
     "Bài 3: READ COMMITTED đọc 2 lần ra 2 giá trị khác nhau; REPEATABLE READ đọc 2 lần ra cùng giá trị.",
     {
      "tbl": [
       [
        "Triệu chứng",
        "Cách xử lý"
       ],
       [
        "could not serialize access due to concurrent update",
        "Bắt lỗi 40001 và chạy lại cả transaction"
       ],
       [
        "could not serialize access due to read/write dependencies",
        "Retry; giữ giao dịch ngắn"
       ],
       [
        "Số liệu báo cáo lệch giữa hai truy vấn",
        "Dùng REPEATABLE READ cho báo cáo nhiều bước, hoặc gom thành một truy vấn"
       ],
       [
        "SET TRANSACTION ISOLATION LEVEL must be called before any query",
        "Đặt ngay sau BEGIN (hoặc BEGIN ISOLATION LEVEL ...)"
       ],
       [
        "Số dư bị trừ sai khi nhiều request đồng thời",
        "Cập nhật tương đối x = x - n hoặc SELECT ... FOR UPDATE"
       ]
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "MVCC giúp điều gì cho người đọc và người ghi?",
    "Người đọc không chặn người ghi và ngược lại, vì mỗi giao dịch thấy snapshot riêng",
    [
     "Mọi truy vấn xếp hàng lần lượt",
     "Người ghi luôn chặn người đọc",
     "Dữ liệu cũ bị xóa ngay lập tức"
    ],
    "UPDATE tạo phiên bản dòng mới; bản cũ để VACUUM dọn sau."
   ],
   [
    "Mức cô lập mặc định của PostgreSQL là gì?",
    "READ COMMITTED: mỗi câu lệnh lấy snapshot mới",
    [
     "REPEATABLE READ",
     "SERIALIZABLE",
     "READ UNCOMMITTED"
    ],
    "Vì vậy dễ gặp non-repeatable read trong cùng transaction."
   ],
   [
    "Non-repeatable read là gì?",
    "Cùng một truy vấn trong một transaction trả hai kết quả khác nhau vì giao dịch khác commit chen vào",
    [
     "Đọc được dữ liệu chưa commit",
     "Hai transaction ghi cùng dòng",
     "Truy vấn bị lặp vô hạn"
    ],
    "REPEATABLE READ khắc phục bằng snapshot cố định."
   ],
   [
    "Cách đơn giản nhất để tránh lost update khi trừ số dư?",
    "Cập nhật tương đối trong một lệnh: SET balance = balance - n",
    [
     "Đọc ở app rồi SET balance = giá trị tính ở app",
     "Tăng pool kết nối",
     "Dùng READ UNCOMMITTED"
    ],
    "UPDATE tự chờ khóa dòng rồi đọc phiên bản mới nhất."
   ],
   [
    "Gặp lỗi SQLSTATE 40001 ở SERIALIZABLE thì làm gì?",
    "Chạy lại toàn bộ transaction (retry)",
    [
     "Bỏ qua và COMMIT",
     "Tắt SERIALIZABLE vĩnh viễn",
     "Khởi động lại server"
    ],
    "Đây là hành vi bình thường; giữ giao dịch ngắn để ít xung đột."
   ],
   [
    "Write skew là gì?",
    "Hai giao dịch đọc cùng dữ liệu rồi ghi vào các dòng khác nhau làm vi phạm quy tắc chung",
    [
     "Hai giao dịch ghi cùng một dòng",
     "Một giao dịch đọc dữ liệu chưa commit",
     "Mất kết nối giữa chừng"
    ],
    "SERIALIZABLE phát hiện và hủy một giao dịch."
   ]
  ]
 },
 {
  "day": 9,
  "short": "Ngày 9: Khóa, deadlock",
  "title": "PostgreSQL ngày 9: khóa (locking), deadlock và SKIP LOCKED",
  "dek": "FOR UPDATE, NOWAIT, SKIP LOCKED, mẫu rút tiền an toàn, hàng đợi công việc, deadlock, pg_blocking_pids và timeout.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "Khóa mức dòng",
    "body": [
     "UPDATE và DELETE tự khóa các dòng chúng sửa cho tới khi COMMIT. Khi cần đọc rồi quyết định ghi, hãy khóa ngay lúc đọc bằng FOR UPDATE.",
     {
      "tbl": [
       [
        "Mệnh đề",
        "Ý nghĩa"
       ],
       [
        "FOR UPDATE",
        "Khóa mạnh, chặn người khác sửa/xóa/khóa dòng này"
       ],
       [
        "FOR NO KEY UPDATE",
        "Như trên nhưng vẫn cho chèn dòng con tham chiếu (FK)"
       ],
       [
        "FOR SHARE",
        "Khóa chia sẻ: nhiều người cùng giữ, chặn sửa"
       ],
       [
        "NOWAIT",
        "Không chờ: dòng đang bị khóa thì báo lỗi ngay"
       ],
       [
        "SKIP LOCKED",
        "Bỏ qua các dòng đang bị khóa, lấy dòng còn lại"
       ]
      ]
     },
     {
      "pre": [
       "A: BEGIN;",
       "A: SELECT balance FROM wallets WHERE student_id = 1 FOR UPDATE;",
       "B: BEGIN;",
       "B: SELECT balance FROM wallets WHERE student_id = 1 FOR UPDATE NOWAIT;",
       "   ERROR: could not obtain lock on row in relation \"wallets\"",
       "B: ROLLBACK;",
       "B: SELECT student_id FROM wallets ORDER BY student_id FOR UPDATE SKIP LOCKED;",
       "   -- trả về 2, 3, 4 (bỏ qua ví 1 đang bị A giữ)",
       "A: ROLLBACK;"
      ],
      "cap": "Phiên A giữ khóa, phiên B thử NOWAIT và SKIP LOCKED"
     }
    ]
   },
   {
    "tag": "Mẫu thiết kế",
    "title": "Mẫu \"đọc, kiểm tra, ghi\" an toàn",
    "body": [
     "Cách đầy đủ dùng FOR UPDATE; cách gọn hơn không cần FOR UPDATE vì kiểm tra nằm ngay trong WHERE của một lệnh duy nhất.",
     {
      "pre": [
       "BEGIN;",
       "SELECT balance FROM wallets WHERE student_id = 1 FOR UPDATE;",
       "-- ứng dụng kiểm tra: balance &gt;= 100000 ?",
       "UPDATE wallets SET balance = balance - 100000 WHERE student_id = 1;",
       "COMMIT;"
      ],
      "cap": "Cách 1: khóa rồi kiểm tra ở ứng dụng"
     },
     {
      "pre": [
       "BEGIN;",
       "UPDATE wallets SET balance = balance - 100000",
       "WHERE student_id = 1 AND balance &gt;= 100000",
       "RETURNING balance;",
       "UPDATE wallets SET balance = balance - 900000",
       "WHERE student_id = 1 AND balance &gt;= 900000",
       "RETURNING balance;",
       "ROLLBACK;"
      ],
      "cap": "Cách 2: một lệnh, kiểm tra trong WHERE"
     },
     {
      "pre": [
       "  balance",
       "-----------",
       " 300000.00",
       "(1 row)",
       "UPDATE 1",
       "",
       "  balance",
       "---------",
       "(0 rows)",
       "UPDATE 0"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Lệnh thứ hai cập nhật 0 dòng (không đủ tiền): ứng dụng kiểm tra số dòng bị ảnh hưởng (rowCount) để biết thao tác có thành công không."
    ]
   },
   {
    "tag": "Mẫu thiết kế",
    "title": "Hàng đợi công việc với SKIP LOCKED",
    "body": [
     "Nhiều worker cùng gửi thông báo nhắc học phí; mỗi worker lấy một việc chưa xử lý và không được hai worker lấy trùng. FOR UPDATE SKIP LOCKED làm đúng việc đó mà không cần hệ thống queue riêng.",
     {
      "pre": [
       "CREATE TABLE notifications (",
       "    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
       "    student_id integer NOT NULL REFERENCES students (id),",
       "    message    text    NOT NULL,",
       "    status     text    NOT NULL DEFAULT 'pending'",
       "               CHECK (status IN ('pending', 'sent')),",
       "    created_at timestamptz NOT NULL DEFAULT now()",
       ");",
       "INSERT INTO notifications (student_id, message)",
       "SELECT id, 'Nhắc học phí tháng 12' FROM students WHERE id BETWEEN 1 AND 5 ORDER BY id;",
       "",
       "-- kết quả: CREATE TABLE / INSERT 0 5"
      ],
      "cap": "Bảng notifications"
     },
     {
      "pre": [
       "A: BEGIN;",
       "A: SELECT id, student_id FROM notifications WHERE status = 'pending' ORDER BY id LIMIT 2 FOR UPDATE SKIP LOCKED;   -- việc 1, 2",
       "B: BEGIN;",
       "B: (cùng câu trên)   -- việc 3, 4, vì bỏ qua hai dòng đang bị khóa",
       "A, B: COMMIT;"
      ],
      "cap": "Hai worker lấy việc không trùng"
     },
     {
      "pre": [
       "WITH job AS (",
       "    SELECT id FROM notifications",
       "    WHERE status = 'pending'",
       "    ORDER BY id LIMIT 2",
       "    FOR UPDATE SKIP LOCKED",
       ")",
       "UPDATE notifications n SET status = 'sent'",
       "FROM job WHERE n.id = job.id",
       "RETURNING n.id, n.student_id, n.status;"
      ],
      "cap": "Gộp lấy việc và đánh dấu trong một lệnh"
     },
     {
      "pre": [
       " id | student_id | status",
       "----+------------+--------",
       "  1 |          1 | sent",
       "  2 |          2 | sent",
       "UPDATE 2"
      ],
      "cap": "Kết quả mong đợi"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Deadlock",
    "body": [
     "Deadlock xảy ra khi hai giao dịch chờ nhau: A giữ khóa X chờ Y, B giữ Y chờ X. PostgreSQL tự phát hiện (sau deadlock_timeout, mặc định 1 giây) và hủy một bên bằng lỗi \"deadlock detected\". Bên nào bị hủy không cố định, nên ứng dụng phải sẵn sàng thử lại.",
     {
      "pre": [
       "A: UPDATE wallets SET balance = balance - 1 WHERE student_id = 1;",
       "B: UPDATE wallets SET balance = balance - 1 WHERE student_id = 2;",
       "A: UPDATE wallets SET balance = balance + 1 WHERE student_id = 2;   -- chờ B",
       "B: UPDATE wallets SET balance = balance + 1 WHERE student_id = 1;   -- chờ A, sau ~1 giây: ERROR: deadlock detected"
      ],
      "cap": "Kịch bản deadlock"
     },
     "Cách phòng tốt nhất: mọi giao dịch khóa các dòng theo cùng một thứ tự (ví dụ luôn theo student_id tăng dần).",
     {
      "pre": [
       "BEGIN;",
       "SELECT 1 FROM wallets WHERE student_id IN (1, 2)",
       "ORDER BY student_id FOR UPDATE;",
       "-- bây giờ mới cập nhật cả hai ví, theo thứ tự nào cũng an toàn",
       "COMMIT;"
      ],
      "cap": "Khóa theo thứ tự cố định"
     }
    ]
   },
   {
    "tag": "Công cụ",
    "title": "Quan sát khóa và timeout phòng ngừa",
    "body": [
     "Khi nghi có giao dịch treo, chạy ở một phiên thứ ba:",
     {
      "pre": [
       "SELECT pid, state, wait_event_type, wait_event,",
       "       pg_blocking_pids(pid) AS bi_chan_boi,",
       "       left(query, 40) AS query",
       "FROM pg_stat_activity",
       "WHERE datname = 'edutrack' AND pid &lt;&gt; pg_backend_pid();"
      ],
      "cap": "pg_stat_activity + pg_blocking_pids"
     },
     {
      "tbl": [
       [
        "Phần",
        "Ý nghĩa"
       ],
       [
        "state",
        "active (đang chạy), idle (rảnh), idle in transaction (mở transaction nhưng không làm gì, thủ phạm hay gặp)"
       ],
       [
        "wait_event_type = Lock",
        "Phiên này đang chờ một khóa"
       ],
       [
        "pg_blocking_pids(pid)",
        "Danh sách pid các phiên đang chặn phiên này"
       ]
      ]
     },
     "Hủy truy vấn của kẻ chặn bằng SELECT pg_cancel_backend(pid); ngắt hẳn kết nối bằng SELECT pg_terminate_backend(pid); (chỉ khi cần).",
     {
      "pre": [
       "SET lock_timeout = '3s';",
       "SET idle_in_transaction_session_timeout = '60s';",
       "SHOW lock_timeout;   -- 3s",
       "ALTER ROLE duongpd SET lock_timeout = '5s';   -- đặt vĩnh viễn cho một role"
      ],
      "cap": "Timeout phòng ngừa"
     },
     {
      "note": "lock_timeout khiến lệnh bỏ cuộc sau 3 giây thay vì chờ mãi (ALTER TABLE chờ rất lâu: đặt lock_timeout trước DDL rồi thử lại). idle_in_transaction_session_timeout tự ngắt phiên mở transaction mà để không.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 9)",
    "body": [
     {
      "ul": [
       "Bài 1: dùng FOR UPDATE trong transaction để khóa ví học sinh 2, hiển thị số dư rồi rollback.",
       "Bài 2: viết lệnh rút tiền an toàn: trừ 500000 từ ví học sinh 3 chỉ khi đủ, trả về số dư mới hoặc không dòng nào (ví chỉ có 140000).",
       "Bài 3: lấy 1 việc pending còn lại trong notifications và đánh dấu sent bằng CTE + SKIP LOCKED.",
       "Bài 4: đếm số việc theo trạng thái trong notifications."
      ]
     },
     {
      "pre": [
       "BEGIN;",
       "SELECT student_id, balance FROM wallets WHERE student_id = 2 FOR UPDATE;",
       "ROLLBACK;"
      ],
      "cap": "Đáp án bài 1 (số dư 180000.00)"
     },
     {
      "pre": [
       "UPDATE wallets SET balance = balance - 500000",
       "WHERE student_id = 3 AND balance &gt;= 500000",
       "RETURNING balance;"
      ],
      "cap": "Đáp án bài 2 (0 rows, UPDATE 0)"
     },
     {
      "pre": [
       "WITH job AS (",
       "    SELECT id FROM notifications WHERE status = 'pending'",
       "    ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED",
       ")",
       "UPDATE notifications n SET status = 'sent'",
       "FROM job WHERE n.id = job.id",
       "RETURNING n.id, n.status;"
      ],
      "cap": "Đáp án bài 3 (ví dụ trả về id 3, sent)"
     },
     {
      "pre": [
       "SELECT status, count(*) FROM notifications GROUP BY status ORDER BY status;"
      ],
      "cap": "Đáp án bài 4 (pending 2, sent 3)"
     },
     {
      "tbl": [
       [
        "Triệu chứng",
        "Cách xử lý"
       ],
       [
        "ERROR: deadlock detected",
        "Khóa theo thứ tự cố định; giữ transaction ngắn; retry"
       ],
       [
        "could not obtain lock on row ...",
        "NOWAIT gặp dòng bị khóa: thử lại sau hoặc dùng SKIP LOCKED"
       ],
       [
        "canceling statement due to lock timeout",
        "Tìm kẻ chặn bằng pg_blocking_pids"
       ],
       [
        "UPDATE treo mãi",
        "Có phiên idle in transaction giữ khóa: pg_terminate_backend(pid), đặt timeout"
       ],
       [
        "Hai worker xử lý cùng một việc",
        "Lấy việc không có FOR UPDATE SKIP LOCKED: dùng mẫu hàng đợi"
       ]
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "FOR UPDATE NOWAIT khác FOR UPDATE thường thế nào?",
    "NOWAIT báo lỗi ngay khi dòng đang bị khóa thay vì chờ",
    [
     "NOWAIT bỏ qua dòng bị khóa",
     "NOWAIT không khóa dòng",
     "NOWAIT chỉ dùng cho DELETE"
    ],
    "Bỏ qua dòng bị khóa là việc của SKIP LOCKED."
   ],
   [
    "FOR UPDATE SKIP LOCKED phù hợp nhất với việc gì?",
    "Hàng đợi công việc: nhiều worker lấy việc không trùng nhau",
    [
     "Báo cáo doanh thu",
     "Tạo index",
     "Sao lưu database"
    ],
    "Mỗi worker bỏ qua các dòng đã bị worker khác khóa."
   ],
   [
    "Cách rút tiền an toàn chỉ bằng một lệnh là gì?",
    "UPDATE ... SET balance = balance - x WHERE ... AND balance &gt;= x RETURNING balance, rồi kiểm tra số dòng",
    [
     "Đọc số dư ở app rồi ghi lại",
     "SELECT * rồi UPDATE sau 1 giây",
     "Tắt ràng buộc CHECK"
    ],
    "0 dòng bị ảnh hưởng nghĩa là không đủ tiền."
   ],
   [
    "Cách phòng deadlock tốt nhất?",
    "Mọi giao dịch khóa dòng theo cùng một thứ tự cố định",
    [
     "Tăng deadlock_timeout",
     "Dùng READ UNCOMMITTED",
     "Mở transaction thật lâu"
    ],
    "Kèm giữ transaction ngắn và retry khi gặp deadlock."
   ],
   [
    "Tìm phiên đang chặn một phiên khác bằng gì?",
    "pg_stat_activity kết hợp pg_blocking_pids(pid)",
    [
     "\\dt",
     "EXPLAIN",
     "pg_dump"
    ],
    "Phiên idle in transaction là thủ phạm hay gặp."
   ],
   [
    "lock_timeout dùng để làm gì?",
    "Lệnh bỏ cuộc sau một khoảng chờ khóa thay vì chờ mãi",
    [
     "Tự ngắt phiên mở transaction mà để không",
     "Giới hạn thời gian chạy của mọi truy vấn",
     "Đặt thời gian sống của khóa vĩnh viễn"
    ],
    "Còn idle_in_transaction_session_timeout mới tự ngắt phiên để không."
   ]
  ]
 },
 {
  "day": 10,
  "short": "Ngày 10: View, Materialized View",
  "title": "PostgreSQL ngày 10: View và Materialized View",
  "dek": "Tạo view, view che cột, view cập nhật được với CHECK OPTION, materialized view, REFRESH CONCURRENTLY và cách chọn.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "VIEW: truy vấn có tên lưu trong database",
    "body": [
     "View không lưu dữ liệu: nó lưu câu truy vấn, mỗi lần SELECT từ view thì truy vấn chạy lại trên dữ liệu hiện tại. Dùng để gói truy vấn phức tạp hoặc chỉ lộ các cột cần thiết.",
     {
      "pre": [
       "CREATE VIEW v_student_balance AS",
       "WITH phai_thu AS (",
       "    SELECT a.student_id, sum(c.fee_per_session) AS tien",
       "    FROM attendance a",
       "    JOIN sessions se ON se.id = a.session_id",
       "    JOIN classes c    ON c.id = se.class_id",
       "    WHERE a.present",
       "    GROUP BY a.student_id",
       "), da_dong AS (",
       "    SELECT student_id, sum(amount) AS tien FROM payments GROUP BY student_id",
       ")",
       "SELECT s.id AS student_id, s.full_name,",
       "       COALESCE(pt.tien, 0) AS phai_thu,",
       "       COALESCE(dd.tien, 0) AS da_dong,",
       "       COALESCE(dd.tien, 0) - COALESCE(pt.tien, 0) AS so_du",
       "FROM students s",
       "LEFT JOIN phai_thu pt ON pt.student_id = s.id",
       "LEFT JOIN da_dong dd ON dd.student_id = s.id;"
      ],
      "cap": "View số dư công nợ"
     },
     {
      "pre": [
       "SELECT * FROM v_student_balance WHERE so_du &lt; 0 OR phai_thu = 0 ORDER BY student_id;"
      ],
      "cap": "Dùng view"
     },
     {
      "pre": [
       " student_id |    full_name     | phai_thu | da_dong |    so_du",
       "------------+------------------+-----------+---------+------------",
       "          5 | Hoàng Khánh Linh | 400000.00 |       0 | -400000.00",
       "          9 | Ngô Phương Thảo |          0 |       0 |          0"
      ],
      "cap": "Kết quả mong đợi (2 dòng)"
     },
     "Xem định nghĩa bằng \\d+ v_student_balance hoặc pg_get_viewdef('v_student_balance'::regclass, true). Sửa view dùng CREATE OR REPLACE VIEW (chỉ được thêm cột ở cuối, không đổi tên/kiểu cột cũ)."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "View che dữ liệu và view cập nhật được",
    "body": [
     "Cấp quyền cho role chỉ đọc view (không đọc bảng gốc) là cách phổ biến để giới hạn dữ liệu lộ ra (gặp lại ở Giai đoạn 4).",
     {
      "pre": [
       "CREATE VIEW v_students_public AS",
       "SELECT id, student_code, full_name, grade FROM students;",
       "SELECT * FROM v_students_public WHERE id &lt;= 3 ORDER BY id;   -- 3 dòng: HS2026001..003"
      ],
      "cap": "View che cột"
     },
     "View đơn giản (một bảng, không GROUP BY/DISTINCT) tự cập nhật được: INSERT/UPDATE/DELETE trên view thực chất sửa bảng gốc. WITH CHECK OPTION đảm bảo dòng sau khi sửa vẫn nằm trong view.",
     {
      "pre": [
       "CREATE VIEW v_classes_math AS",
       "SELECT id, name, subject, tutor_id, fee_per_session",
       "FROM classes WHERE subject = 'math'",
       "WITH CHECK OPTION;",
       "",
       "BEGIN;",
       "UPDATE v_classes_math SET fee_per_session = 210000 WHERE id = 1",
       "RETURNING id, fee_per_session;                       -- OK: 1 | 210000.00",
       "UPDATE v_classes_math SET subject = 'physics' WHERE id = 1;",
       "-- ERROR: new row violates check option for view \"v_classes_math\"",
       "ROLLBACK;"
      ],
      "cap": "WITH CHECK OPTION"
     },
     "Lệnh sau bị từ chối vì sau khi đổi, lớp sẽ không còn thỏa subject = 'math' (rời khỏi view)."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "MATERIALIZED VIEW: lưu sẵn kết quả",
    "body": [
     "Khi truy vấn nặng mà dữ liệu không cần tức thời, lưu sẵn kết quả vào đĩa như một bảng. Ví dụ báo cáo doanh thu theo tháng và phương thức từ payments_big (100.000 dòng).",
     {
      "pre": [
       "CREATE MATERIALIZED VIEW mv_monthly_revenue AS",
       "SELECT date_trunc('month', paid_at)::date AS thang,",
       "       method,",
       "       count(*)    AS so_phieu,",
       "       sum(amount) AS doanh_thu",
       "FROM payments_big",
       "GROUP BY 1, 2;",
       "CREATE UNIQUE INDEX mv_monthly_revenue_uq ON mv_monthly_revenue (thang, method);",
       "",
       "-- kết quả: SELECT 33 / CREATE INDEX"
      ],
      "cap": "Tạo materialized view + UNIQUE index"
     },
     {
      "pre": [
       "SELECT thang, method, so_phieu, doanh_thu FROM mv_monthly_revenue",
       "WHERE thang = '2026-03-01' ORDER BY method;"
      ],
      "cap": "Đọc nhanh như bảng nhỏ"
     },
     {
      "pre": [
       "    thang    |  method  | so_phieu | doanh_thu",
       "------------+----------+----------+------------",
       " 2026-03-01 | cash     |     3030 | 1666500000",
       " 2026-03-01 | momo     |     3333 | 1969500000",
       " 2026-03-01 | transfer |     3030 | 1666500000"
      ],
      "cap": "Kết quả mong đợi (3 dòng)"
     },
     "Dữ liệu đứng yên tại thời điểm tạo cho tới khi làm mới: thêm một phiếu 1.000.000 vào payments_big thì view cũ vẫn ra 1666500000 còn bảng thật ra 1667500000.",
     {
      "note": "PostgreSQL không tự làm mới materialized view. Cần lên lịch: pg_cron, job NestJS (@Cron) hoặc cron hệ điều hành gọi psql -c \"REFRESH MATERIALIZED VIEW CONCURRENTLY ...\". Làm mới ban đêm là mẫu phổ biến cho báo cáo doanh thu.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "REFRESH và REFRESH CONCURRENTLY",
    "body": [
     {
      "tbl": [
       [
        "Lệnh",
        "Cách hoạt động",
        "Đánh đổi"
       ],
       [
        "REFRESH MATERIALIZED VIEW mv",
        "Khóa chặn đọc trong lúc dựng lại",
        "Nhanh hơn, nhưng người đọc phải chờ"
       ],
       [
        "REFRESH MATERIALIZED VIEW CONCURRENTLY mv",
        "Dựng bản mới, so sánh rồi áp dụng chênh lệch; không chặn đọc",
        "Chậm hơn; bắt buộc có UNIQUE index"
       ]
      ]
     },
     {
      "pre": [
       "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_monthly_revenue;",
       "SELECT count(*) AS so_dong FROM mv_monthly_revenue;   -- 33"
      ],
      "cap": "Làm mới không chặn đọc"
     }
    ]
   },
   {
    "tag": "So sánh",
    "title": "Chọn view hay materialized view?",
    "body": [
     {
      "tbl": [
       [
        "Tiêu chí",
        "VIEW",
        "MATERIALIZED VIEW"
       ],
       [
        "Lưu dữ liệu",
        "Không",
        "Có (chiếm dung lượng)"
       ],
       [
        "Độ mới",
        "Luôn mới nhất",
        "Cũ cho đến lần refresh"
       ],
       [
        "Tốc độ đọc",
        "Bằng truy vấn gốc",
        "Nhanh (như bảng)"
       ],
       [
        "Đánh index",
        "Không (index nằm ở bảng gốc)",
        "Có"
       ],
       [
        "Dùng khi",
        "Gói logic, che cột, truy vấn nhẹ",
        "Báo cáo nặng, chấp nhận dữ liệu trễ"
       ]
      ]
     },
     {
      "tbl": [
       [
        "Lỗi thường gặp",
        "Cách xử lý"
       ],
       [
        "cannot change name of view column ...",
        "Chỉ thêm cột cuối; hoặc DROP VIEW rồi tạo lại"
       ],
       [
        "cannot drop table ... other objects depend on it",
        "DROP VIEW trước, hoặc DROP ... CASCADE (cẩn thận)"
       ],
       [
        "cannot refresh materialized view concurrently",
        "Thiếu UNIQUE index: CREATE UNIQUE INDEX trên cột định danh dòng"
       ],
       [
        "materialized view has not been populated",
        "Tạo WITH NO DATA rồi chưa refresh: REFRESH MATERIALIZED VIEW mv;"
       ],
       [
        "Views containing GROUP BY are not automatically updatable",
        "Sửa bảng gốc, hoặc dùng trigger INSTEAD OF (ngày 13)"
       ],
       [
        "Báo cáo từ mv ra số cũ",
        "Chưa lên lịch refresh: đặt job refresh định kỳ"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 10)",
    "body": [
     {
      "ul": [
       "Bài 1: tạo view v_class_summary gồm class_id, tên lớp, tên gia sư, số học sinh đã ghi danh (enrollments), số buổi done; không để mất lớp chưa có buổi nào. Sau đó SELECT * sắp theo class_id.",
       "Bài 2: dùng pg_get_viewdef in định nghĩa của v_students_public.",
       "Bài 3: tạo materialized view mv_student_attendance (số buổi có mặt, vắng mỗi học sinh), UNIQUE index trên student_id, rồi làm mới CONCURRENTLY."
      ]
     },
     {
      "pre": [
       "CREATE VIEW v_class_summary AS",
       "SELECT c.id AS class_id, c.name AS lop, t.full_name AS gia_su,",
       "       (SELECT count(*) FROM enrollments e",
       "        WHERE e.class_id = c.id) AS so_hs,",
       "       (SELECT count(*) FROM sessions s",
       "        WHERE s.class_id = c.id AND s.status = 'done') AS so_buoi_done",
       "FROM classes c JOIN tutors t ON t.id = c.tutor_id;",
       "SELECT * FROM v_class_summary ORDER BY class_id;"
      ],
      "cap": "Đáp án bài 1"
     },
     {
      "pre": [
       " class_id |          lop         |     gia_su      | so_hs | so_buoi_done",
       "----------+---------------------+-----------------+-------+--------------",
       "        1 | Toán 9 - Nhóm A     | Phan Đăng Dương |     2 |            3",
       "        2 | Vật lý 11 - Nhóm B | Phan Đăng Dương |      2 |            2",
       "        3 | Toán 12 - Luyện thi | Lê Hoàng Nam    |     2 |            2",
       "        4 | Tiếng Anh 10        | Lê Hoàng Nam    |     3 |            2",
       "        5 | Vật lý 12 - Cấp tốc | Phan Đăng Dương |     0 |            0"
      ],
      "cap": "Kết quả mong đợi bài 1 (5 dòng)"
     },
     {
      "pre": [
       "SELECT pg_get_viewdef('v_students_public'::regclass, true);"
      ],
      "cap": "Đáp án bài 2"
     },
     {
      "pre": [
       "CREATE MATERIALIZED VIEW mv_student_attendance AS",
       "SELECT student_id,",
       "       count(*) FILTER (WHERE present)     AS co_mat,",
       "       count(*) FILTER (WHERE NOT present) AS vang",
       "FROM attendance GROUP BY student_id;",
       "CREATE UNIQUE INDEX mv_student_attendance_uq ON mv_student_attendance (student_id);",
       "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_student_attendance;",
       "SELECT * FROM mv_student_attendance ORDER BY student_id LIMIT 5;   -- SELECT 8 lúc tạo"
      ],
      "cap": "Đáp án bài 3"
     },
     {
      "ul": [
       "Tạo được view và giải thích view không lưu dữ liệu.",
       "Biết WITH CHECK OPTION làm gì.",
       "Tạo, đánh index và REFRESH CONCURRENTLY được materialized view.",
       "Chọn đúng giữa view và materialized view theo yêu cầu độ mới."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "View có lưu dữ liệu không?",
    "Không, chỉ lưu câu truy vấn và chạy lại mỗi lần SELECT",
    [
     "Có, như một bảng",
     "Chỉ lưu khi có index",
     "Lưu một nửa dữ liệu"
    ],
    "Vì vậy view luôn cho dữ liệu mới nhất."
   ],
   [
    "WITH CHECK OPTION làm gì?",
    "Từ chối INSERT/UPDATE qua view nếu dòng sau khi sửa không còn thỏa điều kiện của view",
    [
     "Tăng tốc view",
     "Cho phép view có GROUP BY cập nhật được",
     "Tự refresh view"
    ],
    "Ví dụ đổi subject khỏi 'math' trên v_classes_math bị chặn."
   ],
   [
    "CREATE OR REPLACE VIEW cho phép thay đổi gì?",
    "Chỉ thêm cột ở cuối, không đổi tên/kiểu cột cũ",
    [
     "Đổi tên mọi cột",
     "Đổi kiểu mọi cột",
     "Xóa cột tùy ý"
    ],
    "Muốn đổi khác thì DROP VIEW rồi tạo lại."
   ],
   [
    "REFRESH MATERIALIZED VIEW CONCURRENTLY yêu cầu điều kiện gì?",
    "Phải có UNIQUE index trên materialized view",
    [
     "View phải rỗng",
     "Phải có trigger",
     "Phải là superuser"
    ],
    "Đổi lại không chặn người đọc nhưng chậm hơn."
   ],
   [
    "Materialized view tự cập nhật khi bảng gốc đổi không?",
    "Không, phải REFRESH (lên lịch bằng pg_cron, @Cron hoặc cron hệ điều hành)",
    [
     "Có, ngay lập tức",
     "Có, sau mỗi COMMIT",
     "Chỉ khi restart server"
    ],
    "Nên đặt job làm mới định kỳ, ví dụ ban đêm."
   ],
   [
    "Khi nào nên chọn materialized view thay vì view?",
    "Báo cáo nặng mà chấp nhận dữ liệu trễ, cần đánh index",
    [
     "Truy vấn nhẹ cần luôn mới",
     "Chỉ để che cột",
     "Khi cần INSERT qua view"
    ],
    "View hợp để gói logic, che cột, truy vấn nhẹ."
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
