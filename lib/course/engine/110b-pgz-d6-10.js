(function (G) {
'use strict';
/* Nhóm "PostgreSQL GĐ3: Performance": ngày 6-10 của tài liệu "PostgreSQL từ Core đến Advanced - Giai đoạn 3: Indexing và Performance"
   (schema EduTrack, container pg-edutrack, database edutrack, user duongpd). Mỗi bài: lý thuyết theo ngày, bài tập tự làm và quiz.
   Lab SQL chưa có: học viên tự gõ trong psql thật. Dữ liệu nằm trong DATA (JSON). */
var C = G.COURSE;
var GROUP = 'PostgreSQL GĐ3: Performance';
var DATA = [
 {
  "day": 6,
  "short": "Ngày 6: Join và thống kê",
  "title": "PostgreSQL GĐ3 ngày 6: thuật toán join và thống kê",
  "dek": "Nested Loop, Hash Join, Merge Join; work_mem và sort tràn đĩa; ANALYZE, CREATE STATISTICS để sửa ước lượng sai.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Ba thuật toán join",
    "body": [
     "Mục tiêu hôm nay: nhận ra ba thuật toán join, hiểu vì sao ước lượng sai và sửa bằng ANALYZE và thống kê mở rộng. Planner tự chọn thuật toán; bạn đọc kế hoạch để biết nó chọn gì và có hợp lý không.",
     {
      "tbl": [
       [
        "Thuật toán",
        "Cách làm",
        "Thắng khi"
       ],
       [
        "Nested Loop",
        "Với mỗi dòng bảng ngoài, tra index bảng trong",
        "Bảng ngoài ít dòng, bảng trong có index trên cột join"
       ],
       [
        "Hash Join",
        "Dựng bảng băm từ bảng nhỏ, quét bảng lớn tra băm",
        "Không có index; join bằng =; bảng băm vừa work_mem"
       ],
       [
        "Merge Join",
        "Sắp xếp hai bên theo cột join rồi trộn",
        "Hai bên đã có thứ tự (index) hoặc rất lớn"
       ]
      ]
     },
     {
      "note": "Trước các bài hôm nay, tài liệu xóa mọi index trừ khóa chính của lab_attendance và lab_students rồi tạo lại hai index: lab_att_student_idx (student_id) và lab_att_class_date_idx (class_id, session_date, id), sau đó ANALYZE lab_attendance. Đoạn DO dùng PL/pgSQL (Giai đoạn 2, ngày 12).",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "Nested Loop trong thực tế",
    "body": [
     "Ví dụ A: một học sinh cụ thể (1 dòng ngoài) thì Nested Loop tra index:",
     {
      "pre": [
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT s.full_name, a.session_date",
       "FROM lab_students s JOIN lab_attendance a ON a.student_id = s.id",
       "WHERE s.id = 777;",
       "",
       " Nested Loop (actual rows=10 loops=1)",
       "   -> Index Scan using lab_students_pkey on lab_students s (actual rows=1 loops=1)",
       "         Index Cond: (id = 777)",
       "   -> Bitmap Heap Scan on lab_attendance a (actual rows=10 loops=1)",
       "         Recheck Cond: (student_id = 777)",
       "         -> Bitmap Index Scan on lab_att_student_idx (actual rows=10 loops=1)",
       "               Index Cond: (student_id = 777)"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Ví dụ B: các buổi của một ngày (700 dòng) ghép với bảng nhỏ 200 lớp:",
     {
      "pre": [
       "CREATE TABLE lab_classes AS",
       "SELECT g AS id, 'Lớp ' || g AS name, 1 + g % 40 AS tutor_id FROM generate_series(1, 200) g;",
       "ALTER TABLE lab_classes ADD PRIMARY KEY (id);",
       "ANALYZE lab_classes;",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT c.name, count(*)",
       "FROM lab_attendance a JOIN lab_classes c ON c.id = a.class_id",
       "WHERE a.session_date = '2026-03-10'",
       "GROUP BY c.name;",
       "",
       " HashAggregate (actual rows=200 loops=1)",
       "   Group Key: c.name",
       "   -> Nested Loop (actual rows=700 loops=1)",
       "         -> Seq Scan on lab_classes c (actual rows=200 loops=1)",
       "         -> Index Only Scan using lab_att_class_date_idx on lab_attendance a (actual rows=4 loops=200)",
       "               Index Cond: ((class_id = c.id) AND (session_date = '2026-03-10'::date))",
       "               Heap Fetches: 0"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Bảng ngoài là lab_classes (200 dòng). Với mỗi lớp, planner tra index nhiều cột đúng ngày cần: 200 lần tra rất nhanh thay vì quét 500.000 dòng. Nếu phía trong không có index phù hợp, planner chuyển sang Hash Join."
    ]
   },
   {
    "tag": "So sánh",
    "title": "Ép từng thuật toán bằng enable_*",
    "body": [
     "Truy vấn: đếm điểm danh của học sinh lớp 9 (khoảng 7.000 học sinh, 70.000 dòng). Planner tự chọn Nested Loop (Execution Time 27,8 ms):",
     {
      "pre": [
       "EXPLAIN (ANALYZE, COSTS OFF, SUMMARY ON)",
       "SELECT count(*) FROM lab_students s JOIN lab_attendance a ON a.student_id = s.id",
       "WHERE s.grade = 9;",
       "",
       " Aggregate (actual time=27.729..27.730 rows=1 loops=1)",
       "   -> Nested Loop (actual time=0.012..24.661 rows=71430 loops=1)",
       "         -> Seq Scan on lab_students s (rows=7143)  Filter: (grade = 9)",
       "         -> Index Only Scan using lab_att_student_idx on lab_attendance a (rows=10 loops=7143)",
       " Execution Time: 27.799 ms"
      ]
     },
     "Cấm Nested Loop (enable_nestloop = off không cấm hẳn mà đẩy chi phí rất cao): ra Hash Join, 76,7 ms.",
     {
      "pre": [
       "SET enable_nestloop = off;",
       "-- chạy lại EXPLAIN trên",
       " Aggregate (actual time=76.621..76.626 rows=1 loops=1)",
       "   -> Hash Join (actual time=5.250..73.759 rows=71430 loops=1)",
       "         Hash Cond: (a.student_id = s.id)",
       "         -> Seq Scan on lab_attendance a (rows=500000)",
       "         -> Hash (rows=7143)  Buckets: 8192 Batches: 1 Memory Usage: 316kB",
       "               -> Seq Scan on lab_students s  Filter: (grade = 9)",
       " Execution Time: 76.701 ms"
      ]
     },
     "Cấm thêm Hash Join: ra Merge Join, 63,7 ms.",
     {
      "pre": [
       "SET enable_nestloop = off;",
       "SET enable_hashjoin = off;",
       " Aggregate (actual time=63.647..63.649 rows=1 loops=1)",
       "   -> Merge Join (actual time=4.217..60.314 rows=71430 loops=1)",
       "         Merge Cond: (a.student_id = s.id)",
       "         -> Index Only Scan using lab_att_student_idx on lab_attendance a",
       "         -> Sort  Sort Key: s.id  Sort Method: quicksort Memory: 193kB",
       "               -> Seq Scan on lab_students s  Filter: (grade = 9)",
       " Execution Time: 63.732 ms"
      ]
     },
     "Thuật toán planner tự chọn thường nhanh nhất hoặc sát nhất. Nếu ép enable_* mà truy vấn nhanh hơn rõ rệt, đó là dấu hiệu planner ước lượng sai (xem phần thống kê): hãy sửa gốc thay vì đặt enable_* vĩnh viễn.",
     {
      "note": "SET enable_... chỉ hiệu lực trong phiên hiện tại, mất khi đóng psql hoặc chạy RESET ALL;. Tuyệt đối không đặt enable_hashjoin = off (hay tương tự) trong cấu hình toàn cục.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cấu hình",
    "title": "work_mem: bộ nhớ cho sort và hash",
    "body": [
     "work_mem (mặc định 4MB) là lượng bộ nhớ mỗi thao tác sort/hash được dùng trước khi tràn ra đĩa. Một truy vấn có thể dùng nhiều lần work_mem (mỗi node một lần). Sắp xếp 500.000 dòng:",
     {
      "pre": [
       "SET work_mem = '1MB';",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF)",
       "SELECT * FROM lab_attendance ORDER BY score, id;",
       " Sort Method: external merge Disk: 14872kB",
       "",
       "SET work_mem = '256MB';",
       "-- chạy lại cùng truy vấn",
       " Sort Method: quicksort Memory: 36221kB"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     {
      "tbl": [
       [
        "Dòng trong kế hoạch",
        "Ý nghĩa"
       ],
       [
        "Sort Method: external merge Disk: ...kB",
        "Sắp xếp phải ghi ra đĩa"
       ],
       [
        "Sort Method: quicksort Memory: ...kB",
        "Sắp xếp hoàn toàn trong bộ nhớ"
       ],
       [
        "Hash ... Batches: 8 trở lên",
        "Bảng băm lớn hơn work_mem, chia nhiều đợt"
       ]
      ]
     },
     {
      "note": "Tăng work_mem cho phiên/truy vấn cần thiết (SET LOCAL work_mem trong transaction) thay vì tăng toàn cục: 100 kết nối x vài node x 256MB sẽ làm cạn RAM.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Thống kê cũ làm planner đi sai",
    "body": [
     "Thống kê chỉ cập nhật khi ANALYZE chạy (thủ công hoặc autoanalyze). Mô phỏng: tạo bảng 10.000 dòng, đổi gần hết giá trị mà chưa ANALYZE:",
     {
      "pre": [
       "CREATE TABLE lab_stale AS SELECT g AS id, 'moi' AS tt FROM generate_series(1, 10000) g;",
       "CREATE INDEX lab_stale_tt_idx ON lab_stale (tt);",
       "ANALYZE lab_stale;",
       "UPDATE lab_stale SET tt = 'cu' WHERE id > 10;",
       "EXPLAIN SELECT * FROM lab_stale WHERE tt = 'cu';",
       "",
       " Index Scan using lab_stale_tt_idx on lab_stale (cost=0.29..4.30 rows=1 width=8)",
       "   Index Cond: (tt = 'cu'::text)"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "tt = 'cu' thực ra chiếm 99,9% số dòng nhưng planner ước lượng rất ít (rows=1) và chọn index. Chạy ANALYZE rồi EXPLAIN lại:",
     {
      "pre": [
       "ANALYZE lab_stale;",
       "EXPLAIN SELECT * FROM lab_stale WHERE tt = 'cu';",
       "",
       " Seq Scan on lab_stale (cost=0.00..232.00 rows=9990 width=7)",
       "   Filter: (tt = 'cu'::text)",
       "",
       "DROP TABLE lab_stale;"
      ]
     },
     {
      "note": "Autovacuum tự ANALYZE khi khoảng 10% dòng đổi (cộng ngưỡng cố định). Với bảng rất lớn, 10% là rất nhiều: hạ ngưỡng riêng cho bảng bằng ALTER TABLE t SET (autovacuum_analyze_scale_factor = 0.02);. Giai đoạn 4 sẽ học kỹ autovacuum.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Thống kê mở rộng và statistics target",
    "body": [
     "Ở ngày 2, planner ước lượng gần 70 dòng cho city = 'TP.HCM' AND school = 'THPT số 6' trong khi thực tế là 417, vì hai cột phụ thuộc nhau. Báo cho PostgreSQL biết:",
     {
      "pre": [
       "CREATE STATISTICS lab_students_city_school (dependencies, ndistinct)",
       "    ON city, school FROM lab_students;",
       "ANALYZE lab_students;",
       "EXPLAIN SELECT * FROM lab_students WHERE city = 'TP.HCM' AND school = 'THPT số 6';",
       "",
       " Seq Scan on lab_students (cost=0.00..1869.00 rows=416 width=147)",
       "   Filter: ((city = 'TP.HCM'::text) AND (school = 'THPT số 6'::text))",
       "",
       "SELECT stxname, stxkeys, stxkind FROM pg_statistic_ext ORDER BY stxname;",
       "          stxname          | stxkeys | stxkind",
       "  lab_students_city_school | 5 6     | {d,f}"
      ]
     },
     {
      "tbl": [
       [
        "Thành phần",
        "Ý nghĩa"
       ],
       [
        "dependencies",
        "Cột này suy ra cột kia"
       ],
       [
        "ndistinct",
        "Số tổ hợp khác nhau (cho GROUP BY)"
       ],
       [
        "mcv",
        "Các tổ hợp giá trị phổ biến"
       ],
       [
        "ANALYZE sau đó",
        "Bắt buộc, để thống kê mới được thu thập"
       ],
       [
        "rows=416",
        "Ước lượng sau khi có thống kê, gần số thật (417)"
       ]
      ]
     },
     {
      "note": "Thống kê mở rộng chỉ cứu được các tổ hợp có thật. Với tổ hợp mâu thuẫn (ví dụ 'Hà Nội' cùng 'THPT số 6', không bao giờ xảy ra), mô hình phụ thuộc có thể ước lượng cao. Đây là giới hạn đã biết.",
      "kind": "warn"
     },
     "Mặc định mỗi cột lưu tối đa 100 giá trị phổ biến và 100 mốc biểu đồ (default_statistics_target = 100). Cột phân bố lệch nhiều giá trị có thể cần chi tiết hơn:",
     {
      "pre": [
       "ALTER TABLE lab_attendance ALTER COLUMN student_id SET STATISTICS 500;",
       "ANALYZE lab_attendance;"
      ]
     },
     "Cái giá: ANALYZE lâu hơn và bộ nhớ thống kê lớn hơn. Chỉ dùng khi đã chứng minh ước lượng của cột đó là nguyên nhân."
    ]
   },
   {
    "tag": "Xử lý lỗi",
    "title": "Bảng xử lý triệu chứng thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "Truy vấn nhanh sau SET enable_hashjoin = off",
        "Planner ước lượng sai số dòng",
        "Sửa thống kê (ANALYZE, CREATE STATISTICS); đừng giữ enable_*"
       ],
       [
        "Hash Join Batches: 8 hoặc hơn",
        "work_mem nhỏ hơn bảng băm",
        "SET LOCAL work_mem hoặc lọc bớt trước khi join"
       ],
       [
        "Sort Method: external merge Disk",
        "Sắp xếp tràn bộ nhớ",
        "Index theo thứ tự cần, hoặc tăng work_mem cho truy vấn đó"
       ],
       [
        "Nested Loop với loops rất lớn",
        "Bảng ngoài bị ước lượng quá ít dòng",
        "So rows ước lượng với thực tế; ANALYZE"
       ],
       [
        "Đã CREATE STATISTICS mà ước lượng không đổi",
        "Chưa ANALYZE sau đó",
        "ANALYZE ten_bang;"
       ],
       [
        "Hết RAM khi nhiều kết nối",
        "work_mem toàn cục quá lớn",
        "Giữ mặc định, nâng theo từng phiên"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 6)",
    "body": [
     "Gõ trực tiếp trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Chạy EXPLAIN (COSTS OFF) cho truy vấn join lab_students với lab_attendance theo id = 777, rồi theo grade = 9. Nhận xét thuật toán join ở mỗi trường hợp.",
       "Dùng SET LOCAL work_mem = '64MB' trong transaction và kiểm tra SHOW work_mem ở cuối transaction và ngay sau COMMIT.",
       "Tạo thống kê mở rộng kiểu ndistinct cho cặp (city, grade) của lab_students rồi ANALYZE, và xem trong pg_stats_ext (cột n_distinct).",
       "Xóa bảng tạm lab_classes đã tạo ở ví dụ B."
      ]
     },
     "Đáp án gợi ý:",
     {
      "pre": [
       "-- 1. id = 777 và grade = 9 đều ra Nested Loop (Index Only Scan ở cả hai phía với id = 777)",
       "EXPLAIN (COSTS OFF)",
       "SELECT count(*) FROM lab_students s JOIN lab_attendance a ON a.student_id = s.id WHERE s.id = 777;",
       "EXPLAIN (COSTS OFF)",
       "SELECT count(*) FROM lab_students s JOIN lab_attendance a ON a.student_id = s.id WHERE s.grade = 9;",
       "",
       "-- 2. trong transaction hiện 64MB, sau COMMIT trở về 4MB",
       "BEGIN;",
       "SET LOCAL work_mem = '64MB';",
       "SHOW work_mem;",
       "COMMIT;",
       "SHOW work_mem;",
       "",
       "-- 3. kết quả mẫu: {\"4, 6\": 42}",
       "CREATE STATISTICS lab_students_city_grade (ndistinct) ON city, grade FROM lab_students;",
       "ANALYZE lab_students;",
       "SELECT statistics_name, n_distinct FROM pg_stats_ext WHERE statistics_name = 'lab_students_city_grade';",
       "",
       "-- 4.",
       "DROP TABLE lab_classes;"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Nested Loop thắng khi nào?",
    "Bảng ngoài ít dòng và bảng trong có index trên cột join",
    [
     "Hai bảng đều rất lớn và không có index",
     "Chỉ khi join bằng điều kiện khác (<, >)",
     "Luôn nhanh nhất trong mọi trường hợp"
    ],
    "Nested Loop tra index cho từng dòng ngoài, nên hợp khi số dòng ngoài ít."
   ],
   [
    "Hash Join dùng khi nào và cần gì?",
    "Join bằng =, thường không có index; bảng băm dựng từ bảng nhỏ và nên vừa work_mem",
    [
     "Join bất kỳ điều kiện nào kể cả <, >",
     "Cần cả hai bảng đã được sắp xếp",
     "Chỉ dùng được khi có PRIMARY KEY"
    ],
    "Hash Join quét bảng lớn một lần và tra bảng băm."
   ],
   [
    "Merge Join cần gì ở hai phía?",
    "Cả hai bên được sắp xếp theo cột join (qua index hoặc Sort)",
    [
     "Cả hai bảng phải có bảng băm",
     "Chỉ một bảng có dữ liệu",
     "Phải bật enable_hashjoin"
    ],
    "Nó trộn hai dãy đã có thứ tự."
   ],
   [
    "Vì sao không đặt enable_hashjoin = off trong cấu hình toàn cục?",
    "Chỉ nên dùng để thử nghiệm trong phiên; ép toàn cục làm các truy vấn khác chậm và che giấu nguyên nhân là ước lượng sai",
    [
     "Vì lệnh đó làm PostgreSQL ngừng chạy",
     "Vì nó xóa index",
     "Vì nó chỉ chạy được với superuser"
    ],
    "Nếu ép enable_* mà nhanh hơn thì sửa thống kê hoặc index."
   ],
   [
    "Dòng \"Sort Method: external merge Disk: 14872kB\" nghĩa là gì và xử lý ra sao?",
    "Sort tràn work_mem phải ghi ra đĩa; dùng index đúng thứ tự hoặc SET LOCAL work_mem cho truy vấn đó",
    [
     "Sort đã chạy hoàn toàn trong RAM",
     "Bảng bị hỏng",
     "Phải tăng work_mem toàn cục lên mức lớn nhất"
    ],
    "Tăng toàn cục có thể làm cạn RAM vì nhiều kết nối và nhiều node."
   ],
   [
    "Sau UPDATE hàng loạt, planner vẫn ước lượng rows=1 nhưng thực tế gần 10.000 dòng. Sửa thế nào?",
    "Chạy ANALYZE bảng để cập nhật thống kê",
    [
     "DROP INDEX rồi bỏ qua",
     "Tăng work_mem",
     "Đặt enable_seqscan = off vĩnh viễn"
    ],
    "Thống kê chỉ đổi khi ANALYZE hoặc autoanalyze chạy."
   ],
   [
    "Khi nào dùng CREATE STATISTICS, và cần làm gì sau đó?",
    "Khi các cột phụ thuộc nhau làm planner ước lượng thấp; phải ANALYZE lại bảng",
    [
     "Khi muốn tạo index nhanh hơn",
     "Khi cần đổi kiểu dữ liệu; không cần ANALYZE",
     "Khi bảng chưa có khóa chính"
    ],
    "Không ANALYZE thì thống kê mới chưa được thu thập, ước lượng không đổi."
   ],
   [
    "SET LOCAL work_mem = '64MB' có hiệu lực đến khi nào?",
    "Hết transaction hiện tại (COMMIT hoặc ROLLBACK)",
    [
     "Đến khi tắt server",
     "Mãi mãi cho mọi kết nối",
     "Chỉ trong đúng một câu lệnh"
    ],
    "Sau COMMIT work_mem trở về 4MB."
   ]
  ]
 },
 {
  "day": 7,
  "short": "Ngày 7: pg_stat_statements",
  "title": "PostgreSQL GĐ3 ngày 7: pg_stat_statements và quy trình xử lý truy vấn chậm",
  "dek": "Xếp hạng truy vấn tốn nhất, quy trình 5 bước, log_min_duration_statement, auto_explain và pg_stat_activity.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "pg_stat_statements: tìm truy vấn đáng tối ưu",
    "body": [
     "Extension cộng dồn thống kê theo dạng truy vấn (hằng số thay bằng $1, $2): số lần gọi, tổng thời gian, số dòng, số trang đọc. Nhờ đó bạn biết truy vấn nào đáng tối ưu nhất toàn hệ thống chứ không chỉ truy vấn bạn nghi ngờ. Cần shared_preload_libraries (mục 15.3 Giai đoạn 2).",
     {
      "pre": [
       "CREATE EXTENSION IF NOT EXISTS pg_stat_statements;",
       "SELECT pg_stat_statements_reset();"
      ]
     },
     "Tạo workload giả lập bằng DO chạy lặp trong server:",
     {
      "pre": [
       "DO $$",
       "DECLARE i integer; n bigint;",
       "BEGIN",
       "    FOR i IN 1..300 LOOP",
       "        SELECT count(*) INTO n FROM lab_attendance WHERE student_id = i * 37;",
       "    END LOOP;",
       "    FOR i IN 1..40 LOOP",
       "        SELECT count(*) INTO n FROM lab_attendance WHERE session_date = date '2025-01-01' + i;",
       "    END LOOP;",
       "    FOR i IN 1..20 LOOP",
       "        SELECT count(*) INTO n FROM lab_attendance",
       "        WHERE note LIKE '%phụ huynh%' AND id < i * 25000;",
       "    END LOOP;",
       "    FOR i IN 1..200 LOOP",
       "        SELECT count(*) INTO n FROM lab_students WHERE lower(full_name) = 'lê thị an';",
       "    END LOOP;",
       "END;",
       "$$;"
      ]
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Đọc bảng xếp hạng",
    "body": [
     "Các truy vấn đắt nhất theo tổng thời gian (bỏ qua khối DO bọc ngoài):",
     {
      "pre": [
       "SELECT calls,",
       "       round(total_exec_time::numeric, 0) AS tong_ms,",
       "       round(mean_exec_time::numeric, 2) AS tb_ms,",
       "       rows,",
       "       left(regexp_replace(query, '\\s+', ' ', 'g'), 60) AS query",
       "FROM pg_stat_statements",
       "WHERE query LIKE '%lab_%' AND query NOT LIKE '%pg_stat_statements%'",
       "  AND query NOT LIKE 'DO %'",
       "ORDER BY total_exec_time DESC",
       "LIMIT 6;",
       "",
       " calls | tong_ms | tb_ms | rows | query",
       "   200 |    1942 |  9.71 |  200 | SELECT count(*) FROM lab_students WHERE lower(full_name) = $",
       "    40 |     908 | 22.69 |   40 | SELECT count(*) FROM lab_attendance WHERE session_date = dat",
       "    20 |     706 | 35.30 |   20 | SELECT count(*) FROM lab_attendance WHERE note LIKE $9 AND i",
       "   300 |       1 |  0.00 |  300 | SELECT count(*) FROM lab_attendance WHERE student_id = i * $"
      ],
      "cap": "Kết quả mong đợi"
     },
     {
      "tbl": [
       [
        "Cột",
        "Ý nghĩa"
       ],
       [
        "calls",
        "Số lần dạng truy vấn này được chạy"
       ],
       [
        "total_exec_time / mean_exec_time",
        "Tổng và trung bình thời gian thực thi (ms)"
       ],
       [
        "rows",
        "Tổng số dòng trả về/bị ảnh hưởng"
       ],
       [
        "query",
        "Dạng đã chuẩn hóa, các lần gọi khác tham số gộp làm một"
       ]
      ]
     },
     "Một truy vấn đáng tối ưu có thể rơi vào ba dạng, nên sắp xếp theo từng tiêu chí:",
     {
      "tbl": [
       [
        "Sắp xếp theo",
        "Tìm ra",
        "Ví dụ"
       ],
       [
        "total_exec_time",
        "Tốn nhiều thời gian máy nhất toàn hệ thống",
        "Truy vấn 1 ms nhưng gọi hàng triệu lần"
       ],
       [
        "mean_exec_time",
        "Từng lần chạy chậm",
        "Báo cáo nặng chạy mỗi đêm"
       ],
       [
        "calls",
        "Chạy quá thường xuyên",
        "Lỗi N+1: ứng dụng gọi lặp"
       ],
       [
        "shared_blks_read",
        "Đọc nhiều từ đĩa",
        "Quét bảng lớn không có index"
       ]
      ]
     },
     {
      "pre": [
       "SELECT calls, shared_blks_hit + shared_blks_read AS tong_trang,",
       "       left(regexp_replace(query, '\\s+', ' ', 'g'), 60) AS query",
       "FROM pg_stat_statements",
       "WHERE query LIKE '%lab_%' AND query NOT LIKE '%pg_stat_statements%'",
       "  AND query NOT LIKE 'DO %'",
       "ORDER BY shared_blks_hit + shared_blks_read DESC",
       "LIMIT 4;"
      ],
      "cap": "Xếp theo số trang chạm tới (kết quả: 223800, 130000, 49249, 1200 trang)"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Quy trình 5 bước xử lý truy vấn chậm",
    "body": [
     {
      "tbl": [
       [
        "Bước",
        "Việc làm",
        "Công cụ"
       ],
       [
        "1. Tìm",
        "Xếp hạng truy vấn tốn nhất",
        "pg_stat_statements, log chậm"
       ],
       [
        "2. Tái hiện",
        "Chạy lại với tham số thật, bọc BEGIN/ROLLBACK nếu ghi",
        "psql"
       ],
       [
        "3. Chẩn đoán",
        "Đọc kế hoạch: ước lượng sai? quét thừa? sort tràn?",
        "EXPLAIN (ANALYZE, BUFFERS)"
       ],
       [
        "4. Sửa",
        "Một thay đổi: index, viết lại, thống kê",
        "CREATE INDEX CONCURRENTLY..."
       ],
       [
        "5. Xác minh",
        "Đo lại, so với số đo ban đầu, kiểm tra tác động ghi",
        "EXPLAIN, pg_stat_statements"
       ]
      ]
     },
     "Áp dụng cho truy vấn lower(full_name) ở workload trên (đang quét cả bảng). Bước 4 là index biểu thức, rồi reset và chạy lại 200 lần để xác minh:",
     {
      "pre": [
       "CREATE INDEX CONCURRENTLY lab_students_lower_name_idx ON lab_students (lower(full_name));",
       "SELECT pg_stat_statements_reset();",
       "-- chạy lại DO với 200 lần lower(full_name) = 'lê thị an'",
       "SELECT calls, round(mean_exec_time::numeric, 3) AS tb_ms",
       "FROM pg_stat_statements",
       "WHERE query LIKE '%lower(full_name)%' AND query NOT LIKE '%pg_stat_statements%'",
       "  AND query NOT LIKE 'DO %';",
       "",
       " calls | tb_ms",
       "   200 | 0.016"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Thời gian trung bình giảm từ hàng chục ms (quét cả bảng) xuống cỡ vài chục micro-giây. Bước xác minh cuối cùng là theo dõi pg_stat_statements sau khi triển khai.",
     {
      "note": "Đổi một thứ mỗi lần để biết chính xác thay đổi nào có tác dụng và không tạo thêm index thừa gây chậm ghi.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cấu hình",
    "title": "Bắt truy vấn chậm bằng log và auto_explain",
    "body": [
     "pg_stat_statements cho bức tranh tổng hợp; log cho từng lần chạy chậm cụ thể:",
     {
      "pre": [
       "SHOW log_min_duration_statement;     -- -1 (tắt)",
       "ALTER SYSTEM SET log_min_duration_statement = '500ms';",
       "SELECT pg_reload_conf();             -- t",
       "",
       "-- đặt lại",
       "ALTER SYSTEM RESET log_min_duration_statement;",
       "SELECT pg_reload_conf();"
      ]
     },
     "Mọi câu lệnh chạy quá 500ms được ghi vào log (với Docker xem bằng docker logs pg-edutrack). Trên Docker có thể thêm -c log_min_duration_statement=500 vào lệnh docker run thay cho ALTER SYSTEM.",
     "auto_explain (nạp qua shared_preload_libraries hoặc LOAD trong phiên) tự ghi kế hoạch thực thi của truy vấn chậm vào log, hữu ích khi không thể tái hiện tham số:",
     {
      "pre": [
       "LOAD 'auto_explain';",
       "SET auto_explain.log_min_duration = '0';",
       "SET auto_explain.log_analyze = on;",
       "SET client_min_messages = log;",
       "SELECT count(*) FROM lab_attendance WHERE student_id = 4242;"
      ]
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Xem truy vấn đang chạy",
    "body": [
     {
      "pre": [
       "SELECT pid, state, now() - query_start > interval '0' AS dang_chay,",
       "       left(query, 50) AS query",
       "FROM pg_stat_activity",
       "WHERE datname = 'edutrack' AND pid <> pg_backend_pid() AND state <> 'idle';",
       "",
       " pid | state | dang_chay | query",
       "(0 rows)"
      ],
      "cap": "Rỗng nghĩa là lúc này không có truy vấn nào khác đang chạy"
     },
     "Phiên chạy lâu cần xử lý thì dùng pg_cancel_backend(pid) (Giai đoạn 2, ngày 9)."
    ]
   },
   {
    "tag": "Xử lý lỗi",
    "title": "Bảng xử lý triệu chứng thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: pg_stat_statements must be loaded via shared_preload_libraries",
        "Server chưa nạp extension khi khởi động",
        "Tạo lại container với -c shared_preload_libraries=pg_stat_statements"
       ],
       [
        "ERROR: relation \"pg_stat_statements\" does not exist",
        "Chưa CREATE EXTENSION trong database này",
        "CREATE EXTENSION pg_stat_statements;"
       ],
       [
        "Cột query chứa $1",
        "Bình thường: dạng chuẩn hóa",
        "Muốn tham số thật, dùng log hoặc auto_explain"
       ],
       [
        "Không thấy truy vấn của ứng dụng",
        "pg_stat_statements.track mặc định top chỉ gồm truy vấn cấp cao",
        "Đặt track = all để thấy cả câu lệnh bên trong function"
       ],
       [
        "Số liệu cũ lẫn lộn",
        "Chưa reset sau khi tối ưu",
        "SELECT pg_stat_statements_reset(); trước khi đo"
       ],
       [
        "ALTER SYSTEM không có tác dụng",
        "Chưa reload",
        "SELECT pg_reload_conf();"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 7)",
    "body": [
     "Gõ trực tiếp trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Liệt kê 3 truy vấn có mean_exec_time lớn nhất trong pg_stat_statements mà chứa lab_attendance.",
       "Tính tỷ lệ trúng bộ nhớ đệm toàn database: blks_hit / (hit + read) từ pg_stat_database cho edutrack.",
       "Tìm bảng có nhiều quét tuần tự nhất từ pg_stat_user_tables (seq_scan, seq_tup_read) để biết nên kiểm tra index ở đâu."
      ]
     },
     "Đáp án gợi ý:",
     {
      "pre": [
       "-- 1. (kết quả mẫu: 0 dòng vì đã reset; chạy workload rồi thử lại)",
       "SELECT round(mean_exec_time::numeric, 2) AS tb_ms, calls,",
       "       left(regexp_replace(query, '\\s+', ' ', 'g'), 60) AS query",
       "FROM pg_stat_statements",
       "WHERE query LIKE '%lab_attendance%' AND query NOT LIKE '%pg_stat_statements%'",
       "ORDER BY mean_exec_time DESC LIMIT 3;",
       "",
       "-- 2. kết quả mẫu: 99.96",
       "SELECT round(100.0 * blks_hit / NULLIF(blks_hit + blks_read, 0), 2) AS ty_le_cache_pct",
       "FROM pg_stat_database WHERE datname = 'edutrack';",
       "",
       "-- 3. kết quả mẫu: lab_attendance 97 lần quét, 37.000.000 dòng đọc",
       "SELECT relname, seq_scan, seq_tup_read",
       "FROM pg_stat_user_tables",
       "ORDER BY seq_tup_read DESC, relname LIMIT 3;"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Cột query trong pg_stat_statements chứa $1, $2 nghĩa là gì?",
    "Dạng truy vấn đã chuẩn hóa: các lần gọi khác tham số được gộp thành một",
    [
     "Truy vấn bị lỗi cú pháp",
     "Đó là tham số thật của lần chạy cuối",
     "Extension chưa hoạt động"
    ],
    "Muốn xem tham số thật phải dùng log hoặc auto_explain."
   ],
   [
    "Truy vấn chỉ 1 ms nhưng gọi hàng triệu lần nên xếp theo tiêu chí nào để phát hiện?",
    "total_exec_time (hoặc calls)",
    [
     "mean_exec_time",
     "shared_blks_read nhỏ nhất",
     "rows nhỏ nhất"
    ],
    "Tổng thời gian máy bị tiêu tốn mới là thứ cần giảm."
   ],
   [
    "Năm bước xử lý truy vấn chậm theo thứ tự?",
    "Tìm, tái hiện, chẩn đoán, sửa, xác minh",
    [
     "Sửa, tìm, đo, xóa, tái hiện",
     "Tạo index, tăng RAM, restart, đo, tìm",
     "Chẩn đoán, xóa, tạo, reload, tìm"
    ],
    "Mỗi lần chỉ đổi một thứ để biết thay đổi nào có tác dụng."
   ],
   [
    "Vì sao nên SELECT pg_stat_statements_reset() trước khi đo lại sau tối ưu?",
    "Để số liệu cũ không lẫn vào số liệu mới",
    [
     "Để xóa dữ liệu bảng",
     "Để bật extension",
     "Để tăng tốc truy vấn"
    ],
    "Nếu không reset, mean_exec_time trộn cả trước và sau tối ưu."
   ],
   [
    "Gặp lỗi \"pg_stat_statements must be loaded via shared_preload_libraries\" xử lý ra sao?",
    "Khởi động server với -c shared_preload_libraries=pg_stat_statements (tạo lại container)",
    [
     "Chạy ANALYZE",
     "Chạy VACUUM FULL",
     "Tạo thêm index"
    ],
    "Extension phải nạp khi server khởi động; CREATE EXTENSION sau đó mới dùng được."
   ],
   [
    "Sau ALTER SYSTEM SET log_min_duration_statement = '500ms' cần làm gì để có hiệu lực?",
    "SELECT pg_reload_conf();",
    [
     "Xóa bảng",
     "Chạy ANALYZE",
     "Không cần làm gì, vì nó luôn tự áp dụng ngay cả khi tắt server"
    ],
    "Chưa reload thì cấu hình mới chưa được nạp."
   ],
   [
    "auto_explain hữu ích nhất khi nào?",
    "Khi không thể tái hiện tham số: nó tự ghi kế hoạch thực thi của truy vấn chậm vào log",
    [
     "Khi cần tạo index",
     "Khi muốn xóa dữ liệu cũ",
     "Khi cần sao lưu database"
    ],
    "Nạp qua shared_preload_libraries hoặc LOAD trong phiên."
   ],
   [
    "Kiểm tra truy vấn nào đang chạy trên server bằng gì?",
    "pg_stat_activity (và pg_cancel_backend(pid) để hủy)",
    [
     "pg_stat_user_indexes",
     "pg_statistic_ext",
     "pg_stat_statements_reset()"
    ],
    "Loại trừ phiên của mình bằng pid <> pg_backend_pid()."
   ]
  ]
 },
 {
  "day": 8,
  "short": "Ngày 8: GIN, GiST, BRIN, Hash",
  "title": "PostgreSQL GĐ3 ngày 8: GIN, GiST, BRIN và Hash",
  "dek": "Chọn đúng loại index cho JSONB, mảng, dữ liệu theo thời gian; so sánh dung lượng và tốc độ giữa B-tree, GIN, BRIN.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Các loại index của PostgreSQL",
    "body": [
     "Mục tiêu: chọn đúng loại index cho JSONB, mảng, dữ liệu theo thời gian, và biết khi nào B-tree là đủ.",
     {
      "tbl": [
       [
        "Loại",
        "Phục vụ",
        "Dùng cho"
       ],
       [
        "B-tree (mặc định)",
        "=, <, >, BETWEEN, ORDER BY",
        "Hầu hết mọi việc"
       ],
       [
        "Hash",
        "Chỉ =",
        "Hiếm khi tốt hơn B-tree; nhỏ hơn cho khóa dài"
       ],
       [
        "GIN",
        "Chứa phần tử: @>, ?, &&, toàn văn",
        "JSONB, mảng, full-text, trigram"
       ],
       [
        "GiST",
        "Hình học, khoảng, gần nhau, trigram",
        "tsrange, EXCLUDE, tìm lân cận"
       ],
       [
        "BRIN",
        "Khoảng giá trị theo khối trang",
        "Bảng khổng lồ, dữ liệu xếp theo thời gian"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "GIN cho JSONB",
    "body": [
     "lab_students có profile (JSONB) và tags (mảng). Chưa có index, tìm mục tiêu 'ielts' quét cả bảng (Seq Scan, 11,3 ms). Với JSONB, GIN cho phép @> và ? dùng index:",
     {
      "pre": [
       "CREATE INDEX lab_students_profile_gin ON lab_students USING gin (profile);",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT count(*) FROM lab_students WHERE profile @> '{\"goal\": \"ielts\", \"level\": 3}';",
       "",
       " Aggregate (actual rows=1 loops=1)",
       "   -> Bitmap Heap Scan on lab_students (actual rows=2500 loops=1)",
       "         Recheck Cond: (profile @> '{\"goal\": \"ielts\", \"level\": 3}'::jsonb)",
       "         Heap Blocks: exact=1117",
       "         -> Bitmap Index Scan on lab_students_profile_gin (actual rows=2500 loops=1)",
       " Execution Time: 3.592 ms"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Điều kiện kết hợp goal và level chọn lọc hơn hẳn nên GIN phát huy tác dụng. Với điều kiện chỉ goal = ielts (25% số dòng) planner vẫn có thể thích quét bảng. Nhớ nguyên tắc: index chỉ giúp khi điều kiện chọn lọc.",
     {
      "tbl": [
       [
        "Thành phần",
        "Ý nghĩa"
       ],
       [
        "USING gin (profile)",
        "GIN mặc định (jsonb_ops) hỗ trợ @>, ?, ?|, ?&"
       ],
       [
        "jsonb_path_ops",
        "Biến thể nhỏ và nhanh hơn, chỉ hỗ trợ @> và @?; dùng khi chỉ cần chứa"
       ],
       [
        "Bitmap Index Scan on ... gin",
        "GIN luôn cho kế hoạch dạng bitmap"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "GIN cho mảng và cái giá của GIN",
    "body": [
     "Mảng tags cũng dùng GIN cho @>, && (giao nhau). Lưu ý 'x' = ANY(tags) không dùng được GIN; viết lại thành tags @> ARRAY['x']:",
     {
      "pre": [
       "CREATE INDEX lab_students_tags_gin ON lab_students USING gin (tags);",
       "EXPLAIN (COSTS OFF)",
       "SELECT count(*) FROM lab_students WHERE tags @> ARRAY['hoa', 'ly'];",
       "",
       " Aggregate",
       "   -> Bitmap Heap Scan on lab_students",
       "         Recheck Cond: (tags @> '{hoa,ly}'::text[])",
       "         -> Bitmap Index Scan on lab_students_tags_gin"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Cái giá của GIN: ghi chậm hơn (mỗi dòng sinh nhiều mục index) và dung lượng lớn:",
     {
      "pre": [
       "SELECT indexrelid::regclass AS ten_index,",
       "       pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong",
       "FROM pg_index WHERE indrelid = 'lab_students'::regclass",
       "ORDER BY pg_relation_size(indexrelid) DESC;",
       "",
       " lab_students_pkey           | 1120 kB",
       " lab_students_lower_name_idx | 392 kB",
       " lab_students_profile_gin    | 360 kB",
       " lab_students_tags_gin       | 144 kB"
      ]
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "BRIN: index cực nhỏ cho bảng khổng lồ",
    "body": [
     "BRIN không lưu từng dòng mà chỉ lưu giá trị nhỏ nhất và lớn nhất của mỗi khối trang (mặc định 128 trang). Rất nhỏ, nhưng chỉ hiệu quả khi giá trị cột tương quan với thứ tự vật lý. Kiểm tra bằng correlation:",
     {
      "pre": [
       "SELECT attname, correlation FROM pg_stats",
       "WHERE tablename = 'lab_attendance' AND attname IN ('session_date', 'student_id');",
       "",
       "    attname    | correlation",
       " student_id   | 0.0030015362",
       " session_date |            1"
      ],
      "cap": "session_date gần 1 (xếp tăng dần theo vị trí vật lý), student_id gần 0 (ngẫu nhiên)"
     },
     "So sánh B-tree và BRIN trên session_date:",
     {
      "pre": [
       "CREATE INDEX lab_att_date_btree ON lab_attendance (session_date);",
       "CREATE INDEX lab_att_date_brin ON lab_attendance USING brin (session_date);",
       "-- kích thước: lab_att_date_btree 3472 kB, lab_att_date_brin 24 kB",
       "",
       "DROP INDEX lab_att_date_btree;",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT count(*) FROM lab_attendance",
       "WHERE session_date BETWEEN '2026-01-01' AND '2026-01-31';",
       " -> Bitmap Heap Scan on lab_attendance (actual rows=21700 loops=1)",
       "      Rows Removed by Index Recheck: 37378",
       "      Heap Blocks: lossy=384",
       "      -> Bitmap Index Scan on lab_att_date_brin (actual rows=3840 loops=1)",
       " Execution Time: 5.767 ms",
       "",
       "CREATE INDEX lab_att_date_btree ON lab_attendance (session_date);",
       "DROP INDEX lab_att_date_brin;",
       "-- chạy lại truy vấn trên",
       " -> Index Only Scan using lab_att_date_btree on lab_attendance (actual rows=21700)",
       "      Heap Fetches: 0",
       " Execution Time: 0.784 ms",
       "",
       "DROP INDEX lab_att_date_btree;"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "BRIN nhỏ hơn B-tree cả trăm lần (24 kB so với hơn 3 MB) và đọc nhiều hơn một chút: lựa chọn tốt cho bảng log/sự kiện hàng trăm triệu dòng, nơi B-tree lớn hàng chục GB.",
     {
      "note": "Nếu dữ liệu bị UPDATE/chèn lộn xộn, tương quan giảm và BRIN mất tác dụng.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "GiST và Hash",
    "body": [
     "GiST là khung index tổng quát: kiểu khoảng (tsrange) và hình học dùng GiST (ràng buộc EXCLUDE ở Giai đoạn 2 ngày 5 dựa trên nó), cộng thêm tìm theo độ tương tự văn bản (ngày 9). Bảng sessions đã có index GiST từ ràng buộc sessions_no_overlap:",
     {
      "pre": [
       "SELECT indexrelid::regclass AS ten_index,",
       "       left(regexp_replace(pg_get_indexdef(indexrelid), '.* USING ', ''), 50) AS dinh_nghia",
       "FROM pg_index WHERE indrelid = 'sessions'::regclass AND NOT indisprimary",
       "ORDER BY 1::text;",
       "",
       " sessions_no_overlap   | gist (class_id, period) WHERE ((status)::text <> '...",
       " sessions_class_id_idx | btree (class_id)"
      ]
     },
     "Hash index chỉ phục vụ =. Từ PostgreSQL 10 nó an toàn khi crash, nhưng đa số trường hợp B-tree vừa nhanh tương đương vừa phục vụ nhiều toán tử. Chỉ cân nhắc cho khóa rất dài (như URL) chỉ tra bằng =.",
     {
      "note": "Quy tắc thực tế: mặc định B-tree, chuyển loại khác khi có lý do rõ ràng (toán tử @>, toàn văn, bảng khổng lồ theo thời gian).",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Xử lý lỗi",
    "title": "Bảng xử lý triệu chứng thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "JSONB @> vẫn quét bảng dù có GIN",
        "Điều kiện chọn quá nhiều dòng, hoặc dùng ->> thay vì @>",
        "Dùng @>; kiểm tra độ chọn lọc; hoặc index biểu thức B-tree trên (profile ->> 'goal')"
       ],
       [
        "'x' = ANY (tags) không dùng GIN",
        "ANY không phải toán tử GIN",
        "Viết tags @> ARRAY['x']"
       ],
       [
        "GIN làm INSERT chậm",
        "Mỗi dòng sinh nhiều khóa",
        "Dùng jsonb_path_ops; chỉ index cột thật cần"
       ],
       [
        "BRIN không giảm số trang đọc",
        "Dữ liệu không xếp theo cột (tương quan thấp)",
        "Kiểm tra correlation; dùng B-tree"
       ],
       [
        "ERROR: data type ... has no default operator class for access method \"gin\"",
        "Kiểu dữ liệu không hỗ trợ GIN trực tiếp",
        "Cài btree_gin hoặc dùng loại index khác"
       ],
       [
        "Index quá lớn",
        "GIN trên JSONB lớn",
        "Dùng jsonb_path_ops hoặc index biểu thức trên khóa cần"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 8)",
    "body": [
     "Gõ trực tiếp trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Tạo GIN jsonb_path_ops trên profile (tên lab_students_profile_pathops) và so sánh kích thước với lab_students_profile_gin.",
       "Viết lại điều kiện profile ->> 'goal' = 'ielts' thành dạng dùng được GIN (@>) và chứng minh bằng EXPLAIN (COSTS OFF) ghép thêm level = 3 để đủ chọn lọc.",
       "Tìm tương quan (correlation) của mọi cột lab_attendance và cho biết cột nào là ứng viên cho BRIN.",
       "Xóa các index GIN thử nghiệm ở ngày này."
      ]
     },
     "Đáp án gợi ý:",
     {
      "pre": [
       "-- 1. kết quả mẫu: profile_gin 360 kB, profile_pathops 232 kB",
       "CREATE INDEX lab_students_profile_pathops ON lab_students USING gin (profile jsonb_path_ops);",
       "SELECT indexrelid::regclass AS ten_index,",
       "       pg_size_pretty(pg_relation_size(indexrelid)) AS dung_luong",
       "FROM pg_index",
       "WHERE indexrelid IN ('lab_students_profile_gin'::regclass,",
       "                     'lab_students_profile_pathops'::regclass)",
       "ORDER BY 1::text;",
       "",
       "-- 2. kế hoạch dùng Bitmap Index Scan on lab_students_profile_pathops",
       "EXPLAIN (COSTS OFF)",
       "SELECT count(*) FROM lab_students WHERE profile @> '{\"goal\": \"ielts\", \"level\": 3}';",
       "",
       "-- 3. ứng viên BRIN: id, note, session_date (correlation 1.000)",
       "SELECT attname, round(correlation::numeric, 3) AS correlation",
       "FROM pg_stats WHERE tablename = 'lab_attendance' ORDER BY abs(correlation) DESC, attname;",
       "",
       "-- 4.",
       "DROP INDEX lab_students_profile_gin, lab_students_profile_pathops, lab_students_tags_gin;"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Index nào phù hợp cho profile @> '{\"goal\":\"ielts\"}' trên cột JSONB?",
    "GIN (jsonb_ops hoặc jsonb_path_ops)",
    [
     "Hash",
     "B-tree thường trên cả cột JSONB",
     "BRIN"
    ],
    "GIN hỗ trợ các toán tử chứa @>, ?."
   ],
   [
    "BRIN hiệu quả khi nào?",
    "Bảng rất lớn và giá trị cột tương quan cao với thứ tự vật lý (như thời gian chèn)",
    [
     "Cột có dữ liệu ngẫu nhiên hoàn toàn",
     "Bảng nhỏ vài trăm dòng",
     "Khi cần tìm LIKE '%x%'"
    ],
    "Kiểm tra bằng pg_stats.correlation: gần 1 hoặc -1 là tốt."
   ],
   [
    "Vì sao điều kiện 'x' = ANY(tags) không dùng được GIN và viết lại ra sao?",
    "ANY không phải toán tử GIN; viết tags @> ARRAY['x']",
    [
     "Vì GIN không hỗ trợ mảng; không có cách viết lại",
     "Vì cần đổi sang Hash index",
     "Vì tags phải là JSONB"
    ],
    "GIN phục vụ @>, && trên mảng."
   ],
   [
    "jsonb_path_ops khác jsonb_ops thế nào?",
    "Nhỏ và nhanh hơn nhưng chỉ hỗ trợ @> và @?",
    [
     "Hỗ trợ nhiều toán tử hơn",
     "Chỉ dùng cho mảng",
     "Giống hệt nhau"
    ],
    "Mẫu: 232 kB so với 360 kB cho cùng cột."
   ],
   [
    "Hash index khác B-tree ở điểm nào và khi nào đáng cân nhắc?",
    "Chỉ phục vụ =; cân nhắc cho khóa rất dài chỉ tra bằng =",
    [
     "Phục vụ cả <, > nên thay thế B-tree",
     "Không an toàn khi crash trên mọi phiên bản",
     "Luôn nhanh hơn B-tree"
    ],
    "Từ PostgreSQL 10 Hash an toàn khi crash, nhưng B-tree thường đủ."
   ],
   [
    "GIN có nhược điểm gì?",
    "Ghi chậm hơn và dung lượng lớn vì mỗi dòng sinh nhiều mục index",
    [
     "Không dùng được cho JSONB",
     "Không bao giờ dùng Bitmap Scan",
     "Chỉ đọc được một lần"
    ],
    "Chỉ index cột thật cần, cân nhắc jsonb_path_ops."
   ],
   [
    "Quy tắc thực tế khi chọn loại index?",
    "Mặc định B-tree; chỉ đổi loại khi có lý do rõ ràng (@>, toàn văn, bảng khổng lồ theo thời gian)",
    [
     "Luôn dùng GIN cho mọi cột",
     "Luôn dùng BRIN",
     "Luôn dùng Hash"
    ],
    "B-tree phục vụ hầu hết mọi việc."
   ]
  ]
 },
 {
  "day": 9,
  "short": "Ngày 9: Full-text, trigram",
  "title": "PostgreSQL GĐ3 ngày 9: tìm kiếm toàn văn, tiếng Việt không dấu và pg_trgm",
  "dek": "unaccent, tsvector/tsquery với cấu hình vi_unaccent, index GIN, pg_trgm cho LIKE '%...%' và tìm gần đúng, chọn giữa toàn văn và trigram.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Vấn đề của ô tìm kiếm",
    "body": [
     "Người dùng gõ nguyen van an (không dấu, chữ thường) và mong tìm ra 'Nguyễn Văn An'. LIKE/= thông thường không làm được, và LIKE '%an%' còn quét toàn bảng. Hai công cụ bổ sung nhau: toàn văn (so khớp theo từ, có xếp hạng) và trigram (so khớp theo mảnh 3 ký tự, chịu gõ sai và tìm giữa chuỗi).",
     {
      "pre": [
       "SELECT id, full_name FROM lab_students WHERE full_name ILIKE '%nguyen van an%' LIMIT 3;",
       " (0 rows)       -- ILIKE không bỏ dấu",
       "",
       "CREATE EXTENSION IF NOT EXISTS unaccent;",
       "SELECT unaccent('Nguyễn Thị Hằng Đặng') AS khong_dau;",
       " Nguyen Thi Hang Dang"
      ]
     },
     "Đ được chuyển thành D (từ PostgreSQL 14 trở lên xử lý đúng các ký tự tiếng Việt)."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "tsvector, tsquery và cấu hình vi_unaccent",
    "body": [
     "to_tsvector chuẩn hóa văn bản thành danh sách lexeme kèm vị trí; tsquery là điều kiện tìm; @@ là toán tử khớp. Dùng cấu hình simple (không loại từ dừng hay rút gốc, phù hợp tiếng Việt):",
     {
      "pre": [
       "SELECT to_tsvector('simple', 'Nguyễn Văn An học lớp Toán 9') AS vec,",
       "       to_tsvector('simple', 'Nguyễn Văn An học lớp Toán 9')",
       "           @@ to_tsquery('simple', 'văn & an') AS khop;",
       "",
       " '9':7 'an':3 'học':4 'lớp':5 'nguyễn':1 'toán':6 'văn':2 | t"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Để vừa không dấu vừa không phân biệt hoa thường, tạo cấu hình tìm kiếm riêng ghép unaccent với simple:",
     {
      "pre": [
       "CREATE TEXT SEARCH CONFIGURATION vi_unaccent (COPY = simple);",
       "ALTER TEXT SEARCH CONFIGURATION vi_unaccent",
       "    ALTER MAPPING FOR hword, hword_part, word WITH unaccent, simple;",
       "SELECT to_tsvector('vi_unaccent', 'Nguyễn Văn An học lớp Toán 9') AS vec;",
       "",
       " '9':7 'an':3 'hoc':4 'lop':5 'nguyen':1 'toan':6 'van':2"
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
        "COPY = simple",
        "Tạo cấu hình mới sao chép từ simple"
       ],
       [
        "ALTER MAPPING ... WITH unaccent, simple",
        "Mỗi từ đi qua unaccent (bỏ dấu) rồi simple (chữ thường); thứ tự quan trọng"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Cột tsvector tự sinh và index GIN",
    "body": [
     {
      "pre": [
       "ALTER TABLE lab_students ADD COLUMN search tsvector",
       "    GENERATED ALWAYS AS (to_tsvector('vi_unaccent', full_name || ' ' || school)) STORED;",
       "CREATE INDEX lab_students_search_gin ON lab_students USING gin (search);",
       "ANALYZE lab_students;",
       "",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT id, full_name FROM lab_students",
       "WHERE search @@ plainto_tsquery('vi_unaccent', 'nguyen van an');",
       "",
       " Bitmap Heap Scan on lab_students (actual rows=41 loops=1)",
       "   Recheck Cond: (search @@ '''nguyen'' & ''van'' & ''an'''::tsquery)",
       "   -> Bitmap Index Scan on lab_students_search_gin (actual rows=41 loops=1)",
       " Execution Time: 0.724 ms"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Cột sinh tự động luôn đồng bộ với full_name và school.",
     {
      "tbl": [
       [
        "Hàm tạo tsquery",
        "Hành vi",
        "Ví dụ"
       ],
       [
        "plainto_tsquery",
        "Các từ nối bằng AND, bỏ ký tự đặc biệt: an toàn cho đầu vào người dùng",
        "'nguyen van an'"
       ],
       [
        "websearch_to_tsquery",
        "Cú pháp kiểu Google: \"cụm từ\", or, -loại",
        "'nguyen -linh'"
       ],
       [
        "to_tsquery",
        "Cú pháp đầy đủ (&, |, !, :* tiền tố); dễ lỗi nếu người dùng gõ bừa",
        "'nguy:* & van'"
       ]
      ]
     },
     "Xếp hạng kết quả bằng ts_rank:",
     {
      "pre": [
       "SELECT id, full_name, ts_rank(search, q) AS diem",
       "FROM lab_students, websearch_to_tsquery('vi_unaccent', 'van an') AS q",
       "WHERE search @@ q",
       "ORDER BY diem DESC, id",
       "LIMIT 3;",
       "",
       " id | full_name   | diem",
       "  1 | Trần Văn An | 0.09910322",
       "  2 | Lê Văn An   | 0.09910322",
       "  3 | Phạm Văn An | 0.09910322"
      ]
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "pg_trgm: trigram và hàm bỏ dấu IMMUTABLE",
    "body": [
     "Trigram chia chuỗi thành các mảnh 3 ký tự; hai chuỗi giống nhau nếu chia sẻ nhiều mảnh. Index GIN/GiST trên trigram phục vụ LIKE '%giữa%', ILIKE và tìm gần đúng:",
     {
      "pre": [
       "CREATE EXTENSION IF NOT EXISTS pg_trgm;",
       "SELECT show_trgm('Linh') AS cac_manh, similarity('Nguyen Van An', 'Nguyen Van Anh') AS giong;",
       " {\" l\",\" li\",inh,lin,\"nh \"} | 0.8666667"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Hàm unaccent gốc chỉ STABLE nên không dùng thẳng trong index; cần bọc thành hàm IMMUTABLE:",
     {
      "pre": [
       "CREATE FUNCTION f_unaccent(text) RETURNS text",
       "LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT",
       "AS $$ SELECT public.unaccent('public.unaccent', $1) $$;",
       "SELECT f_unaccent('Phạm Quốc Huy') AS ket_qua;   -- Pham Quoc Huy",
       "",
       "CREATE INDEX lab_students_name_trgm ON lab_students",
       "    USING gin (lower(f_unaccent(full_name)) gin_trgm_ops);",
       "",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT id, full_name FROM lab_students",
       "WHERE lower(f_unaccent(full_name)) LIKE '%van an%' LIMIT 5;",
       " -> Bitmap Index Scan on lab_students_name_trgm (actual rows=419 loops=1)",
       " Execution Time: 1.177 ms"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     {
      "note": "Điều kiện WHERE phải viết đúng biểu thức lower(f_unaccent(full_name)) như trong index thì mới dùng được index.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "Tìm gần đúng: gõ sai vẫn ra",
    "body": [
     {
      "pre": [
       "SELECT set_limit(0.3);",
       "SELECT full_name,",
       "       round(similarity(lower(f_unaccent(full_name)), 'nguen van an')::numeric, 2) AS giong",
       "FROM lab_students",
       "WHERE lower(f_unaccent(full_name)) % 'nguen van an'",
       "ORDER BY giong DESC, id LIMIT 4;",
       "",
       "    full_name   | giong",
       " Nguyễn Văn An | 0.67   (4 dòng giống nhau)"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Người dùng gõ thiếu chữ y ('nguen') vẫn tìm ra 'Nguyễn Văn An'. Toán tử % dùng ngưỡng giống nhau (đặt bằng set_limit, mặc định 0,3) và dùng được cùng index GIN trigram.",
     {
      "tbl": [
       [
        "Nhu cầu",
        "Chọn"
       ],
       [
        "Tìm theo từ, cần xếp hạng, nhiều từ, tài liệu dài",
        "Toàn văn (tsvector + GIN)"
       ],
       [
        "LIKE '%mảnh%', ô gợi ý khi gõ, gõ sai chính tả",
        "Trigram (pg_trgm + GIN)"
       ],
       [
        "Tìm theo tiền tố từ (nguy*)",
        "Toàn văn với :*, hoặc B-tree text_pattern_ops"
       ],
       [
        "Tìm chính xác theo mã (HS000123)",
        "B-tree thường"
       ]
      ]
     },
     {
      "note": "Bảng chỉ vài nghìn dòng thì ILIKE với unaccent là đủ; chuyển sang trigram/toàn văn khi bảng đến hàng trăm nghìn dòng và truy vấn chậm đo được.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Xử lý lỗi",
    "title": "Bảng xử lý triệu chứng thường gặp",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "ERROR: text search configuration \"vi_unaccent\" does not exist",
        "Chưa tạo cấu hình, hoặc tạo trong database khác",
        "Chạy CREATE TEXT SEARCH CONFIGURATION trong đúng database"
       ],
       [
        "ERROR: functions in index expression must be marked IMMUTABLE",
        "Dùng unaccent() trực tiếp trong index",
        "Bọc bằng f_unaccent IMMUTABLE"
       ],
       [
        "to_tsquery báo syntax error khi người dùng gõ bừa",
        "Ký tự đặc biệt &, !, (",
        "Dùng plainto_tsquery hoặc websearch_to_tsquery cho đầu vào người dùng"
       ],
       [
        "LIKE '%x%' không dùng index trigram",
        "Điều kiện không đúng biểu thức index; chuỗi tìm dưới 3 ký tự",
        "Viết đúng biểu thức; trigram cần ít nhất 3 ký tự"
       ],
       [
        "Toàn văn không khớp 'nguy'",
        "Toàn văn khớp theo từ nguyên, không phải mảnh",
        "to_tsquery('vi_unaccent', 'nguy:*') hoặc trigram"
       ],
       [
        "Kết quả toàn văn không thấy từ phổ biến",
        "Cấu hình tiếng Anh loại từ dừng",
        "Dùng cấu hình dựa trên simple như vi_unaccent"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 9)",
    "body": [
     "Gõ trực tiếp trong psql, chưa xem đáp án:",
     {
      "ul": [
       "Tìm học sinh có tên chứa 'thi' và 'linh' (không dấu, không phân biệt hoa thường) bằng toàn văn, giới hạn 3 dòng sắp theo id.",
       "Tìm học sinh có tên chứa mảnh 'quoc gia' bằng trigram (dùng lower(f_unaccent(...))), giới hạn 3 dòng sắp theo id.",
       "Dùng websearch_to_tsquery để tìm 'van an' nhưng loại 'linh' (cú pháp -linh), đếm số kết quả.",
       "Chứng minh bằng EXPLAIN (COSTS OFF) rằng WHERE full_name ILIKE '%an%' (chưa bọc f_unaccent) KHÔNG dùng index lab_students_name_trgm."
      ]
     },
     "Đáp án gợi ý:",
     {
      "pre": [
       "-- 1. kết quả mẫu: 650 Nguyễn Thị Linh, 651 Trần Thị Linh, 652 Lê Thị Linh",
       "SELECT id, full_name FROM lab_students",
       "WHERE search @@ plainto_tsquery('vi_unaccent', 'thi linh')",
       "ORDER BY id LIMIT 3;",
       "",
       "-- 2. kết quả mẫu: 0 dòng",
       "SELECT id, full_name FROM lab_students",
       "WHERE lower(f_unaccent(full_name)) LIKE '%quoc gia%'",
       "ORDER BY id LIMIT 3;",
       "",
       "-- 3. kết quả mẫu: 419",
       "SELECT count(*) FROM lab_students",
       "WHERE search @@ websearch_to_tsquery('vi_unaccent', 'van an -linh');",
       "",
       "-- 4. kế hoạch là Seq Scan, Filter: (full_name ~~* '%an%'::text)",
       "EXPLAIN (COSTS OFF) SELECT id FROM lab_students WHERE full_name ILIKE '%an%';"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao ILIKE '%nguyen van an%' không tìm ra 'Nguyễn Văn An'?",
    "ILIKE chỉ bỏ phân biệt hoa thường, không bỏ dấu; cần unaccent",
    [
     "Vì ILIKE không hỗ trợ ký tự %",
     "Vì bảng chưa có khóa chính",
     "Vì cần tăng work_mem"
    ],
    "unaccent bỏ dấu, kể cả Đ thành D từ PostgreSQL 14."
   ],
   [
    "Vì sao dùng cấu hình simple (và vi_unaccent) cho tiếng Việt?",
    "Không loại từ dừng hay rút gốc kiểu tiếng Anh; vi_unaccent thêm bước bỏ dấu",
    [
     "Vì simple tự dịch sang tiếng Anh",
     "Vì simple nhanh hơn B-tree",
     "Vì tiếng Việt không dùng được GIN"
    ],
    "Cấu hình tiếng Anh có thể loại từ dừng làm mất kết quả."
   ],
   [
    "Hàm tạo tsquery nào an toàn cho đầu vào người dùng gõ bừa?",
    "plainto_tsquery hoặc websearch_to_tsquery",
    [
     "to_tsquery",
     "to_tsvector",
     "set_limit"
    ],
    "to_tsquery có cú pháp đầy đủ nên dễ báo syntax error."
   ],
   [
    "Vì sao không dùng thẳng unaccent() trong index và xử lý ra sao?",
    "unaccent chỉ STABLE; bọc thành hàm f_unaccent IMMUTABLE rồi index trên hàm đó",
    [
     "Vì unaccent không tồn tại; phải cài lại",
     "Vì chỉ dùng được với GIN; không có cách khác",
     "Vì unaccent làm bảng chỉ đọc"
    ],
    "Biểu thức trong index bắt buộc IMMUTABLE."
   ],
   [
    "Truy vấn LIKE '%van an%' dùng được index trigram khi nào?",
    "Khi điều kiện viết đúng biểu thức của index, ví dụ lower(f_unaccent(full_name)), và chuỗi tìm có từ 3 ký tự",
    [
     "Khi điều kiện chỉ ghi full_name ILIKE",
     "Khi chuỗi tìm dưới 3 ký tự",
     "Khi bảng không có dữ liệu"
    ],
    "Chưa bọc f_unaccent thì ra Seq Scan."
   ],
   [
    "Toán tử % của pg_trgm làm gì?",
    "So khớp gần đúng theo ngưỡng giống nhau (set_limit, mặc định 0,3), dùng được index GIN trigram",
    [
     "Chia lấy dư",
     "Khớp chính xác tuyệt đối",
     "Tìm theo tiền tố"
    ],
    "Nhờ vậy gõ sai 'nguen van an' vẫn ra 'Nguyễn Văn An'."
   ],
   [
    "Khi nào chọn toàn văn, khi nào chọn trigram?",
    "Toàn văn khi tìm theo từ, cần xếp hạng; trigram khi LIKE '%mảnh%', gợi ý khi gõ, gõ sai chính tả",
    [
     "Toàn văn cho mã chính xác; trigram cho tài liệu dài",
     "Luôn dùng trigram",
     "Luôn dùng toàn văn"
    ],
    "Mã chính xác như HS000123 chỉ cần B-tree."
   ],
   [
    "Cột search sinh tự động (GENERATED ALWAYS ... STORED) có lợi gì?",
    "Luôn đồng bộ với cột nguồn (full_name, school) mà không cần trigger",
    [
     "Không tốn dung lượng",
     "Tự đổi tên khi bảng đổi tên",
     "Cho phép INSERT trực tiếp vào cột đó"
    ],
    "Index GIN được đặt trên cột này."
   ]
  ]
 },
 {
  "day": 10,
  "short": "Ngày 10: Phân trang, viết lại",
  "title": "PostgreSQL GĐ3 ngày 10: phân trang, viết lại truy vấn và kiểm tra cuối",
  "dek": "OFFSET chậm dần và keyset pagination, viết lại NOT IN, OR, COUNT(*), N+1, dọn môi trường và bài kiểm tra cuối giai đoạn.",
  "theory": [
   {
    "tag": "Bẫy",
    "title": "OFFSET lớn chậm dần",
    "body": [
     "Mục tiêu: phân trang không chậm dần, viết lại được các truy vấn phổ biến, dọn môi trường, đạt bài kiểm tra cuối. API danh sách điểm danh phân trang kiểu LIMIT 20 OFFSET n. Tạo index phục vụ thứ tự sắp xếp rồi so sánh trang đầu và trang rất xa:",
     {
      "pre": [
       "CREATE INDEX lab_att_date_id_idx ON lab_attendance (session_date, id);",
       "ANALYZE lab_attendance;",
       "",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT * FROM lab_attendance ORDER BY session_date, id LIMIT 20 OFFSET 0;",
       " -> Index Scan using lab_att_date_id_idx (actual rows=20 loops=1)",
       " Execution Time: 0.051 ms",
       "",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT * FROM lab_attendance ORDER BY session_date, id LIMIT 20 OFFSET 400000;",
       " -> Index Scan using lab_att_date_id_idx (actual rows=400020 loops=1)",
       " Execution Time: 34.605 ms"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Dù có index, OFFSET 400000 buộc PostgreSQL đọc rồi vứt bỏ 400.000 dòng trước khi trả 20 dòng: chi phí tăng tuyến tính theo trang. Xem actual rows ở node Index Scan: 400.020."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Keyset pagination",
    "body": [
     "Thay vì đếm bỏ qua, ghi nhớ dòng cuối của trang trước và hỏi các dòng đứng sau nó. Lấy trang đầu rồi trang kế:",
     {
      "pre": [
       "SELECT id, session_date FROM lab_attendance",
       "ORDER BY session_date, id LIMIT 3;",
       "  1 | 2025-01-01",
       "  2 | 2025-01-01",
       "  3 | 2025-01-01",
       "",
       "-- dòng cuối trang là (2025-01-01, 3); trang kế tiếp:",
       "EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON)",
       "SELECT id, session_date FROM lab_attendance",
       "WHERE (session_date, id) > ('2025-01-01', 3)",
       "ORDER BY session_date, id LIMIT 3;",
       " -> Index Only Scan using lab_att_date_id_idx (actual rows=3 loops=1)",
       "       Index Cond: (ROW(session_date, id) > ROW('2025-01-01'::date, 3))",
       "       Heap Fetches: 0",
       " Execution Time: 0.082 ms",
       "",
       "-- trang ở giữa bảng vẫn nhanh: con trỏ (2026-01-01, 285000)",
       "SELECT * FROM lab_attendance",
       "WHERE (session_date, id) > ('2026-01-01', 285000)",
       "ORDER BY session_date, id LIMIT 20;",
       " Execution Time: 0.076 ms"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     {
      "tbl": [
       [
        "Thành phần",
        "Ý nghĩa"
       ],
       [
        "(session_date, id) > ('2025-01-01', 3)",
        "So sánh bộ giá trị (row comparison), khớp đúng thứ tự index (session_date, id)"
       ],
       [
        "ORDER BY session_date, id",
        "Phải trùng thứ tự với index và với điều kiện"
       ],
       [
        "id trong khóa",
        "Để khóa duy nhất: chỉ dùng session_date thì nhiều dòng cùng ngày sẽ bị lặp hoặc sót giữa các trang"
       ],
       [
        "Index Cond: ROW(...) >",
        "Nhảy thẳng tới vị trí cần, thời gian gần như không đổi dù trang nào"
       ]
      ]
     },
     {
      "tbl": [
       [
        "",
        "OFFSET",
        "Keyset"
       ],
       [
        "Chi phí trang n",
        "Tăng theo n",
        "Gần như hằng số"
       ],
       [
        "Nhảy tới trang bất kỳ",
        "Được",
        "Không (chỉ trang kế/trước)"
       ],
       [
        "Dữ liệu đổi giữa các lần tải",
        "Có thể lặp/sót dòng",
        "Ổn định"
       ],
       [
        "Cần",
        "Không gì thêm",
        "Khóa sắp xếp duy nhất + index khớp"
       ]
      ]
     },
     {
      "note": "API trả về một con trỏ (cursor) mã hóa (session_date, id) của dòng cuối; client gửi lại để lấy trang kế tiếp. Với Drizzle, dựng điều kiện so sánh bộ giá trị bằng sql template tag.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "Viết lại NOT IN và OR",
    "body": [
     "NOT IN (subquery) cho kết quả sai lặng lẽ nếu subquery có NULL, và thường chậm. Dùng NOT EXISTS:",
     {
      "pre": [
       "SELECT count(*) AS not_in",
       "FROM lab_students s",
       "WHERE s.id NOT IN (SELECT student_id FROM lab_attendance WHERE class_id = 7);   -- 49750",
       "",
       "SELECT count(*) AS not_exists",
       "FROM lab_students s",
       "WHERE NOT EXISTS (SELECT 1 FROM lab_attendance a",
       "                  WHERE a.student_id = s.id AND a.class_id = 7);                -- 49750"
      ]
     },
     "Hai kết quả giống nhau vì student_id không có NULL, nhưng NOT EXISTS an toàn trước NULL và planner biến nó thành anti-join hiệu quả.",
     "OR trên hai cột khác nhau có thể dùng BitmapOr nếu mỗi nhánh có index:",
     {
      "pre": [
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance",
       "WHERE student_id = 4242 OR (class_id = 7 AND session_date = '2026-01-05');",
       "",
       " Bitmap Heap Scan on lab_attendance",
       "   -> BitmapOr",
       "         -> Bitmap Index Scan on lab_att_student_idx",
       "         -> Bitmap Index Scan on lab_att_class_date_idx"
      ],
      "cap": "Kết quả mong đợi (rút gọn)"
     },
     "Khi không được, tách thành UNION mỗi nhánh một index (UNION tự loại dòng trùng):",
     {
      "pre": [
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance WHERE student_id = 4242",
       "UNION",
       "SELECT * FROM lab_attendance WHERE class_id = 7 AND session_date = '2026-01-05';",
       "-- kế hoạch: HashAggregate -> Append, mỗi nhánh một Bitmap Index Scan"
      ]
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "COUNT(*), SELECT * và N+1",
    "body": [
     "count(*) trên bảng lớn phải đếm từng dòng (MVCC) nên chậm. Nếu chỉ cần con số ước chừng (hiển thị \"khoảng 500 nghìn kết quả\"), dùng thống kê:",
     {
      "pre": [
       "SELECT reltuples::bigint AS uoc_tinh FROM pg_class WHERE relname = 'lab_attendance';",
       " 500000"
      ]
     },
     {
      "note": "Đừng dùng kỹ thuật ước lượng khi cần số chính xác (hóa đơn, báo cáo tài chính).",
      "kind": "warn"
     },
     {
      "ul": [
       "SELECT * kéo cả cột lớn (note, profile) mà màn hình không cần; chỉ chọn cột cần, đồng thời mở đường cho Index Only Scan.",
       "N+1: lấy 50 lớp rồi chạy 50 truy vấn lấy học sinh từng lớp. Thay bằng một truy vấn WHERE class_id = ANY($1) hoặc JOIN/LATERAL.",
       "DISTINCT thêm vào để che kết quả trùng thường là dấu hiệu join sai: tìm nguyên nhân.",
       "Hàm trong WHERE trên cột (ngày 3): chuyển sang vế phải."
      ]
     },
     {
      "pre": [
       "EXPLAIN (COSTS OFF)",
       "SELECT class_id, count(*) FROM lab_attendance WHERE class_id = ANY (ARRAY[3, 7, 42])",
       "GROUP BY class_id;",
       "",
       " GroupAggregate",
       "   Group Key: class_id",
       "   -> Index Only Scan using lab_att_class_date_idx on lab_attendance",
       "         Index Cond: (class_id = ANY ('{3,7,42}'::integer[]))"
      ],
      "cap": "Kết quả mong đợi"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Dọn dẹp môi trường",
    "body": [
     "Trả lại cấu hình đã đổi ở ngày 2 và xóa các đối tượng thử nghiệm:",
     {
      "pre": [
       "ALTER DATABASE edutrack RESET max_parallel_workers_per_gather;",
       "DROP INDEX IF EXISTS lab_att_date_id_idx;",
       "SELECT name, setting FROM pg_settings WHERE name = 'max_parallel_workers_per_gather';",
       " max_parallel_workers_per_gather | 0"
      ],
      "cap": "Kết quả mong đợi"
     },
     "Bộ bảng lab_* chiếm khoảng 50MB; giữ lại nếu muốn tiếp tục thử nghiệm, hoặc xóa bằng DROP TABLE lab_attendance, lab_students; (hàm f_unaccent và cấu hình vi_unaccent vẫn dùng được cho bảng thật).",
     {
      "note": "Chuẩn bị Giai đoạn 4 (Admin và Production: VACUUM/autovacuum, WAL, replication, phân quyền, pool, postgresql.conf): hãy có bản sao lưu mới bằng docker exec pg-edutrack pg_dump -U duongpd edutrack > backup_gd3.sql.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài kiểm tra cuối Giai đoạn 3",
    "body": [
     "Làm trong 90 phút, không xem tài liệu. Mỗi câu 1 điểm, đạt từ 8/10. Dưới 8 thì quay lại: câu 1 và 8 (ngày 1, 2, 6), câu 2, 3, 5 (ngày 3 đến 5), câu 4 (ngày 8, 9), câu 6, 9 (ngày 10), câu 7, 10 (ngày 7).",
     {
      "ul": [
       "Câu 1. EXPLAIN và EXPLAIN ANALYZE khác nhau điểm cốt lõi nào? Khi nào cần BEGIN; ... ROLLBACK;?",
       "Câu 2. Index (a, b, c). Điều kiện nào dùng được tốt nhất: a=1 AND c=3, b=2, a=1 AND b>5, b=2 AND c=3?",
       "Câu 3. Vì sao WHERE date_trunc('day', ts) = ... không dùng index trên ts và viết lại thế nào?",
       "Câu 4. Chọn loại index cho: (a) profile @> '{\"goal\":\"ielts\"}'; (b) bảng log 500 triệu dòng theo thời gian, truy vấn khoảng ngày; (c) LIKE '%linh%'.",
       "Câu 5. Tạo index phục vụ WHERE class_id = 42 AND present = false ORDER BY session_date LIMIT 10, nhỏ nhất có thể, và chứng minh được dùng bằng EXPLAIN (COSTS OFF).",
       "Câu 6. Viết truy vấn keyset lấy 5 dòng lab_attendance kế tiếp sau (session_date, id) = ('2025-03-01', 5000).",
       "Câu 7. Dùng pg_stat_statements tìm dạng truy vấn có calls cao nhất liên quan lab_attendance (chỉ cột calls và 40 ký tự đầu của query).",
       "Câu 8. Ước lượng rows của planner lệch xa thực tế cho hai cột tương quan. Hai bước sửa?",
       "Câu 9. Viết lại WHERE id NOT IN (SELECT student_id FROM lab_attendance) bằng NOT EXISTS để đếm học sinh chưa có buổi điểm danh nào.",
       "Câu 10. Quy trình 5 bước xử lý truy vấn chậm là gì? Vì sao chỉ đổi một thứ mỗi lần?"
      ]
     },
     "Đáp án gợi ý:",
     {
      "ul": [
       "Câu 1: EXPLAIN chỉ lập kế hoạch (ước lượng); EXPLAIN ANALYZE chạy thật và đo thực tế. Với INSERT/UPDATE/DELETE phải bọc trong transaction rồi ROLLBACK vì dữ liệu bị đổi thật.",
       "Câu 2: tốt nhất là a=1 AND b>5 (dùng a rồi khoảng b). a=1 AND c=3 chỉ dùng a để định vị, c chỉ lọc thêm. b=2 và b=2 AND c=3 vi phạm tiền tố trái nên kém hiệu quả.",
       "Câu 3: hàm bọc cột nên index không dùng để định vị. Viết lại thành khoảng ts >= ngày AND ts < ngày + 1, hoặc tạo index biểu thức trên đúng date_trunc('day', ts) nếu hàm là IMMUTABLE.",
       "Câu 4: (a) GIN (jsonb_ops hoặc jsonb_path_ops). (b) BRIN (nếu tương quan vật lý cao). (c) GIN với gin_trgm_ops (pg_trgm).",
       "Câu 8: chạy ANALYZE; nếu vẫn lệch vì các cột phụ thuộc nhau, tạo CREATE STATISTICS ... (dependencies) ON a, b FROM t rồi ANALYZE lại.",
       "Câu 10: tìm (pg_stat_statements/log), tái hiện, chẩn đoán (EXPLAIN ANALYZE BUFFERS), sửa (một thay đổi), xác minh (đo lại). Đổi một thứ mỗi lần để biết chính xác thay đổi nào có tác dụng và tránh index thừa gây chậm ghi."
      ]
     },
     {
      "pre": [
       "-- Câu 5: kế hoạch Limit -> Index Scan using lab_att_class_absent_idx, Index Cond: (class_id = 42)",
       "CREATE INDEX lab_att_class_absent_idx ON lab_attendance (class_id, session_date)",
       "    WHERE present = false;",
       "EXPLAIN (COSTS OFF)",
       "SELECT * FROM lab_attendance",
       "WHERE class_id = 42 AND present = false ORDER BY session_date LIMIT 10;",
       "",
       "-- Câu 6: kết quả mẫu id 41300..41304, ngày 2025-03-01",
       "SELECT id, session_date FROM lab_attendance",
       "WHERE (session_date, id) > ('2025-03-01', 5000)",
       "ORDER BY session_date, id LIMIT 5;",
       "",
       "-- Câu 7",
       "SELECT calls, left(regexp_replace(query, '\\s+', ' ', 'g'), 40) AS query",
       "FROM pg_stat_statements",
       "WHERE query LIKE '%lab_attendance%' AND query NOT LIKE '%pg_stat_statements%'",
       "ORDER BY calls DESC, query LIMIT 1;",
       "",
       "-- Câu 9: kết quả mẫu 0",
       "SELECT count(*) FROM lab_students s",
       "WHERE NOT EXISTS (SELECT 1 FROM lab_attendance a WHERE a.student_id = s.id);"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao LIMIT 20 OFFSET 400000 chậm dù có index?",
    "PostgreSQL phải đọc rồi vứt bỏ 400.000 dòng trước khi trả 20 dòng; chi phí tăng tuyến tính theo trang",
    [
     "Vì index bị hỏng",
     "Vì LIMIT bị bỏ qua",
     "Vì OFFSET luôn quét tuần tự cả bảng ra đĩa"
    ],
    "Xem actual rows ở node Index Scan: 400.020."
   ],
   [
    "Keyset pagination dùng điều kiện nào cho trang kế tiếp?",
    "WHERE (session_date, id) > (giá trị dòng cuối) ORDER BY session_date, id LIMIT n",
    [
     "OFFSET n * trang",
     "WHERE id = trang",
     "ORDER BY random()"
    ],
    "Row comparison khớp thứ tự index nên nhảy thẳng tới vị trí."
   ],
   [
    "Vì sao khóa keyset cần thêm id?",
    "Để khóa duy nhất: nếu chỉ dùng session_date thì nhiều dòng cùng ngày bị lặp hoặc sót giữa các trang",
    [
     "Để index nhỏ hơn",
     "Để tránh dùng ORDER BY",
     "Vì PostgreSQL bắt buộc"
    ],
    "ORDER BY phải trùng thứ tự với index và điều kiện."
   ],
   [
    "Nhược điểm của keyset so với OFFSET?",
    "Không nhảy tới trang bất kỳ, chỉ trang kế/trước",
    [
     "Chi phí tăng theo số trang",
     "Dữ liệu đổi thì lặp/sót dòng nhiều hơn",
     "Không dùng được với index"
    ],
    "Đổi lại chi phí gần như hằng số và ổn định khi dữ liệu thay đổi."
   ],
   [
    "Vì sao NOT EXISTS an toàn hơn NOT IN (subquery)?",
    "NOT IN cho kết quả sai lặng lẽ khi subquery có NULL; NOT EXISTS không có bẫy này và thành anti-join hiệu quả",
    [
     "NOT EXISTS luôn trả mọi dòng",
     "NOT IN không dùng được với số",
     "Hai cái hoàn toàn giống nhau trong mọi trường hợp"
    ],
    "Kết quả chỉ trùng khi cột không có NULL."
   ],
   [
    "Khi OR trên hai cột không dùng được index, làm gì?",
    "Tách thành UNION, mỗi nhánh một index (UNION tự loại dòng trùng)",
    [
     "Thêm DISTINCT",
     "Dùng SELECT *",
     "Tăng work_mem"
    ],
    "Nếu mỗi nhánh có index, planner cũng có thể dùng BitmapOr."
   ],
   [
    "Khi nào dùng reltuples của pg_class thay count(*)?",
    "Khi chỉ cần con số ước chừng cho bảng lớn; không dùng khi cần số chính xác như hóa đơn",
    [
     "Mọi lúc vì luôn chính xác",
     "Khi cần đếm theo điều kiện WHERE",
     "Khi bảng có NULL"
    ],
    "count(*) phải đếm từng dòng do MVCC nên chậm."
   ],
   [
    "Lỗi N+1 là gì và sửa thế nào?",
    "Một truy vấn lấy danh sách rồi N truy vấn lấy chi tiết; thay bằng một truy vấn WHERE ... = ANY($1) hoặc JOIN/LATERAL",
    [
     "Truy vấn trả N+1 dòng; sửa bằng LIMIT",
     "Index có N+1 cột",
     "Transaction lồng nhau N+1 cấp"
    ],
    "Có thể phát hiện qua calls cao trong pg_stat_statements."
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
