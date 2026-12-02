(function (G) {
'use strict';
/* Chương 10 (nhóm "PostgreSQL GĐ3: Performance"): bài ngày 1-5 của tài liệu "PostgreSQL từ Core đến Advanced - Giai đoạn 3: Indexing và Performance"
   (schema EduTrack, bảng thực hành lab_students / lab_attendance, container pg-edutrack, database edutrack).
   Mỗi bài: lý thuyết theo ngày, bài tập tự làm có đáp án và quiz. Lab SQL chưa có: học viên tự gõ trong psql thật. Dữ liệu nằm trong DATA (JSON). */
var C = G.COURSE;
var GROUP = 'PostgreSQL GĐ3: Performance';
var DATA = [
 {
  "day": 1,
  "short": "Ngày 1: Bộ dữ liệu, đọc kế hoạch",
  "title": "Hiệu năng ngày 1: bộ dữ liệu thực hành và đọc kế hoạch EXPLAIN",
  "dek": "Tạo lab_students (50.000 dòng) và lab_attendance (500.000 dòng), các giai đoạn xử lý truy vấn, đọc cost/rows/width và thống kê của planner.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Mục tiêu và vì sao cần bảng lab_",
    "body": [
     "Bảng EduTrack thật chỉ có vài chục dòng nên index chưa có tác dụng. Ta tạo hai bảng riêng (tiền tố lab_) với dữ liệu sinh xác định (không dùng random()) để bạn và tài liệu có cùng dữ liệu: lab_students mô phỏng danh sách học sinh toàn hệ thống, lab_attendance mô phỏng điểm danh nhiều năm.",
     {
      "ul": [
       "Hiểu các giai đoạn xử lý một truy vấn: parse, rewrite, plan, execute.",
       "Đọc các con số cost, rows, width trong kết quả EXPLAIN.",
       "Hiểu vì sao cần ANALYZE để planner có thống kê."
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Tạo bộ dữ liệu lab_setup.sql",
    "body": [
     "Lưu nội dung sau vào ~/postgres-learning/sql/lab_setup.sql rồi chạy bằng pgf < sql/lab_setup.sql (mất vài giây đến vài chục giây).",
     {
      "pre": [
       "CREATE TABLE lab_students (",
       "    id integer PRIMARY KEY,",
       "    student_code text NOT NULL,",
       "    full_name text NOT NULL,",
       "    grade smallint NOT NULL,",
       "    school text NOT NULL,",
       "    city text NOT NULL,",
       "    status text NOT NULL,",
       "    profile jsonb NOT NULL,",
       "    tags text[] NOT NULL,",
       "    created_at timestamptz NOT NULL",
       ");",
       "INSERT INTO lab_students",
       "SELECT g,",
       "       'HS' || lpad(g::text, 6, '0'),",
       "       (ARRAY['Nguyễn','Trần','Lê','Phạm','Hoàng','Vũ','Đặng','Bùi','Đỗ','Ngô'])[1 + g % 10]",
       "         || ' ' ||",
       "       (ARRAY['Văn','Thị','Minh','Quốc','Gia','Thu','Bảo','Anh'])[1 + (g / 10) % 8]",
       "         || ' ' ||",
       "       (ARRAY['An','Bình','Chi','Dũng','Hà','Huy','Khoa','Lan','Linh','Nam',",
       "              'Phúc','Quân','Trang','Tú','Việt'])[1 + (g / 80) % 15],",
       "       6 + g % 7,",
       "       'THPT số ' || (1 + g % 120),",
       "       (ARRAY['Hà Nội','Hải Phòng','Đà Nẵng','Huế','Cần Thơ','TP.HCM'])[1 + g % 6],",
       "       CASE WHEN g % 20 = 0 THEN 'inactive' ELSE 'active' END,",
       "       jsonb_build_object('goal', (ARRAY['thi-chuyen','thi-dh','cai-thien','ielts'])[1 + g % 4],",
       "                          'level', g % 5),",
       "       CASE g % 4 WHEN 0 THEN ARRAY['toan'] WHEN 1 THEN ARRAY['ly','toan']",
       "                  WHEN 2 THEN ARRAY['anh'] ELSE ARRAY['hoa','ly'] END,",
       "       timestamptz '2025-01-01 08:00+07' + (g % 700) * interval '1 day'",
       "                                          + (g % 1440) * interval '1 minute'",
       "FROM generate_series(1, 50000) g;",
       "",
       "CREATE TABLE lab_attendance (",
       "    id integer PRIMARY KEY,",
       "    student_id integer NOT NULL,",
       "    class_id integer NOT NULL,",
       "    session_date date NOT NULL,",
       "    present boolean NOT NULL,",
       "    score numeric(4,2),",
       "    note text",
       ");",
       "INSERT INTO lab_attendance",
       "SELECT g,",
       "       1 + (g::bigint * 7919 % 50000)::int,",
       "       1 + g % 200,",
       "       date '2025-01-01' + (g / 700),",
       "       g % 9 <> 0,",
       "       CASE WHEN g % 3 = 0 THEN round((4 + (g % 61) / 10.0)::numeric, 2) END,",
       "       CASE WHEN g % 50 = 0 THEN 'Học sinh nghỉ có phép, phụ huynh báo trước' END",
       "FROM generate_series(1, 500000) g;",
       "",
       "VACUUM ANALYZE lab_students;",
       "VACUUM ANALYZE lab_attendance;"
      ],
      "cap": "lab_setup.sql"
     },
     {
      "pre": [
       "CREATE TABLE",
       "INSERT 0 50000",
       "CREATE TABLE",
       "INSERT 0 500000",
       "VACUUM",
       "VACUUM"
      ],
      "cap": "Kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "generate_series(1, 500000) g",
        "Sinh các số 1 đến 500000, mỗi số là một dòng; mọi cột tính từ g nên kết quả luôn giống nhau."
       ],
       [
        "g::bigint * 7919 % 50000",
        "Phân tán student_id đều trong 1..50000; ép bigint để phép nhân không tràn integer."
       ],
       [
        "g % 9 <> 0",
        "Khoảng 1/9 dòng vắng mặt (present = false): dữ liệu lệch, dùng cho index một phần."
       ],
       [
        "CASE WHEN g % 3 = 0 ...",
        "Cột score có NULL ở khoảng 2/3 số dòng."
       ],
       [
        "VACUUM ANALYZE",
        "Dọn dẹp và thu thập thống kê để planner ước lượng đúng."
       ]
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Kiểm tra dữ liệu vừa nạp",
    "body": [
     {
      "pre": [
       "SELECT 'lab_students' AS bang, count(*) AS so_dong,",
       "       pg_size_pretty(pg_total_relation_size('lab_students')) AS dung_luong",
       "FROM lab_students",
       "UNION ALL",
       "SELECT 'lab_attendance', count(*),",
       "       pg_size_pretty(pg_total_relation_size('lab_attendance'))",
       "FROM lab_attendance;"
      ],
      "cap": "SQL"
     },
     {
      "pre": [
       "      bang      | so_dong | dung_luong",
       "----------------+---------+------------",
       " lab_students   |   50000 | 10088 kB",
       " lab_attendance |  500000 | 36 MB"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Mỗi student_id xuất hiện đúng 10 lần (500.000 chia 50.000 học sinh), mỗi class_id có 2.500 dòng.",
     {
      "pre": [
       "SELECT count(DISTINCT student_id) AS so_hs, count(DISTINCT class_id) AS so_lop,",
       "       min(session_date), max(session_date)",
       "FROM lab_attendance;"
      ],
      "cap": "SQL"
     },
     {
      "pre": [
       " so_hs | so_lop |    min     |    max",
       "-------+--------+------------+------------",
       " 50000 |    200 | 2025-01-01 | 2026-12-16"
      ],
      "cap": "Kết quả mong đợi"
     },
     {
      "pre": [
       "SELECT id, student_code, full_name, grade, city, status",
       "FROM lab_students WHERE id IN (1, 2, 3) ORDER BY id;",
       "",
       " id | student_code |  full_name  | grade |   city    | status",
       "----+--------------+-------------+-------+-----------+--------",
       "  1 | HS000001     | Trần Văn An |     7 | Hải Phòng | active",
       "  2 | HS000002     | Lê Văn An   |     8 | Đà Nẵng   | active",
       "  3 | HS000003     | Phạm Văn An |     9 | Huế       | active"
      ],
      "cap": "Dòng mẫu"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Một truy vấn đi qua những giai đoạn nào",
    "body": [
     {
      "tbl": [
       [
        "Giai đoạn",
        "Việc làm",
        "Liên quan tối ưu"
       ],
       [
        "Parse",
        "Kiểm tra cú pháp, tên bảng/cột",
        "Lỗi cú pháp xuất hiện ở đây"
       ],
       [
        "Rewrite",
        "Thay view bằng truy vấn gốc, áp quy tắc",
        "View được \"mở\" thành truy vấn"
       ],
       [
        "Plan",
        "Planner chọn kế hoạch rẻ nhất dựa trên thống kê và chi phí ước lượng",
        "Nơi index được chọn hay bỏ; EXPLAIN cho xem kế hoạch này"
       ],
       [
        "Execute",
        "Chạy đúng kế hoạch đã chọn",
        "EXPLAIN ANALYZE đo ở đây"
       ]
      ]
     },
     "EXPLAIN không chạy truy vấn, chỉ cho biết planner dự định làm gì và tin rằng nó tốn bao nhiêu. Việc \"index có được dùng không\" là quyết định của planner dựa trên chi phí, không phải lệnh cứng của bạn."
    ]
   },
   {
    "tag": "Quy trình",
    "title": "EXPLAIN đầu tiên và công thức cost",
    "body": [
     "Tạm tắt thực thi song song cho kế hoạch dễ đọc (SET chỉ có hiệu lực trong phiên psql hiện tại):",
     {
      "pre": [
       "SET max_parallel_workers_per_gather = 0;",
       "EXPLAIN SELECT * FROM lab_attendance WHERE student_id = 4242;",
       "",
       " Seq Scan on lab_attendance (cost=0.00..9500.00 rows=10 width=78)",
       "   Filter: (student_id = 4242)"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Phần",
        "Ý nghĩa"
       ],
       [
        "Seq Scan on lab_attendance",
        "Đọc tuần tự toàn bảng (chưa có index nào ngoài khóa chính)."
       ],
       [
        "cost=0.00..9500.00",
        "Chi phí trả dòng đầu (startup) và chi phí trả hết (total); đơn vị tùy ý, không phải mili-giây."
       ],
       [
        "rows=10",
        "Số dòng planner ước lượng thỏa điều kiện."
       ],
       [
        "width=78",
        "Kích thước trung bình mỗi dòng kết quả, tính bằng byte."
       ],
       [
        "Filter: (...)",
        "Điều kiện áp dụng cho từng dòng đọc được."
       ]
      ]
     },
     "Cost của Seq Scan xấp xỉ: relpages x 1,0 + reltuples x 0,01 + reltuples x 0,0025 (các hằng số seq_page_cost, cpu_tuple_cost, cpu_operator_cost). Tự kiểm:",
     {
      "pre": [
       "SELECT relname, relpages, reltuples::bigint AS so_dong_uoc_tinh",
       "FROM pg_class WHERE relname IN ('lab_students', 'lab_attendance');",
       "-- lab_students 1117 / 50000; lab_attendance 3250 / 500000",
       "",
       "SELECT current_setting('seq_page_cost') AS seq_page_cost,",
       "       current_setting('random_page_cost') AS random_page_cost,",
       "       current_setting('cpu_tuple_cost') AS cpu_tuple_cost,",
       "       current_setting('cpu_operator_cost') AS cpu_operator_cost;",
       "-- 1 | 4 | 0.01 | 0.0025",
       "",
       "SELECT relpages * 1.0 + reltuples * 0.01 + reltuples * 0.0025 AS cost_tinh_tay",
       "FROM pg_class WHERE relname = 'lab_attendance';",
       "-- 9500"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     {
      "note": "Các số cụ thể có thể khác trên máy bạn. relpages là số trang 8KB, reltuples là số dòng ước lượng.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Thống kê: nguyên liệu của planner",
    "body": [
     "Planner không nhìn dữ liệu thật khi lập kế hoạch; nó dùng thống kê do ANALYZE thu thập (lấy mẫu ngẫu nhiên).",
     {
      "pre": [
       "SELECT attname, n_distinct, null_frac, correlation",
       "FROM pg_stats",
       "WHERE tablename = 'lab_attendance'",
       "  AND attname IN ('student_id', 'class_id', 'present', 'score')",
       "ORDER BY attname;",
       "",
       "  attname   | n_distinct | null_frac | correlation",
       "------------+------------+-----------+---------------",
       " class_id   |        200 |         0 |   0.008242246",
       " present    |          2 |         0 |     0.8044397",
       " score      |         61 | 0.66566664 |  0.025616664",
       " student_id |   -0.10064 |         0 | -0.0016543276"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Cột thống kê",
        "Ý nghĩa"
       ],
       [
        "n_distinct",
        "Số giá trị khác nhau. Số âm nghĩa là tỷ lệ (-1 = mọi giá trị đều khác nhau)."
       ],
       [
        "null_frac",
        "Tỷ lệ NULL của cột; score có khoảng 2/3 NULL."
       ],
       [
        "correlation",
        "Mức khớp giữa thứ tự vật lý của dòng và thứ tự giá trị cột (-1 đến 1); gần 1 hoặc -1 nghĩa là dữ liệu gần như đã sắp theo cột này."
       ],
       [
        "most_common_vals / histogram_bounds",
        "Giá trị phổ biến nhất và biểu đồ phân bố, dùng ước lượng số dòng cho điều kiện cụ thể."
       ]
      ]
     },
     {
      "pre": [
       "SELECT most_common_vals, most_common_freqs FROM pg_stats",
       "WHERE tablename = 'lab_attendance' AND attname = 'present';",
       "",
       " most_common_vals | most_common_freqs",
       "------------------+-------------------",
       " {t,f}            | {0.8899,0.1101}"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Khoảng 11% dòng có present = false, điều này quyết định cách planner xử lý WHERE present = false ở các ngày sau.",
     {
      "note": "Sau khi nạp hoặc đổi nhiều dữ liệu, chạy ANALYZE ten_bang; để cập nhật thống kê. Autovacuum/autoanalyze tự làm nhưng ngay sau khi nạp hàng loạt hãy tự chạy để kế hoạch đúng ngay.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Bảng xử lý lỗi thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: integer out of range khi chạy lab_setup.sql",
        "Nhân g * 7919 tràn kiểu integer",
        "Ép g::bigint * 7919 như file mẫu"
       ],
       [
        "ERROR: relation \"lab_students\" already exists",
        "Chạy lại file setup",
        "DROP TABLE lab_attendance, lab_students; rồi chạy lại"
       ],
       [
        "EXPLAIN ra rows=1 cho mọi điều kiện",
        "Chưa có thống kê (bảng mới nạp)",
        "ANALYZE ten_bang;"
       ],
       [
        "EXPLAIN có Workers Planned, Gather",
        "Thực thi song song đang bật",
        "Bình thường; SET max_parallel_workers_per_gather = 0; để dễ đọc"
       ],
       [
        "Cost hai lần chạy khác nhau",
        "Thống kê đổi sau ANALYZE (lấy mẫu ngẫu nhiên)",
        "Bình thường, chỉ lệch nhẹ"
       ],
       [
        "Nạp dữ liệu quá chậm",
        "Máy yếu hoặc INSERT từng dòng",
        "Dùng INSERT ... SELECT như file mẫu"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 1)",
    "body": [
     "Gõ trực tiếp trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Đếm số dòng của mỗi bảng lab_* và in tổng dung lượng (kể cả index).",
       "Dùng pg_stats tìm n_distinct và null_frac của cột note trong lab_attendance; giải thích vì sao null_frac xấp xỉ 0,98.",
       "Chạy EXPLAIN (COSTS OFF) lấy học sinh có id = 777 từ lab_students. Loại scan nào được dùng và vì sao?",
       "Chạy EXPLAIN (có cost) cho SELECT * FROM lab_students WHERE city = 'Huế'. Số dòng ước lượng xấp xỉ bao nhiêu?"
      ]
     },
     "Đáp án (số liệu có thể lệch nhẹ trên máy bạn):",
     {
      "pre": [
       "-- 1",
       "SELECT relname, pg_size_pretty(pg_total_relation_size(oid)) AS dung_luong",
       "FROM pg_class WHERE relname IN ('lab_students', 'lab_attendance') ORDER BY relname;",
       "-- lab_attendance 36 MB; lab_students 10088 kB",
       "",
       "-- 2: n_distinct = 1, null_frac = 0.9793 (chỉ 1/50 dòng có note, tức g % 50 = 0)",
       "SELECT attname, n_distinct, null_frac FROM pg_stats",
       "WHERE tablename = 'lab_attendance' AND attname = 'note';",
       "",
       "-- 3",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_students WHERE id = 777;",
       "-- Index Scan using lab_students_pkey ... Index Cond: (id = 777)",
       "-- Vì chỉ 1 dòng và có index khóa chính.",
       "",
       "-- 4",
       "EXPLAIN SELECT * FROM lab_students WHERE city = 'Huế';",
       "-- Seq Scan on lab_students (cost=0.00..1742.00 rows=8263 width=147)",
       "-- rows xấp xỉ 1/6 tổng số (50000 / 6)"
      ],
      "cap": "Đáp án"
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Có hai bảng lab_students và lab_attendance với đúng số dòng.",
       "Phân biệt EXPLAIN (chỉ lập kế hoạch) với việc chạy truy vấn.",
       "Đọc được cost=a..b, rows, width.",
       "Biết planner dựa vào thống kê (pg_stats) và ANALYZE cập nhật nó."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "EXPLAIN (không kèm ANALYZE) làm gì?",
    "Chỉ in kế hoạch planner dự định, không chạy truy vấn",
    [
     "Chạy truy vấn và đo thời gian thật",
     "Chạy truy vấn rồi rollback",
     "Tự tạo index còn thiếu"
    ],
    "EXPLAIN ANALYZE mới thực sự chạy; EXPLAIN thường chỉ cho biết ước lượng."
   ],
   [
    "Trong cost=0.00..9500.00, hai con số là gì?",
    "Chi phí trả dòng đầu tiên và chi phí trả hết, đơn vị tùy ý",
    [
     "Mili-giây bắt đầu và kết thúc",
     "Số trang đọc và số dòng",
     "Dung lượng min và max"
    ],
    "Cost là đơn vị quy ước dựa trên seq_page_cost, cpu_tuple_cost...; không phải thời gian."
   ],
   [
    "Vì sao phải ép g::bigint trong g::bigint * 7919 ?",
    "Để phép nhân không tràn kiểu integer",
    [
     "Để kết quả ngẫu nhiên hơn",
     "Để dùng được index",
     "Vì generate_series chỉ trả bigint"
    ],
    "Nếu không ép sẽ gặp ERROR: integer out of range."
   ],
   [
    "Planner dựa vào đâu để ước lượng số dòng?",
    "Thống kê do ANALYZE thu thập (pg_stats)",
    [
     "Đọc toàn bộ bảng mỗi lần lập kế hoạch",
     "Số lượng index của bảng",
     "Giá trị của work_mem"
    ],
    "Sau khi nạp hàng loạt nên chạy ANALYZE ten_bang; để thống kê đúng ngay."
   ],
   [
    "correlation gần 1 hoặc -1 trong pg_stats nghĩa là gì?",
    "Thứ tự vật lý của dòng gần như khớp thứ tự giá trị cột",
    [
     "Cột có nhiều NULL",
     "Cột có nhiều giá trị trùng",
     "Cột đã có index"
    ],
    "Điều này ảnh hưởng chi phí quét theo index."
   ],
   [
    "n_distinct = -0.10064 của student_id nghĩa là gì?",
    "Số giá trị khác nhau bằng khoảng 10% số dòng (số âm là tỷ lệ)",
    [
     "Có đúng 0,1 giá trị khác nhau",
     "Cột có 10% NULL",
     "Thống kê bị lỗi"
    ],
    "-1 nghĩa là mọi giá trị đều khác nhau."
   ]
  ]
 },
 {
  "day": 2,
  "short": "Ngày 2: EXPLAIN ANALYZE, scan",
  "title": "Hiệu năng ngày 2: EXPLAIN ANALYZE, BUFFERS và các loại scan",
  "dek": "Đọc actual time, loops, Buffers; phát hiện ước lượng sai; phân biệt Seq Scan, Index Scan, Bitmap Heap Scan và Index Only Scan.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "EXPLAIN (ANALYZE, BUFFERS)",
    "body": [
     "EXPLAIN ANALYZE chạy thật truy vấn rồi in kế hoạch kèm số đo thực tế. Thêm BUFFERS để biết số trang đã đọc.",
     {
      "pre": [
       "SET max_parallel_workers_per_gather = 0;",
       "EXPLAIN (ANALYZE, BUFFERS)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242;",
       "",
       " Seq Scan on lab_attendance (cost=0.00..9500.00 rows=10 width=78) (actual time=1.456..27.091 rows=10 loops=1)",
       "   Filter: (student_id = 4242)",
       "   Rows Removed by Filter: 499990",
       "   Buffers: shared hit=3250",
       " Planning:",
       "   Buffers: shared hit=79",
       " Planning Time: 0.330 ms",
       " Execution Time: 27.137 ms"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Phần",
        "Ý nghĩa"
       ],
       [
        "(cost=... rows=10 width=78)",
        "Phần ước lượng của planner, như ngày 1."
       ],
       [
        "(actual time=a..b rows=10 loops=1)",
        "Đo thật: a là thời gian ra dòng đầu, b là ra hết (ms), rows là số dòng thật, loops là số lần node chạy."
       ],
       [
        "Rows Removed by Filter",
        "Số dòng đọc rồi bị loại: bằng chứng đọc thừa; tỷ lệ loại cao là dấu hiệu cần index."
       ],
       [
        "Buffers: shared hit=3250",
        "Số trang 8KB lấy từ bộ nhớ đệm (hit); đọc từ đĩa sẽ có read=...."
       ],
       [
        "Planning Time / Execution Time",
        "Thời gian lập kế hoạch và chạy (ms)."
       ]
      ]
     },
     {
      "note": "EXPLAIN ANALYZE thực sự chạy, với INSERT/UPDATE/DELETE dữ liệu sẽ bị đổi. Luôn bọc trong BEGIN; ... ROLLBACK;.",
      "kind": "warn"
     },
     {
      "pre": [
       "BEGIN;",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "UPDATE lab_students SET status = 'inactive' WHERE id <= 100;",
       "ROLLBACK;",
       "",
       " Update on lab_students (actual rows=0 loops=1)",
       "   -> Index Scan using lab_students_pkey on lab_students (actual rows=100 loops=1)",
       "         Index Cond: (id <= 100)"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Các tùy chọn hay dùng: COSTS OFF, TIMING OFF, SUMMARY OFF để rút gọn khi chỉ quan tâm cấu trúc; FORMAT JSON khi cần công cụ phân tích."
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Thực thi song song",
    "body": [
     "Mặc định PostgreSQL có thể dùng thêm worker khi quét bảng lớn. Bật lại song song để xem:",
     {
      "pre": [
       "RESET max_parallel_workers_per_gather;",
       "EXPLAIN (ANALYZE, COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242;",
       "",
       " Gather (actual time=1.052..17.664 rows=10 loops=1)",
       "   Workers Planned: 2",
       "   Workers Launched: 2",
       "   -> Parallel Seq Scan on lab_attendance (actual time=1.552..12.327 rows=3 loops=3)",
       "         Filter: (student_id = 4242)",
       "         Rows Removed by Filter: 166663",
       " Planning Time: 0.243 ms",
       " Execution Time: 17.705 ms"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Phần",
        "Ý nghĩa"
       ],
       [
        "Gather",
        "Node thu kết quả từ các worker và trả cho phiên chính."
       ],
       [
        "Workers Planned / Launched",
        "Số worker dự định và thực sự khởi động (thêm vào tiến trình chính)."
       ],
       [
        "Parallel Seq Scan",
        "Mỗi tiến trình quét một phần bảng; loops bằng số tiến trình tham gia."
       ]
      ]
     },
     "Để số liệu ổn định, từ đây ta đặt ở mức database (không đổi file cấu hình); cuối giai đoạn sẽ trả lại. Mở phiên psql mới để có hiệu lực (SHOW max_parallel_workers_per_gather;).",
     {
      "pre": [
       "ALTER DATABASE edutrack SET max_parallel_workers_per_gather = 0;"
      ],
      "cap": "SQL"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Ước lượng sai là vấn đề số một",
    "body": [
     "Phần lớn truy vấn chậm bắt nguồn từ việc planner ước lượng sai số dòng rồi chọn kế hoạch tệ. Cách phát hiện: so rows= (ước lượng) với rows= trong actual ở từng node. Ví dụ hai điều kiện trên hai cột tương quan:",
     {
      "pre": [
       "EXPLAIN (ANALYZE, COSTS ON, TIMING OFF, SUMMARY OFF)",
       "SELECT * FROM lab_students WHERE city = 'TP.HCM' AND school = 'THPT số 6';",
       "",
       " Seq Scan on lab_students (cost=0.00..1870.35 rows=69 width=147) (actual rows=417 loops=1)",
       "   Filter: ((city = 'TP.HCM'::text) AND (school = 'THPT số 6'::text))",
       "   Rows Removed by Filter: 49583"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Dữ liệu sinh sao cho trường \"THPT số 6\" luôn đi cùng \"TP.HCM\". Planner không biết nên nhân hai xác suất như thể độc lập (1/6 x 1/120 x 50.000, cỡ 70 dòng), trong khi thực tế gấp hơn 5 lần. Với truy vấn nhiều bảng, sai lệch nhân lên và dẫn tới kế hoạch tệ. Ngày 6 sẽ sửa bằng thống kê mở rộng."
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Bốn kiểu scan",
    "body": [
     "Tạo tạm index trên student_id (ngày 3 giải thích kỹ) rồi chạy cùng một câu với các độ chọn lọc khác nhau.",
     {
      "pre": [
       "CREATE INDEX lab_att_student_idx ON lab_attendance (student_id);",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242;",
       "",
       " Bitmap Heap Scan on lab_attendance (actual rows=10 loops=1)",
       "   Recheck Cond: (student_id = 4242)",
       "   Heap Blocks: exact=10",
       "   -> Bitmap Index Scan on lab_att_student_idx (actual rows=10 loops=1)",
       "         Index Cond: (student_id = 4242)"
      ],
      "cap": "Cỡ chục dòng: Bitmap Heap Scan"
     },
     {
      "pre": [
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT * FROM lab_attendance WHERE id = 4242;",
       "",
       " Index Scan using lab_attendance_pkey on lab_attendance (actual rows=1 loops=1)",
       "   Index Cond: (id = 4242)"
      ],
      "cap": "Rất ít dòng (khóa chính): Index Scan"
     },
     {
      "pre": [
       "SELECT * FROM lab_attendance WHERE student_id BETWEEN 100 AND 400;",
       " Bitmap Heap Scan ... (actual rows=3010 loops=1)",
       "   Heap Blocks: exact=2560",
       "   -> Bitmap Index Scan on lab_att_student_idx (actual rows=3010 loops=1)",
       "",
       "SELECT * FROM lab_attendance WHERE student_id < 25000;",
       " Seq Scan on lab_attendance (actual rows=249990 loops=1)",
       "   Rows Removed by Filter: 250010",
       "",
       "SELECT student_id FROM lab_attendance WHERE student_id = 4242;",
       " Index Only Scan using lab_att_student_idx on lab_attendance (actual rows=10 loops=1)",
       "   Heap Fetches: 0"
      ],
      "cap": "Dải rộng, quá nhiều dòng, và chỉ cần cột trong index (rút gọn từ tài liệu, đều chạy với EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF))"
     },
     {
      "tbl": [
       [
        "Kiểu scan",
        "Khi nào planner chọn",
        "Đặc điểm"
       ],
       [
        "Seq Scan",
        "Đọc phần lớn bảng, hoặc không có index phù hợp",
        "Đọc liền mạch, không phụ thuộc điều kiện"
       ],
       [
        "Index Scan",
        "Ít dòng, thường cần thứ tự index",
        "Nhảy ngẫu nhiên vào bảng cho từng dòng"
       ],
       [
        "Bitmap Heap Scan",
        "Số dòng trung bình, hoặc kết hợp nhiều index (AND/OR)",
        "Đọc trang theo thứ tự, mỗi trang một lần"
       ],
       [
        "Index Only Scan",
        "Mọi cột cần có trong index, trang được đánh dấu \"toàn thấy\"",
        "Gần như không đọc bảng"
       ]
      ]
     },
     {
      "tbl": [
       [
        "Phần Bitmap",
        "Ý nghĩa"
       ],
       [
        "Bitmap Index Scan",
        "Duyệt index, ghi các trang có dòng thỏa vào bitmap (chưa đọc dòng)."
       ],
       [
        "Bitmap Heap Scan",
        "Đọc các trang đó theo thứ tự vật lý, mỗi trang một lần."
       ],
       [
        "Recheck Cond",
        "Kiểm tra lại điều kiện trên dòng thật (bitmap có thể chỉ nhớ cấp trang)."
       ],
       [
        "Heap Blocks: exact=...",
        "Số trang bảng phải đọc."
       ]
      ]
     },
     {
      "pre": [
       "DROP INDEX lab_att_student_idx;"
      ],
      "cap": "Xóa index thử"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Bảng xử lý lỗi thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "EXPLAIN ANALYZE chạy rất lâu",
        "Nó chạy thật truy vấn",
        "Đặt statement_timeout, thử trên tập nhỏ, hoặc dùng EXPLAIN thường"
       ],
       [
        "Dữ liệu bị đổi sau EXPLAIN ANALYZE",
        "Phân tích câu UPDATE/DELETE",
        "Luôn BEGIN ... ROLLBACK"
       ],
       [
        "Lần đầu chậm, lần sau nhanh",
        "Bộ nhớ đệm đã \"ấm\"",
        "Chạy hai ba lần, nhìn Buffers: shared hit/read"
       ],
       [
        "actual time có loops=N lớn, nhìn tổng sai",
        "actual time là mỗi lần lặp",
        "Nhân actual time với loops"
       ],
       [
        "Planner không dùng index đã tạo",
        "Seq Scan rẻ hơn (nhiều dòng thỏa), thống kê cũ",
        "ANALYZE; xem ngày 3"
       ],
       [
        "Ước lượng rows lệch xa thực tế",
        "Thống kê thiếu hoặc cột tương quan",
        "ANALYZE, thống kê mở rộng (ngày 6)"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 2)",
    "body": [
     "Gõ trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Chạy EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF) cho SELECT count(*) FROM lab_attendance WHERE present = false. Số trang đọc (shared hit) xấp xỉ bao nhiêu (gợi ý: bằng relpages)?",
       "Trong transaction, chạy EXPLAIN ANALYZE cho DELETE FROM lab_attendance WHERE id <= 10 rồi rollback, đếm lại số dòng để chứng minh không mất dòng nào.",
       "Tạo index lab_att_class_idx trên class_id và so sánh kiểu scan của class_id = 7 với class_id < 150 (COSTS OFF). Sau đó xóa index."
      ]
     },
     {
      "pre": [
       "-- 1: Aggregate -> Seq Scan on lab_attendance, Filter: (NOT present),",
       "--    Rows Removed by Filter: 444445, Buffers: shared hit=3250 (bằng relpages)",
       "",
       "-- 2",
       "BEGIN;",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "DELETE FROM lab_attendance WHERE id <= 10;",
       "ROLLBACK;",
       "SELECT count(*) FROM lab_attendance;   -- 500000",
       "",
       "-- 3",
       "CREATE INDEX lab_att_class_idx ON lab_attendance (class_id);",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE class_id = 7;    -- Bitmap Heap Scan",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE class_id < 150;  -- Seq Scan (chọn quá nhiều dòng)",
       "DROP INDEX lab_att_class_idx;"
      ],
      "cap": "Đáp án"
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Đọc được actual time, rows, loops, Buffers, Rows Removed by Filter.",
       "Phát hiện ước lượng lệch so với thực tế.",
       "Phân biệt bốn kiểu scan và biết khi nào mỗi kiểu được chọn.",
       "Luôn rollback khi EXPLAIN ANALYZE trên lệnh ghi."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao nên bọc EXPLAIN ANALYZE của UPDATE/DELETE trong BEGIN ... ROLLBACK?",
    "Vì EXPLAIN ANALYZE thực sự chạy lệnh nên dữ liệu bị thay đổi",
    [
     "Vì EXPLAIN ANALYZE chỉ chạy được trong transaction",
     "Để tăng tốc truy vấn",
     "Để planner có thêm thống kê"
    ],
    "EXPLAIN thường không chạy lệnh nên không cần rollback."
   ],
   [
    "Rows Removed by Filter: 499990 cho thấy điều gì?",
    "Truy vấn đọc thừa gần như cả bảng, dấu hiệu cần index",
    [
     "Index đang hoạt động rất tốt",
     "Bảng bị hỏng",
     "Truy vấn trả 499990 dòng"
    ],
    "Chỉ 10 dòng thỏa, còn lại đọc rồi bị loại."
   ],
   [
    "Node có actual time=2.0..3.0 rows=5 loops=100 thì tổng thời gian khoảng bao nhiêu?",
    "Khoảng 3.0 x 100 ms (nhân actual time với loops)",
    [
     "3.0 ms",
     "2.0 ms",
     "100 ms bất kể"
    ],
    "actual time là con số cho mỗi lần lặp."
   ],
   [
    "Khi nào planner chuyển từ Index Scan sang Bitmap Heap Scan?",
    "Khi số dòng cỡ chục trở lên rải rác, để tránh nhảy ngẫu nhiên từng dòng",
    [
     "Khi bảng có khóa chính",
     "Khi điều kiện là khóa chính",
     "Khi bảng không có index"
    ],
    "Bitmap đọc mỗi trang một lần theo thứ tự vật lý."
   ],
   [
    "Điều kiện student_id < 25000 (một nửa bảng) thường cho kiểu scan nào?",
    "Seq Scan, vì đọc liền mạch rẻ hơn nhảy ngẫu nhiên nhiều lần",
    [
     "Index Only Scan",
     "Index Scan",
     "Bitmap Index Scan thuần"
    ],
    "Index không giúp khi chọn quá nhiều dòng."
   ],
   [
    "Heap Fetches: 0 trong Index Only Scan có nghĩa gì?",
    "Không phải mở bảng để kiểm tra dòng, nhờ visibility map đã cập nhật",
    [
     "Index bị hỏng",
     "Truy vấn trả 0 dòng",
     "Đang dùng Seq Scan"
    ],
    "Heap Fetches lớn nghĩa là cần VACUUM."
   ],
   [
    "Vì sao ước lượng rows=69 nhưng thực tế 417 ở điều kiện city và school?",
    "Planner coi hai cột độc lập và nhân xác suất, trong khi chúng tương quan",
    [
     "Do thiếu index",
     "Do bảng quá nhỏ",
     "Do EXPLAIN ANALYZE chạy song song"
    ],
    "Thống kê mở rộng (ngày 6) giải quyết loại sai lệch này."
   ]
  ]
 },
 {
  "day": 3,
  "short": "Ngày 3: B-tree, index vô dụng",
  "title": "Hiệu năng ngày 3: B-tree và khi nào index không được dùng",
  "dek": "B-tree phục vụ toán tử nào, đo trước/sau khi tạo index, bốn nhóm điều kiện làm index vô dụng và cái giá của index.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "B-tree là gì",
    "body": [
     "B-tree là loại index mặc định (CREATE INDEX không ghi gì thêm). Nó giữ giá trị đã sắp xếp trong cây cân bằng nên tìm một giá trị hay một khoảng chỉ đi qua vài tầng.",
     "Phục vụ: =, <, <=, >, >=, BETWEEN, IN, IS NULL, LIKE 'abc%' (đúng điều kiện) và ORDER BY (đã có sẵn thứ tự)."
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Đo trước và sau khi tạo index",
    "body": [
     "Trước khi có index, tra điểm danh của một học sinh quét cả bảng (Buffers: shared hit=3250, Execution Time cỡ 30 ms). Tạo index và đo lại:",
     {
      "pre": [
       "CREATE INDEX lab_att_student_idx ON lab_attendance (student_id);",
       "SELECT pg_size_pretty(pg_relation_size('lab_att_student_idx')) AS dung_luong_index,",
       "       pg_size_pretty(pg_relation_size('lab_attendance'))      AS dung_luong_bang;",
       "-- 4640 kB | 25 MB",
       "",
       "EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242;",
       "",
       " Bitmap Heap Scan on lab_attendance (cost=4.50..42.96 rows=10 width=78) (actual rows=10 loops=1)",
       "   Recheck Cond: (student_id = 4242)",
       "   Heap Blocks: exact=10",
       "   Buffers: shared hit=10 read=3",
       "   -> Bitmap Index Scan on lab_att_student_idx (cost=0.00..4.50 rows=10 width=0) (actual rows=10 loops=1)",
       "         Index Cond: (student_id = 4242)",
       "         Buffers: shared read=3",
       " Planning Time: 0.377 ms",
       " Execution Time: 0.120 ms"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Số trang đọc giảm từ hàng nghìn xuống cỡ chục, thời gian từ vài chục ms xuống dưới 1 ms. Với bảng vài chục triệu dòng, chênh lệch là từ phút xuống mili-giây.",
     "Index cũng phục vụ ORDER BY ... LIMIT:",
     {
      "pre": [
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT * FROM lab_attendance ORDER BY id DESC LIMIT 5;",
       " Limit (actual rows=5 loops=1)",
       "   -> Index Scan Backward using lab_attendance_pkey on lab_attendance (actual rows=5 loops=1)",
       "",
       "SELECT * FROM lab_attendance ORDER BY session_date DESC, id DESC LIMIT 5;",
       " Limit (actual rows=5 loops=1)",
       "   -> Sort (actual rows=5 loops=1)",
       "         Sort Key: session_date DESC, id DESC",
       "         Sort Method: top-N heapsort Memory: 25kB",
       "         -> Seq Scan on lab_attendance (actual rows=500000 loops=1)"
      ],
      "cap": "Có index vs chưa có index trên cột sắp xếp"
     },
     "Khóa chính đã có index trên id nên chỉ đi từ cuối index về, không sắp xếp lại 500.000 dòng. Cột chưa có index phải Sort (top-N heapsort) sau khi quét toàn bảng; index (session_date, id) sẽ bỏ bước đó (ngày 4)."
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Những điều kiện làm index vô dụng",
    "body": [
     "Index chỉ giúp khi điều kiện là \"cột so sánh hằng số\" mà index hiểu. Tạo thêm hai index để thử:",
     {
      "pre": [
       "CREATE INDEX lab_students_created_idx ON lab_students (created_at);",
       "CREATE INDEX lab_students_name_idx ON lab_students (full_name);",
       "ANALYZE lab_students;"
      ]
     },
     "(1) Bọc cột trong hàm: planner chỉ quét cả index rồi lọc (dòng Filter: thay vì Index Cond:). Viết lại thành khoảng trên chính cột:",
     {
      "pre": [
       "EXPLAIN (COSTS OFF) SELECT count(*) FROM lab_students",
       "WHERE date_trunc('month', created_at) = '2026-03-01+07';",
       " Aggregate",
       "   -> Index Only Scan using lab_students_created_idx on lab_students",
       "         Filter: (date_trunc('month'::text, created_at) = ...)",
       "",
       "EXPLAIN (COSTS OFF) SELECT count(*) FROM lab_students",
       "WHERE created_at >= '2026-03-01+07' AND created_at < '2026-04-01+07';",
       " Aggregate",
       "   -> Index Only Scan using lab_students_created_idx on lab_students",
       "         Index Cond: ((created_at >= ...) AND (created_at < ...))"
      ],
      "cap": "Bọc hàm vs khoảng"
     },
     "(2) LIKE với ký tự đại diện ở đầu: '%Linh' không biết bắt đầu ở đâu trong chuỗi đã sắp xếp nên phải quét hết (cần pg_trgm, ngày 9). Với LIKE 'Nguyễn Văn%' (tiền tố), B-tree chỉ định vị được nếu collation C/POSIX hoặc index dùng text_pattern_ops:",
     {
      "pre": [
       "SELECT datcollate FROM pg_database WHERE datname = current_database();   -- C.UTF-8",
       "",
       "EXPLAIN (COSTS OFF) SELECT count(*) FROM lab_students WHERE full_name LIKE 'Nguyễn Văn%';",
       "   -> Index Only Scan using lab_students_name_idx on lab_students",
       "         Filter: (full_name ~~ 'Nguyễn Văn%'::text)",
       "",
       "CREATE INDEX lab_students_name_pat_idx ON lab_students (full_name text_pattern_ops);",
       "EXPLAIN (COSTS OFF) SELECT count(*) FROM lab_students WHERE full_name LIKE 'Nguyễn Văn%';",
       "   -> Index Only Scan using lab_students_name_pat_idx on lab_students",
       "         Index Cond: ((full_name ~>=~ 'Nguyễn Văn'::text) AND (full_name ~<~ 'Nguyễn Văo'::text))",
       "         Filter: (full_name ~~ 'Nguyễn Văn%'::text)"
      ],
      "cap": "Tiền tố và text_pattern_ops"
     },
     {
      "note": "Image postgres trên Docker mặc định tạo database với collation en_US.utf8; bản trong tài liệu dùng C.UTF-8. Cả hai đều không cho LIKE 'abc%' dùng index thường nên cần text_pattern_ops (chỉ collation C thuần mới không cần). text_pattern_ops không phục vụ =, <, ORDER BY theo collation thường; cần cả hai index nếu cả hai dạng truy vấn đều quan trọng.",
      "kind": "warn"
     },
     "(3) Điều kiện không chọn lọc: present = true đúng với khoảng 89% dòng nên Seq Scan (Filter: present) rẻ nhất dù có index. Index trên cột chỉ có hai giá trị gần như vô ích; điều kiện hiếm (present = false, 11%) cần index một phần (ngày 5).",
     "(4) Biểu thức trên cột:",
     {
      "pre": [
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE student_id + 0 = 4242;",
       " Seq Scan on lab_attendance",
       "   Filter: ((student_id + 0) = 4242)",
       "",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE student_id = 4242;",
       " Bitmap Heap Scan on lab_attendance",
       "   -> Bitmap Index Scan on lab_att_student_idx",
       "         Index Cond: (student_id = 4242)"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Quy tắc: giữ cột một mình ở vế trái, chuyển mọi biến đổi sang vế phải.",
     {
      "tbl": [
       [
        "Viết chặn index",
        "Viết lại cho phép dùng index"
       ],
       [
        "WHERE date_trunc('day', ts) = '2026-03-01'",
        "WHERE ts >= '2026-03-01' AND ts < '2026-03-02'"
       ],
       [
        "WHERE col + 1 = 10",
        "WHERE col = 9"
       ],
       [
        "WHERE lower(email) = 'a@b.c'",
        "Tạo index biểu thức ON t (lower(email)) (ngày 5)"
       ],
       [
        "WHERE col LIKE '%abc'",
        "Index pg_trgm (ngày 9)"
       ],
       [
        "WHERE col::text = '5' (col là int)",
        "WHERE col = 5"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Cái giá của index",
    "body": [
     "Mỗi index phải được cập nhật trong mọi INSERT, và trong UPDATE/DELETE khi cột liên quan đổi. Đo: thêm 100.000 dòng vào bảng không index và bảng 4 index.",
     {
      "pre": [
       "CREATE TABLE lab_cost_0 (LIKE lab_attendance INCLUDING DEFAULTS);",
       "CREATE TABLE lab_cost_4 (LIKE lab_attendance INCLUDING DEFAULTS);",
       "CREATE INDEX ON lab_cost_4 (student_id);",
       "CREATE INDEX ON lab_cost_4 (class_id);",
       "CREATE INDEX ON lab_cost_4 (session_date);",
       "CREATE INDEX ON lab_cost_4 (score);",
       "",
       "EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)",
       "INSERT INTO lab_cost_0 SELECT * FROM lab_attendance WHERE id <= 100000;",
       " Insert on lab_cost_0 (actual time=98.140..98.142 rows=0 loops=1)",
       " Execution Time: 98.214 ms",
       "",
       "EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)",
       "INSERT INTO lab_cost_4 SELECT * FROM lab_attendance WHERE id <= 100000;",
       " Insert on lab_cost_4 (actual time=558.079..558.080 rows=0 loops=1)",
       " Execution Time: 558.163 ms",
       "",
       "DROP TABLE lab_cost_0, lab_cost_4;"
      ],
      "cap": "SQL và kết quả mong đợi (rút gọn)"
     },
     "Bảng 4 index chậm hơn rõ rệt (khoảng 7 lần trên máy tài liệu) cho cùng lượng dữ liệu.",
     {
      "note": "Quy tắc thực dụng: chỉ tạo index khi có truy vấn cụ thể cần và đã đo thấy hiệu quả. Hệ thống ghi nhiều (log, điểm danh) càng nên ít index.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Bảng xử lý lỗi thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "Đã tạo index nhưng vẫn Seq Scan",
        "Điều kiện bọc hàm, lệch kiểu, hoặc chọn quá nhiều dòng",
        "Viết lại điều kiện; xem số dòng ước lượng; ANALYZE"
       ],
       [
        "LIKE 'abc%' vẫn quét bảng",
        "Collation không phải C và index thiếu text_pattern_ops",
        "Tạo lại index với text_pattern_ops"
       ],
       [
        "CREATE INDEX khóa bảng, ứng dụng treo ghi",
        "CREATE INDEX thường chặn ghi",
        "CREATE INDEX CONCURRENTLY (ngày 5)"
       ],
       [
        "ERROR: relation ... already exists khi tạo index",
        "Trùng tên index",
        "Đặt tên khác hoặc IF NOT EXISTS"
       ],
       [
        "Ghi chậm sau khi thêm nhiều index",
        "Mỗi index đều phải cập nhật",
        "Bỏ index không dùng (pg_stat_user_indexes, ngày 5)"
       ],
       [
        "Index bằng hoặc lớn hơn bảng",
        "Index cột dài hoặc quá nhiều index",
        "Dùng index một phần hoặc bỏ bớt"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 3)",
    "body": [
     "Gõ trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Viết lại WHERE date_trunc('year', created_at) = '2025-01-01+07' thành dạng khoảng để lab_students_created_idx dùng được, chứng minh bằng EXPLAIN (COSTS OFF).",
       "EXPLAIN (COSTS OFF) cho WHERE id::text = '500' và WHERE id = 500 trên lab_students. Cái nào dùng được index khóa chính?",
       "Tạo index lab_att_date_idx trên session_date; chứng minh WHERE session_date = '2025-06-15' dùng nó, rồi so sánh với session_date >= '2025-01-01'.",
       "Liệt kê các index đang có trên hai bảng lab_* bằng pg_indexes."
      ]
     },
     {
      "pre": [
       "-- 1",
       "EXPLAIN (COSTS OFF) SELECT count(*) FROM lab_students",
       "WHERE created_at >= '2025-01-01+07' AND created_at < '2026-01-01+07';",
       "-- Index Only Scan using lab_students_created_idx ... Index Cond: (...)",
       "",
       "-- 2: id::text = '500' -> Seq Scan (Filter: ((id)::text = '500'::text));",
       "--    id = 500 -> Index Scan using lab_students_pkey (Index Cond: (id = 500))",
       "",
       "-- 3",
       "CREATE INDEX lab_att_date_idx ON lab_attendance (session_date);",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE session_date = '2025-06-15';",
       "-- Index Scan using lab_att_date_idx",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE session_date >= '2025-01-01';",
       "-- Seq Scan (gần như toàn bảng thỏa điều kiện)",
       "",
       "-- 4",
       "SELECT tablename, indexname FROM pg_indexes",
       "WHERE tablename IN ('lab_students', 'lab_attendance') ORDER BY tablename, indexname;",
       "-- 7 index: lab_att_date_idx, lab_att_student_idx, lab_attendance_pkey,",
       "-- lab_students_created_idx, lab_students_name_idx, lab_students_name_pat_idx, lab_students_pkey"
      ],
      "cap": "Đáp án"
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Tạo index B-tree và đo hiệu quả bằng Buffers và thời gian.",
       "Nhận ra bốn nhóm điều kiện làm index vô dụng và cách viết lại.",
       "Hiểu text_pattern_ops cho LIKE 'tiền tố%'.",
       "Biết index làm chậm ghi và chiếm dung lượng."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao WHERE date_trunc('month', created_at) = ... không dùng index trên created_at để định vị?",
    "Vì hàm bọc cột nên index chỉ quét toàn bộ rồi lọc (Filter) thay vì Index Cond",
    [
     "Vì date_trunc không tồn tại trong B-tree",
     "Vì created_at là timestamptz",
     "Vì cần CONCURRENTLY"
    ],
    "Viết lại thành created_at >= ... AND created_at < ... để có Index Cond."
   ],
   [
    "LIKE 'Nguyễn Văn%' dùng được B-tree để định vị khi nào?",
    "Khi collation là C/POSIX hoặc index tạo với text_pattern_ops",
    [
     "Luôn luôn dùng được",
     "Chỉ khi dùng pg_trgm",
     "Chỉ khi bảng dưới 1000 dòng"
    ],
    "Với collation en_US.utf8 hay C.UTF-8 vẫn cần text_pattern_ops."
   ],
   [
    "Vì sao index trên cột present (89% là true) gần như vô ích?",
    "Điều kiện không chọn lọc: Seq Scan rẻ hơn khi phải đọc phần lớn bảng",
    [
     "Vì boolean không index được",
     "Vì index quá lớn",
     "Vì planner cấm"
    ],
    "Dữ liệu lệch như vậy cần index một phần cho nhóm hiếm."
   ],
   [
    "WHERE student_id + 0 = 4242 khác gì WHERE student_id = 4242?",
    "Phép cộng trên cột làm mất khả năng dùng index, dù ý nghĩa y hệt",
    [
     "Không khác gì",
     "Nhanh hơn",
     "Cho Index Only Scan"
    ],
    "Giữ cột một mình ở vế trái."
   ],
   [
    "Cái giá chính của việc thêm nhiều index là gì?",
    "Chiếm dung lượng và làm INSERT/UPDATE/DELETE chậm hơn",
    [
     "Làm SELECT chậm đi luôn",
     "Làm mất khóa chính",
     "Không có cái giá nào"
    ],
    "Ví dụ bảng 4 index chậm hơn khoảng 7 lần khi nạp 100.000 dòng."
   ],
   [
    "Index trên id (khóa chính) giúp ORDER BY id DESC LIMIT 5 thế nào?",
    "Quét ngược index lấy 5 dòng, không phải sort cả bảng",
    [
     "Vẫn sort toàn bảng",
     "Phải tạo thêm index riêng",
     "Chỉ giúp khi ASC"
    ],
    "Plan: Index Scan Backward."
   ]
  ]
 },
 {
  "day": 4,
  "short": "Ngày 4: Index nhiều cột",
  "title": "Hiệu năng ngày 4: index nhiều cột",
  "dek": "Quy tắc tiền tố trái, thứ tự cột bằng trước khoảng sau, index vừa lọc vừa sắp xếp, và khi nào dùng nhiều index đơn.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Bài toán: màn hình điểm danh lớp",
    "body": [
     "Truy vấn điển hình: lấy các buổi gần nhất của một lớp.",
     {
      "pre": [
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, BUFFERS)",
       "SELECT * FROM lab_attendance",
       "WHERE class_id = 42 AND session_date >= '2026-06-01'",
       "ORDER BY session_date, id",
       "LIMIT 20;",
       "",
       " Limit (actual rows=20 loops=1)",
       "   -> Incremental Sort (actual rows=20 loops=1)",
       "         Sort Key: session_date, id",
       "         Presorted Key: session_date",
       "         -> Index Scan using lab_att_date_idx on lab_attendance (actual rows=22 loops=1)",
       "               Index Cond: (session_date >= '2026-06-01'::date)",
       "               Filter: (class_id = 42)",
       "               Rows Removed by Filter: 4220",
       " Execution Time: 0.397 ms"
      ],
      "cap": "Chỉ có index session_date (tạo ở bài tập ngày 3; chưa có sẽ thấy Seq Scan và Sort)"
     },
     "Planner dùng index ngày, đọc dòng của mọi lớp rồi loại bỏ. Tạo index nhiều cột:",
     {
      "pre": [
       "CREATE INDEX lab_att_class_date_idx ON lab_attendance (class_id, session_date, id);",
       "-- chạy lại truy vấn trên:",
       " Limit (actual rows=20 loops=1)",
       "   -> Index Scan using lab_att_class_date_idx on lab_attendance (actual rows=20 loops=1)",
       "         Index Cond: ((class_id = 42) AND (session_date >= '2026-06-01'::date))",
       " Buffers: shared hit=20 read=3",
       " Execution Time: 0.085 ms"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Phần",
        "Ý nghĩa"
       ],
       [
        "INDEX (class_id, session_date, id)",
        "Xếp theo class_id trước, trong cùng class_id xếp theo session_date, rồi id."
       ],
       [
        "Index Cond có cả hai điều kiện",
        "Cả hai dùng để định vị trong index, chỉ đọc đúng dải cần."
       ],
       [
        "Không có node Sort",
        "Dữ liệu đã đúng thứ tự ORDER BY trong dải class_id = 42 và LIMIT 20 dừng sớm."
       ]
      ]
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Quy tắc tiền tố trái",
    "body": [
     "Index (a, b, c) giống danh bạ sắp theo họ, rồi tên đệm, rồi tên: hiệu quả khi điều kiện bắt đầu từ cột trái nhất.",
     {
      "tbl": [
       [
        "Điều kiện",
        "Dùng được index (class_id, session_date, id)?"
       ],
       [
        "class_id = 42",
        "Có, dùng cột đầu"
       ],
       [
        "class_id = 42 AND session_date = '2026-06-01'",
        "Có, dùng hai cột đầu"
       ],
       [
        "class_id = 42 AND id = 100",
        "Có class_id; id chỉ lọc thêm vì thiếu session_date"
       ],
       [
        "session_date = '2026-06-01'",
        "Về nguyên tắc quét cả index nhưng kém hiệu quả; thường cần index riêng"
       ],
       [
        "id = 100",
        "Không (đã có khóa chính cho cột này)"
       ]
      ]
     },
     {
      "pre": [
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE class_id = 42;",
       " Bitmap Heap Scan on lab_attendance",
       "   -> Bitmap Index Scan on lab_att_class_date_idx",
       "         Index Cond: (class_id = 42)",
       "",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_attendance WHERE session_date = '2026-06-01';",
       " Index Scan using lab_att_date_idx on lab_attendance",
       "   Index Cond: (session_date = '2026-06-01'::date)"
      ],
      "cap": "SQL và kết quả mong đợi"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Thứ tự cột: bằng trước, khoảng sau",
    "body": [
     "Quy tắc quan trọng nhất: cột dùng điều kiện bằng (=) đặt trước, cột dùng khoảng (<, >, BETWEEN) đặt sau. So sánh hai thứ tự cho cùng truy vấn count(*) WHERE class_id = 42 AND session_date >= '2026-06-01':",
     {
      "pre": [
       "CREATE INDEX lab_att_date_class_idx ON lab_attendance (session_date, class_id);",
       "DROP INDEX lab_att_class_date_idx;      -- để chỉ còn một index",
       "-- Index Only Scan using lab_att_date_class_idx",
       "--   Index Cond: ((session_date >= '2026-06-01'::date) AND (class_id = 42))",
       "--   Buffers: shared hit=1 read=240   Execution Time: 1.699 ms",
       "",
       "DROP INDEX lab_att_date_class_idx;",
       "CREATE INDEX lab_att_class_date_idx ON lab_attendance (class_id, session_date, id);",
       "-- Index Only Scan using lab_att_class_date_idx",
       "--   Index Cond: ((class_id = 42) AND (session_date >= '2026-06-01'::date))",
       "--   Buffers: shared hit=1 read=6     Execution Time: 0.131 ms"
      ],
      "cap": "So sánh hai thứ tự (rút gọn)"
     },
     "(session_date, class_id) phải quét mọi ngày từ 2026-06-01 trở đi rồi lọc class_id; (class_id, session_date) đi thẳng tới class_id = 42 rồi quét đúng dải ngày: đọc ít trang hơn hàng chục lần.",
     {
      "note": "Giữa hai cột cùng dùng =, thường đặt cột chọn lọc hơn (nhiều giá trị khác nhau hơn) trước, trừ khi truy vấn khác cần tiền tố của cột còn lại. \"Bằng trước, khoảng sau\" luôn ưu tiên.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Một index nhiều cột hay nhiều index đơn",
    "body": [
     "PostgreSQL có thể kết hợp hai index đơn bằng bitmap (BitmapAnd / BitmapOr):",
     {
      "pre": [
       "DROP INDEX lab_att_class_date_idx;",
       "CREATE INDEX lab_att_class_idx ON lab_attendance (class_id);",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF)",
       "SELECT * FROM lab_attendance WHERE class_id = 42 AND student_id < 3000;",
       "",
       " Bitmap Heap Scan on lab_attendance (actual rows=150 loops=1)",
       "   Recheck Cond: ((class_id = 42) AND (student_id < 3000))",
       "   -> BitmapAnd (actual rows=0 loops=1)",
       "         -> Bitmap Index Scan on lab_att_class_idx (actual rows=2500 loops=1)",
       "         -> Bitmap Index Scan on lab_att_student_idx (actual rows=29990 loops=1)",
       " Execution Time: 2.000 ms",
       "",
       "-- dựng lại để dùng cho các bài sau",
       "DROP INDEX lab_att_class_idx;",
       "CREATE INDEX lab_att_class_date_idx ON lab_attendance (class_id, session_date, id);"
      ],
      "cap": "SQL và kết quả mong đợi (rút gọn)"
     },
     "Hoạt động được nhưng thường chậm hơn index nhiều cột đúng thứ tự vì phải dựng và giao hai bitmap. Index nhiều cột thắng khi truy vấn lặp thường xuyên cùng mẫu; nhiều index đơn linh hoạt hơn khi người dùng lọc theo tổ hợp tùy ý.",
     {
      "ul": [
       "Hiếm khi cần quá 3 cột; càng nhiều cột index càng lớn, càng ít truy vấn dùng chung.",
       "Index (a, b) thay được index (a): bỏ index (a) để tiết kiệm.",
       "Cột sắp xếp phải khớp hướng: ORDER BY a, b DESC cần (a, b DESC)."
      ]
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Sắp xếp hỗn hợp ASC/DESC",
    "body": [
     {
      "pre": [
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE class_id = 42",
       "ORDER BY session_date DESC, id DESC LIMIT 5;",
       " Limit",
       "   -> Index Scan Backward using lab_att_class_date_idx on lab_attendance",
       "         Index Cond: (class_id = 42)"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Index (class_id, session_date, id) quét ngược được nên phục vụ ORDER BY session_date DESC, id DESC. Nhưng ORDER BY session_date ASC, id DESC (hướng hỗn hợp) không khớp quét xuôi hay ngược, cần index (class_id, session_date ASC, id DESC).",
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "Index nhiều cột không dùng cho điều kiện chỉ trên cột thứ hai",
        "Vi phạm tiền tố trái",
        "Tạo index riêng hoặc đổi thứ tự"
       ],
       [
        "Vẫn thấy Sort dù có index",
        "Hướng ASC/DESC không khớp, hoặc có cột chen giữa",
        "Khớp thứ tự và hướng cột với ORDER BY"
       ],
       [
        "Planner chọn index đơn thay vì index nhiều cột",
        "Ước lượng cho thấy rẻ hơn, hoặc thống kê cũ",
        "ANALYZE; so sánh bằng EXPLAIN ANALYZE"
       ],
       [
        "Index nhiều cột rất lớn",
        "Gồm cả cột dài (text)",
        "Giảm số cột, dùng INCLUDE cho cột phụ (ngày 5)"
       ],
       [
        "Hai index (a) và (a, b) cùng tồn tại",
        "Dư thừa",
        "Bỏ index (a) sau khi kiểm tra"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 4)",
    "body": [
     "Gõ trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Tạo index phục vụ WHERE student_id = X ORDER BY session_date DESC LIMIT 10. Chứng minh bằng EXPLAIN (COSTS OFF) rằng không còn Sort.",
       "Với index (class_id, session_date, id), EXPLAIN (COSTS OFF) cho WHERE class_id = 42 ORDER BY session_date ASC, id DESC LIMIT 5. Có Sort không? Vì sao?",
       "Liệt kê kích thước các index của lab_attendance bằng pg_relation_size để thấy index nhiều cột lớn hơn index đơn."
      ]
     },
     {
      "pre": [
       "-- 1",
       "CREATE INDEX lab_att_student_date_idx ON lab_attendance (student_id, session_date DESC);",
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242 ORDER BY session_date DESC LIMIT 10;",
       "-- Lưu ý: với dữ liệu 10 dòng/học sinh, planner vẫn có thể chọn Bitmap + Sort",
       "-- (Limit -> Sort -> Bitmap Heap Scan -> Bitmap Index Scan on lab_att_student_date_idx).",
       "-- Kết quả thực tế của tài liệu là như vậy: hãy tự kiểm tra trên máy bạn.",
       "",
       "-- 2: có Incremental Sort (Sort Key: session_date, id DESC; Presorted Key: session_date)",
       "--    vì hướng hỗn hợp ASC/DESC không khớp thứ tự index",
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE class_id = 42",
       "ORDER BY session_date ASC, id DESC LIMIT 5;",
       "",
       "-- 3",
       "SELECT indexrelid::regclass AS ten_index,",
       "       pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong",
       "FROM pg_index WHERE indrelid = 'lab_attendance'::regclass",
       "ORDER BY pg_relation_size(indexrelid) DESC, 1::text;",
       "-- lab_att_class_date_idx 15 MB; lab_attendance_pkey 11 MB; lab_att_student_date_idx 11 MB;",
       "-- lab_att_student_idx 4640 kB; lab_att_date_idx 3472 kB"
      ],
      "cap": "Đáp án"
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Phát biểu được quy tắc tiền tố trái.",
       "Đặt cột bằng trước, cột khoảng sau.",
       "Dùng index nhiều cột để loại bỏ bước Sort.",
       "Biết bỏ index dư thừa."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Index (a, b, c) hiệu quả nhất khi điều kiện bắt đầu từ cột nào?",
    "Cột trái nhất (a): quy tắc tiền tố trái",
    [
     "Cột phải nhất (c)",
     "Bất kỳ cột nào",
     "Cột có kiểu số"
    ],
    "Điều kiện chỉ trên b hoặc c không tận dụng được thứ tự index."
   ],
   [
    "Với WHERE class_id = 42 AND session_date >= ..., thứ tự cột index nào tốt hơn?",
    "(class_id, session_date): bằng trước, khoảng sau",
    [
     "(session_date, class_id)",
     "Hai thứ tự như nhau",
     "Không nên dùng index nhiều cột"
    ],
    "Thứ tự ngược phải quét mọi ngày rồi lọc class_id (đọc nhiều trang hơn hàng chục lần)."
   ],
   [
    "Index nhiều cột giúp bỏ node Sort khi nào?",
    "Khi thứ tự và hướng cột index khớp ORDER BY trong dải đã lọc bằng =",
    [
     "Luôn luôn",
     "Chỉ khi có LIMIT lớn",
     "Khi bảng nhỏ"
    ],
    "Kết hợp LIMIT còn cho phép dừng sớm sau vài dòng."
   ],
   [
    "ORDER BY session_date ASC, id DESC có dùng được index (class_id, session_date, id) mà không sort không?",
    "Không hoàn toàn: hướng hỗn hợp cần Sort (Incremental Sort) hoặc index (class_id, session_date ASC, id DESC)",
    [
     "Có, quét xuôi",
     "Có, quét ngược",
     "Không bao giờ dùng được index"
    ],
    "Quét ngược chỉ đảo toàn bộ hướng."
   ],
   [
    "Khi nào nhiều index đơn (BitmapAnd) hợp lý hơn một index nhiều cột?",
    "Khi người dùng lọc theo tổ hợp cột tùy ý, ít lặp mẫu",
    [
     "Khi truy vấn lặp thường xuyên cùng mẫu",
     "Khi cần Index Only Scan",
     "Không bao giờ"
    ],
    "Index nhiều cột đúng thứ tự thường nhanh hơn nhưng kém linh hoạt."
   ],
   [
    "Nếu đã có index (a, b), index (a) riêng thì sao?",
    "Dư thừa, nên bỏ index (a) để tiết kiệm dung lượng và chi phí ghi",
    [
     "Bắt buộc phải giữ",
     "Nhanh hơn hẳn (a, b)",
     "Không ảnh hưởng gì"
    ],
    "Kiểm tra bằng pg_stat_user_indexes trước khi bỏ."
   ]
  ]
 },
 {
  "day": 5,
  "short": "Ngày 5: Partial, expression, covering",
  "title": "Hiệu năng ngày 5: index một phần, biểu thức, covering và bảo trì",
  "dek": "Index WHERE cho dữ liệu lệch, index lower(...), INCLUDE để có Index Only Scan, tìm index không dùng và CONCURRENTLY.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Index một phần (partial)",
    "body": [
     "Chỉ vắng mặt (present = false, khoảng 11%) mới cần tra nhanh; index đầy đủ lãng phí 89% còn lại. Index một phần chỉ chứa dòng thỏa điều kiện:",
     {
      "pre": [
       "CREATE INDEX lab_att_absent_idx ON lab_attendance (student_id) WHERE present = false;",
       "CREATE INDEX lab_att_student_all_idx ON lab_attendance (student_id);",
       "SELECT indexrelid::regclass AS ten_index, pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong",
       "FROM pg_index",
       "WHERE indexrelid IN ('lab_att_absent_idx'::regclass, 'lab_att_student_all_idx'::regclass)",
       "ORDER BY 1::text;",
       " lab_att_absent_idx      | 1208 kB",
       " lab_att_student_all_idx | 4640 kB",
       "",
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242 AND present = false;",
       " Index Scan using lab_att_absent_idx on lab_attendance",
       "   Index Cond: (student_id = 4242)",
       "",
       "DROP INDEX lab_att_student_all_idx;"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Truy vấn phải chứa điều kiện của index thì planner mới dùng. Mẫu hay gặp khác: index duy nhất một phần để cho phép trùng ở dòng xóa mềm (CREATE UNIQUE INDEX ... (email) WHERE deleted_at IS NULL) và index chỉ trên dòng status = 'pending' cho hàng đợi."
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Index biểu thức",
    "body": [
     "Tìm không phân biệt hoa thường WHERE lower(full_name) = ... : index trên full_name không giúp vì điều kiện bọc hàm (ngày 3). Tạo index trên chính biểu thức:",
     {
      "pre": [
       "-- chưa có index: Seq Scan, Filter: (lower(full_name) = 'nguyễn văn an'), Rows Removed by Filter: 49959",
       "CREATE INDEX lab_students_lower_name_idx ON lab_students (lower(full_name));",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT id, full_name FROM lab_students WHERE lower(full_name) = 'nguyễn văn an';",
       " Bitmap Heap Scan on lab_students (actual rows=41 loops=1)",
       "   Recheck Cond: (lower(full_name) = 'nguyễn văn an'::text)",
       "   -> Bitmap Index Scan on lab_students_lower_name_idx (actual rows=41 loops=1)"
      ],
      "cap": "SQL và kết quả mong đợi"
     },
     "Điều kiện phải viết đúng biểu thức trong index. Hàm trong index phải IMMUTABLE (ngày 12 Giai đoạn 2). Ví dụ khác, tìm theo ngày đăng ký theo giờ Việt Nam:",
     {
      "pre": [
       "CREATE INDEX lab_students_month_idx",
       "    ON lab_students (((created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date));",
       "",
       "EXPLAIN (COSTS OFF) SELECT count(*) FROM lab_students",
       "WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = '2026-03-10';",
       " Aggregate",
       "   -> Bitmap Heap Scan on lab_students",
       "         -> Bitmap Index Scan on lab_students_month_idx",
       "               Index Cond: (((created_at AT TIME ZONE 'Asia/Ho_Chi_Minh'::text))::date = '2026-03-10'::date)"
      ],
      "cap": "SQL và kết quả mong đợi"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Index covering và Index Only Scan",
    "body": [
     "Khi truy vấn chỉ cần các cột nằm trong index, PostgreSQL không đọc bảng: Index Only Scan. INCLUDE thêm cột \"đi kèm\" (lưu nhưng không dùng để tìm). Bài toán: lấy session_date và score của một học sinh.",
     {
      "pre": [
       "CREATE INDEX lab_att_cover_idx ON lab_attendance (student_id) INCLUDE (session_date, score);",
       "VACUUM lab_attendance;",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, BUFFERS, SUMMARY OFF)",
       "SELECT session_date, score FROM lab_attendance WHERE student_id = 4242;",
       "",
       " Index Only Scan using lab_att_cover_idx on lab_attendance (actual rows=10 loops=1)",
       "   Index Cond: (student_id = 4242)",
       "   Heap Fetches: 0",
       "   Buffers: shared hit=1 read=3"
      ],
      "cap": "SQL và kết quả mong đợi (trước đó là Bitmap Heap Scan, Buffers: shared hit=10 read=3)"
     },
     {
      "tbl": [
       [
        "Phần",
        "Ý nghĩa"
       ],
       [
        "INCLUDE (session_date, score)",
        "Hai cột đi kèm, lưu trong index nhưng không ảnh hưởng thứ tự tìm kiếm."
       ],
       [
        "VACUUM",
        "Cập nhật visibility map để Index Only Scan biết không cần kiểm tra bảng."
       ],
       [
        "Heap Fetches: 0",
        "Số lần vẫn phải mở bảng; 0 là lý tưởng, lớn nghĩa là visibility map chưa cập nhật, cần VACUUM."
       ]
      ]
     },
     {
      "note": "Index covering nhanh nhưng rộng hơn. Chỉ áp dụng cho truy vấn nóng, trả ít cột. Đừng INCLUDE cột dài như note kiểu text.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Bảo trì index: tìm index không dùng, tạo không chặn ghi",
    "body": [
     "pg_stat_user_indexes đếm số lần mỗi index được quét kể từ lần reset thống kê gần nhất:",
     {
      "pre": [
       "SELECT indexrelname, idx_scan, pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong",
       "FROM pg_stat_user_indexes",
       "WHERE relname IN ('lab_attendance', 'lab_students')",
       "ORDER BY idx_scan, indexrelname;",
       "-- ví dụ: lab_att_absent_idx idx_scan=0 (1208 kB); lab_att_class_date_idx 0 (15 MB);",
       "-- lab_students_month_idx 0 (352 kB); lab_attendance_pkey 6 (11 MB) ..."
      ],
      "cap": "SQL (kết quả rút gọn)"
     },
     "Index có idx_scan = 0 sau một thời gian dài (ít nhất một chu kỳ nghiệp vụ như hết tháng) là ứng viên để bỏ, trừ khóa chính/UNIQUE (phục vụ ràng buộc).",
     {
      "tbl": [
       [
        "Lệnh",
        "Chặn ghi?",
        "Ghi chú"
       ],
       [
        "CREATE INDEX",
        "Có (chặn INSERT/UPDATE/DELETE lúc dựng)",
        "Nhanh nhất; ổn khi bảng nhỏ hoặc lúc bảo trì"
       ],
       [
        "CREATE INDEX CONCURRENTLY",
        "Không",
        "Chậm hơn (hai lượt quét); không chạy trong transaction"
       ],
       [
        "REINDEX INDEX CONCURRENTLY",
        "Không",
        "Dựng lại index bị phình hoặc hỏng"
       ]
      ]
     },
     {
      "pre": [
       "CREATE INDEX CONCURRENTLY lab_att_note_flag_idx",
       "    ON lab_attendance (id) WHERE note IS NOT NULL;",
       "",
       "-- Nếu bị hủy giữa chừng sẽ để lại index INVALID; tìm và xóa:",
       "SELECT indexrelid::regclass AS index_hong FROM pg_index WHERE NOT indisvalid;",
       "-- (0 rows) là bình thường",
       "",
       "REINDEX INDEX CONCURRENTLY lab_att_note_flag_idx;"
      ],
      "cap": "SQL"
     },
     {
      "note": "Bảng đang bị ghi nhiều trên production: luôn dùng CONCURRENTLY khi tạo hoặc dựng lại index. Đặt lock_timeout (Giai đoạn 2 ngày 9) để tránh chờ khóa vô hạn.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Bảng xử lý lỗi thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "Index một phần không được dùng",
        "Truy vấn thiếu điều kiện của index, hoặc viết khác (NOT present thay vì present = false)",
        "Lặp lại đúng điều kiện trong WHERE"
       ],
       [
        "Index biểu thức không được dùng",
        "Biểu thức truy vấn khác biểu thức index",
        "Viết giống hệt (kể cả tên hàm, tham số)"
       ],
       [
        "ERROR: functions in index expression must be marked IMMUTABLE",
        "Dùng hàm không IMMUTABLE (now(), date_trunc trên timestamptz)",
        "Dùng biểu thức immutable (AT TIME ZONE '...' cố định)"
       ],
       [
        "Index Only Scan nhưng Heap Fetches lớn",
        "Visibility map chưa cập nhật",
        "VACUUM ten_bang;"
       ],
       [
        "ERROR: CREATE INDEX CONCURRENTLY cannot run inside a transaction block",
        "Đặt trong BEGIN",
        "Chạy ngoài transaction"
       ],
       [
        "Có index tên lạ ..._ccnew hoặc INVALID",
        "CONCURRENTLY bị gián đoạn",
        "DROP INDEX rồi tạo lại"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 5)",
    "body": [
     "Gõ trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Tạo index một phần phục vụ \"các buổi có điểm\": WHERE score IS NOT NULL trên student_id; chứng minh nó được dùng cho WHERE student_id = 4242 AND score IS NOT NULL (COSTS OFF).",
       "Tạo index biểu thức lower(city) cho lab_students và chứng minh WHERE lower(city) = 'huế' dùng nó (hoặc bitmap scan).",
       "Liệt kê các index chưa được dùng lần nào (idx_scan = 0) trên hai bảng lab_*, loại trừ khóa chính.",
       "Xóa các index dư hoặc không dùng đã tạo trong bài này: lab_att_scored_idx, lab_students_lower_city_idx, lab_att_note_flag_idx, lab_students_month_idx."
      ]
     },
     {
      "pre": [
       "-- 1",
       "CREATE INDEX lab_att_scored_idx ON lab_attendance (student_id) WHERE score IS NOT NULL;",
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242 AND score IS NOT NULL;",
       "-- Bitmap Heap Scan: Recheck Cond: ((student_id = 4242) AND (score IS NOT NULL))",
       "--   -> Bitmap Index Scan on lab_att_scored_idx",
       "",
       "-- 2",
       "CREATE INDEX lab_students_lower_city_idx ON lab_students (lower(city));",
       "ANALYZE lab_students;",
       "EXPLAIN (COSTS OFF) SELECT * FROM lab_students WHERE lower(city) = 'huế' AND id < 1000;",
       "-- Lưu ý: với kết hợp id < 1000, planner có thể chọn Index Scan lab_students_pkey",
       "-- (Filter: lower(city) = 'huế') thay vì index biểu thức: hãy tự kiểm tra trên máy bạn.",
       "",
       "-- 3",
       "SELECT s.indexrelname, pg_size_pretty(pg_relation_size(s.indexrelid)) AS dung_luong",
       "FROM pg_stat_user_indexes s",
       "JOIN pg_index i ON i.indexrelid = s.indexrelid",
       "WHERE s.relname IN ('lab_attendance', 'lab_students')",
       "  AND s.idx_scan = 0 AND NOT i.indisprimary",
       "ORDER BY s.indexrelname;",
       "",
       "-- 4",
       "DROP INDEX lab_att_scored_idx, lab_students_lower_city_idx,",
       "           lab_att_note_flag_idx, lab_students_month_idx;"
      ],
      "cap": "Đáp án"
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Tạo index một phần và nhớ điều kiện phải khớp.",
       "Tạo index biểu thức với biểu thức viết đúng như truy vấn.",
       "Đạt Index Only Scan bằng INCLUDE và VACUUM.",
       "Tìm index không dùng, dùng CONCURRENTLY khi tạo/dựng lại."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Index một phần WHERE present = false có lợi gì?",
    "Nhỏ hơn nhiều (khoảng 1/9) vì chỉ chứa dòng vắng mặt",
    [
     "Nhanh hơn cho mọi truy vấn",
     "Thay được khóa chính",
     "Cho phép NULL trùng"
    ],
    "Ví dụ 1208 kB so với 4640 kB."
   ],
   [
    "Truy vấn WHERE student_id = 4242 (không có present = false) có dùng được lab_att_absent_idx không?",
    "Không, truy vấn phải chứa điều kiện của index một phần",
    [
     "Có, luôn luôn",
     "Có nếu ANALYZE",
     "Chỉ khi dùng CONCURRENTLY"
    ],
    "Cũng cần viết đúng dạng (present = false, không phải NOT present)."
   ],
   [
    "Để WHERE lower(full_name) = ... dùng index cần làm gì?",
    "Tạo index biểu thức ON lab_students (lower(full_name)) và viết điều kiện y hệt",
    [
     "Tạo index thường trên full_name",
     "Dùng text_pattern_ops",
     "Không thể tối ưu"
    ],
    "Hàm trong index phải IMMUTABLE."
   ],
   [
    "INCLUDE trong CREATE INDEX dùng để làm gì?",
    "Lưu thêm cột vào index để có Index Only Scan, không dùng cột đó để tìm kiếm",
    [
     "Thêm ràng buộc UNIQUE",
     "Sắp xếp theo cột phụ",
     "Tăng tốc ghi"
    ],
    "Nên kèm VACUUM để visibility map cập nhật, Heap Fetches về 0."
   ],
   [
    "CREATE INDEX CONCURRENTLY khác CREATE INDEX thường thế nào?",
    "Không chặn ghi nhưng chậm hơn và không chạy trong transaction",
    [
     "Nhanh hơn và chặn ghi",
     "Chỉ dùng cho khóa chính",
     "Tạo index trong bộ nhớ"
    ],
    "Nếu bị hủy sẽ để lại index INVALID, cần DROP rồi tạo lại."
   ],
   [
    "Index có idx_scan = 0 sau thời gian dài nên xử lý thế nào?",
    "Là ứng viên để bỏ, trừ khóa chính/UNIQUE phục vụ ràng buộc",
    [
     "Giữ vĩnh viễn",
     "Chuyển thành khóa chính",
     "Chạy REINDEX mỗi ngày"
    ],
    "Quan sát ít nhất một chu kỳ nghiệp vụ như hết tháng."
   ]
  ]
 }
];
DATA.forEach(function (d) {
  C.lessons.push({
    id: 'pgz' + d.day, group: GROUP, short: d.short, title: d.title, dek: d.dek,
    theory: d.theory, quiz: C.QZ(400 + d.day, d.quiz),
    lab: { host: 'vps', user: 'haidangphan', items: [] }, debugs: []
  });
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
