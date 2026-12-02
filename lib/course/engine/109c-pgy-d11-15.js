(function (G) {
'use strict';
/* Chương 9 (nhóm "PostgreSQL GĐ2: Intermediate"): 5 bài tương ứng Ngày 11-15 của tài liệu "PostgreSQL từ Core đến Advanced - Giai đoạn 2: Intermediate"
   (tuần 4 ôn tập, function/procedure/trigger, dự án báo cáo công nợ, kiểm tra cuối giai đoạn; schema EduTrack, container pg-edutrack).
   Lab SQL chưa có: học viên tự gõ trong psql thật. Dữ liệu nằm trong DATA (JSON). */
var C = G.COURSE;
var GROUP = 'PostgreSQL GĐ2: Intermediate';
var DATA = [
 {
  "day": 11,
  "short": "Ngày 11: Ôn tập tuần 4",
  "title": "PostgreSQL ngày 11: ôn tập tuần 4 (transaction, đồng thời, view)",
  "dek": "Bảng đối chiếu công cụ tuần 4 và bộ 8 bài tổng hợp về giao dịch chuyển tiền, savepoint, UPDATE nguyên tử, view và materialized view.",
  "theory": [
   {
    "tag": "Tổng hợp",
    "title": "Bảng đối chiếu nhanh tuần 4",
    "body": [
     "Mỗi tình huống ở tuần 4 có một công cụ phù hợp. Cột cuối là ngày của Giai đoạn 2 đã học công cụ đó.",
     {
      "tbl": [
       [
        "Tình huống",
        "Công cụ",
        "Ngày"
       ],
       [
        "Nhiều lệnh phải thành công cùng nhau",
        "BEGIN ... COMMIT",
        "7"
       ],
       [
        "Bỏ qua một bước lỗi mà không hủy hết",
        "SAVEPOINT / ROLLBACK TO",
        "7"
       ],
       [
        "Hai người cùng cập nhật một số dư",
        "SET x = x - n (tương đối)",
        "8"
       ],
       [
        "Báo cáo nhiều bước cần số liệu nhất quán",
        "REPEATABLE READ",
        "8"
       ],
       [
        "Đọc rồi mới quyết định ghi",
        "SELECT ... FOR UPDATE",
        "9"
       ],
       [
        "Nhiều worker lấy việc không trùng",
        "FOR UPDATE SKIP LOCKED",
        "9"
       ],
       [
        "Ai đang chặn ai?",
        "pg_blocking_pids(pid)",
        "9"
       ],
       [
        "Gói truy vấn / báo cáo nặng",
        "VIEW / MATERIALIZED VIEW",
        "10"
       ]
      ]
     },
     {
      "note": "Thời lượng khoảng 2 giờ. Mục tiêu: tự giải bộ bài tổng hợp transaction, đồng thời, view mà không nhìn tài liệu.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập ngày 11 (tự làm trước)",
    "body": [
     "Làm trong psql, các bài ghi dữ liệu đều chạy trong transaction rồi ROLLBACK:",
     {
      "ul": [
       "Bài 1. Giao dịch chuyển 60000 từ ví học sinh 2 sang ví học sinh 4; khóa hai ví theo student_id tăng dần để tránh deadlock; hiển thị số dư sau khi chuyển; rồi rollback.",
       "Bài 2. Trong một transaction chạy 3 lệnh UPDATE wallets cộng 1000 cho học sinh 1, 2, 3, nhưng lệnh thứ hai cố ý lỗi (trừ quá số dư của học sinh 3). Dùng savepoint để giữ lại hai lệnh còn lại; hiển thị số dư; rollback.",
       "Bài 3. Một UPDATE duy nhất cộng 5% vào số dư mọi ví có số dư dưới 200000, trả về student_id và số dư mới (trong transaction, rollback).",
       "Bài 4. Tạo view v_unpaid liệt kê học sinh còn nợ (so_du < 0) dựa trên v_student_balance, kèm số tiền nợ dương (-so_du).",
       "Bài 5. Dùng pg_get_viewdef hiển thị định nghĩa v_unpaid; truy vấn information_schema.views để liệt kê mọi view trong schema public.",
       "Bài 6. Với mv_monthly_revenue, tính tổng doanh thu theo quý (date_trunc('quarter', thang)) và so sánh với quý trước bằng lag.",
       "Bài 7 (khái niệm). Vì sao UPDATE wallets SET balance = balance - 100000 WHERE student_id = 1 an toàn hơn đọc số dư ra ứng dụng rồi ghi lại?",
       "Bài 8 (khái niệm). Khi nào chọn REPEATABLE READ thay vì READ COMMITTED, và ứng dụng phải làm gì thêm?"
      ]
     },
     "Gợi ý: bài 1 khóa bằng SELECT ... FOR UPDATE ORDER BY student_id; bài 2 dùng SAVEPOINT sp rồi ROLLBACK TO sp; bài 6 gom theo quý trong CTE rồi lag(tong) OVER (ORDER BY quy)."
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Đáp án bài 1-3: chuyển tiền, savepoint, UPDATE hàng loạt",
    "body": [
     {
      "pre": [
       "-- Bài 1",
       "BEGIN;",
       "SELECT student_id FROM wallets WHERE student_id IN (2, 4)",
       "ORDER BY student_id FOR UPDATE;",
       "UPDATE wallets SET balance = balance - 60000 WHERE student_id = 2;",
       "UPDATE wallets SET balance = balance + 60000 WHERE student_id = 4;",
       "SELECT student_id, balance FROM wallets WHERE student_id IN (2, 4) ORDER BY 1;",
       "ROLLBACK;",
       "-- kết quả mong đợi: 2 | 120000.00 ; 4 | 360000.00"
      ],
      "cap": "Bài 1: khóa theo thứ tự cố định"
     },
     {
      "pre": [
       "-- Bài 2",
       "BEGIN;",
       "UPDATE wallets SET balance = balance + 1000 WHERE student_id = 1;",
       "SAVEPOINT sp;",
       "UPDATE wallets SET balance = balance - 99999999 WHERE student_id = 3;",
       "ROLLBACK TO sp;",
       "UPDATE wallets SET balance = balance + 1000 WHERE student_id = 2;",
       "SELECT student_id, balance FROM wallets WHERE student_id IN (1, 2, 3) ORDER BY 1;",
       "ROLLBACK;",
       "-- lệnh trừ báo: violates check constraint \"wallets_balance_check\"",
       "-- kết quả: 1 | 401000.00 ; 2 | 181000.00 ; 3 | 140000.00"
      ],
      "cap": "Bài 2: savepoint giữ lại hai lệnh hợp lệ"
     },
     {
      "pre": [
       "-- Bài 3",
       "BEGIN;",
       "UPDATE wallets SET balance = round(balance * 1.05, 0)",
       "WHERE balance < 200000",
       "RETURNING student_id, balance;",
       "ROLLBACK;",
       "-- kết quả: 3 | 147000.00 ; 2 | 189000.00 (UPDATE 2)"
      ],
      "cap": "Bài 3: một UPDATE trả về dòng mới nhờ RETURNING"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Đáp án bài 4-8: view, matview và khái niệm",
    "body": [
     {
      "pre": [
       "-- Bài 4",
       "CREATE VIEW v_unpaid AS",
       "SELECT student_id, full_name, -so_du AS con_no",
       "FROM v_student_balance",
       "WHERE so_du < 0;",
       "SELECT * FROM v_unpaid;",
       "-- kết quả: 5 | Hoàng Khánh Linh | 400000.00"
      ]
     },
     {
      "pre": [
       "-- Bài 5",
       "SELECT pg_get_viewdef('v_unpaid'::regclass, true);",
       "SELECT table_name FROM information_schema.views",
       "WHERE table_schema = 'public' ORDER BY table_name;",
       "-- v_class_summary, v_classes_math, v_student_balance, v_students_public, v_unpaid (5 rows)"
      ]
     },
     {
      "pre": [
       "-- Bài 6",
       "WITH q AS (",
       "    SELECT date_trunc('quarter', thang)::date AS quy, sum(doanh_thu) AS tong",
       "    FROM mv_monthly_revenue GROUP BY 1",
       ")",
       "SELECT quy, tong, tong - lag(tong) OVER (ORDER BY quy) AS chenh_quy_truoc",
       "FROM q ORDER BY quy;",
       "-- 2026-01-01 | 15004000000 | (null)",
       "-- 2026-04-01 | 15028800000 | 24800000",
       "-- 2026-07-01 | 15150000000 | 121200000",
       "-- 2026-10-01 |  9817200000 | -5332800000"
      ]
     },
     {
      "ul": [
       "Bài 7: phép trừ và việc khóa dòng nằm trong một lệnh nguyên tử trên server. Người đến sau phải chờ rồi đọc giá trị mới nhất, nên không có khoảng hở giữa đọc và ghi để một cập nhật khác chen vào và bị ghi đè (lost update).",
       "Bài 8: chọn REPEATABLE READ khi một giao dịch gồm nhiều truy vấn cần dữ liệu nhất quán (ví dụ xuất báo cáo nhiều bảng). Ứng dụng phải bắt lỗi SQLSTATE 40001 và chạy lại toàn bộ transaction."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Để tránh deadlock khi chuyển tiền giữa hai ví, nên làm gì?",
    "Khóa cả hai ví theo một thứ tự cố định (student_id tăng dần) bằng SELECT ... ORDER BY ... FOR UPDATE",
    [
     "Khóa ví đích trước rồi mới khóa ví nguồn",
     "Dùng READ UNCOMMITTED",
     "Chạy hai UPDATE ở hai kết nối khác nhau"
    ],
    "Mọi giao dịch cùng khóa theo một thứ tự thì không thể chờ vòng tròn."
   ],
   [
    "SAVEPOINT dùng để làm gì?",
    "Hủy một phần transaction (ROLLBACK TO) mà vẫn giữ các bước trước đó",
    [
     "Commit một phần transaction",
     "Tạo bản sao lưu database",
     "Tăng mức cô lập"
    ],
    "Sau ROLLBACK TO sp, transaction vẫn mở và các lệnh trước savepoint còn hiệu lực."
   ],
   [
    "Vì sao SET balance = balance - n an toàn hơn đọc ra rồi ghi lại?",
    "Phép tính và khóa dòng nằm trong một lệnh nguyên tử nên không có lost update",
    [
     "Vì nó chạy nhanh hơn",
     "Vì nó tự tạo index",
     "Vì nó bỏ qua CHECK constraint"
    ],
    "Người đến sau chờ rồi đọc giá trị mới nhất."
   ],
   [
    "Khi dùng REPEATABLE READ, ứng dụng phải làm thêm gì?",
    "Bắt lỗi SQLSTATE 40001 và chạy lại toàn bộ transaction",
    [
     "Không cần làm gì thêm",
     "Tự khóa mọi bảng",
     "Chuyển sang READ UNCOMMITTED"
    ],
    "Lỗi serialization/xung đột ghi có thể xảy ra và cần retry."
   ],
   [
    "Công cụ nào cho nhiều worker lấy việc mà không trùng nhau?",
    "SELECT ... FOR UPDATE SKIP LOCKED",
    [
     "SELECT ... FOR SHARE",
     "LOCK TABLE ... ACCESS EXCLUSIVE",
     "SAVEPOINT"
    ],
    "Dòng đang bị khóa được bỏ qua, worker lấy dòng khác."
   ],
   [
    "Hàm nào cho biết tiến trình nào đang chặn một pid?",
    "pg_blocking_pids(pid)",
    [
     "pg_cancel_backend(pid)",
     "pg_get_viewdef(pid)",
     "pg_sleep(pid)"
    ],
    "Dùng cùng pg_stat_activity để lần ra ai chặn ai."
   ],
   [
    "Truy vấn quý này so với quý trước dùng hàm nào?",
    "lag() OVER (ORDER BY quy) trên dữ liệu đã gom theo date_trunc('quarter', ...)",
    [
     "lead() không có ORDER BY",
     "row_number() PARTITION BY quy",
     "count(*) FILTER"
    ],
    "lag lấy giá trị của dòng đứng trước trong cửa sổ."
   ]
  ]
 },
 {
  "day": 12,
  "short": "Ngày 12: Function SQL, PL/pgSQL",
  "title": "PostgreSQL ngày 12: function SQL và PL/pgSQL",
  "dek": "Viết function LANGUAGE sql và plpgsql: tham số, biến, IF, vòng lặp, RAISE, RETURNS TABLE, bắt lỗi EXCEPTION và nhãn IMMUTABLE/STABLE/VOLATILE.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Function SQL và ba nhãn độ ổn định",
    "body": [
     "Dạng đơn giản nhất: bọc một truy vấn thành function có tham số. Mục tiêu hôm nay: viết function có tham số, biến, rẽ nhánh, bắt lỗi; trả một giá trị hoặc một bảng.",
     {
      "pre": [
       "CREATE FUNCTION fn_balance(p_student integer)",
       "RETURNS numeric",
       "LANGUAGE sql STABLE",
       "AS $$",
       "    SELECT so_du FROM v_student_balance WHERE student_id = p_student",
       "$$;",
       "SELECT fn_balance(1) AS so_du_hs1, fn_balance(5) AS so_du_hs5;",
       "-- so_du_hs1 = 400000.00 | so_du_hs5 = -400000.00"
      ],
      "cap": "Tiền tố p_ cho tham số để tránh trùng tên cột"
     },
     {
      "tbl": [
       [
        "Nhãn",
        "Ý nghĩa",
        "Ví dụ"
       ],
       [
        "IMMUTABLE",
        "Cùng tham số luôn cùng kết quả mãi mãi, không đọc bảng",
        "lower(), phép cộng"
       ],
       [
        "STABLE",
        "Cùng kết quả trong một câu lệnh; có thể đọc bảng",
        "fn_balance, now()"
       ],
       [
        "VOLATILE (mặc định)",
        "Có thể đổi kết quả bất kỳ lúc nào hoặc sửa dữ liệu",
        "random(), function có INSERT"
       ]
      ]
     },
     "Dấu $$ ... $$ (dollar-quoting) bao thân function nên không cần escape dấu nháy đơn. Khai báo đúng nhãn giúp planner tối ưu và là điều kiện để dùng function trong index biểu thức (Giai đoạn 3).",
     {
      "note": "Khai báo sai nhãn có thể cho kết quả sai do cache; function STABLE mà lại UPDATE là lỗi khai báo, hãy dùng VOLATILE cho function sửa dữ liệu.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "PL/pgSQL: biến, IF, RAISE, RETURNING INTO",
    "body": [
     "Function rút tiền từ ví: kiểm tra đầu vào, trừ tiền nếu đủ, báo lỗi rõ ràng nếu không.",
     {
      "pre": [
       "CREATE FUNCTION fn_wallet_withdraw(p_student integer, p_amount numeric)",
       "RETURNS numeric",
       "LANGUAGE plpgsql",
       "AS $$",
       "DECLARE",
       "    v_new numeric;",
       "BEGIN",
       "    IF p_amount IS NULL OR p_amount <= 0 THEN",
       "        RAISE EXCEPTION 'Số tiền rút phải lớn hơn 0 (nhận %)', p_amount",
       "            USING ERRCODE = '22023';",
       "    END IF;",
       "",
       "    UPDATE wallets",
       "       SET balance = balance - p_amount",
       "     WHERE student_id = p_student AND balance >= p_amount",
       "    RETURNING balance INTO v_new;",
       "",
       "    IF NOT FOUND THEN",
       "        RAISE EXCEPTION 'Ví của học sinh % không tồn tại hoặc không đủ số dư', p_student",
       "            USING ERRCODE = 'P0001';",
       "    END IF;",
       "    RETURN v_new;",
       "END;",
       "$$;"
      ]
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "DECLARE v_new numeric;",
        "Khai báo biến cục bộ"
       ],
       [
        "RAISE EXCEPTION '... %', x",
        "Ném lỗi, % được thay bằng giá trị tham số; lỗi hủy transaction hiện tại"
       ],
       [
        "USING ERRCODE = '22023'",
        "Gán mã SQLSTATE để ứng dụng phân biệt lỗi"
       ],
       [
        "RETURNING balance INTO v_new",
        "Gán kết quả của UPDATE vào biến"
       ],
       [
        "IF NOT FOUND",
        "FOUND là biến đặc biệt: câu lệnh vừa rồi có ảnh hưởng dòng nào không"
       ]
      ]
     },
     {
      "pre": [
       "BEGIN;",
       "SELECT fn_wallet_withdraw(1, 100000) AS so_du_moi;   -- 300000.00",
       "ROLLBACK;",
       "",
       "SELECT fn_wallet_withdraw(3, 5000000);",
       "-- ERROR: Ví của học sinh 3 không tồn tại hoặc không đủ số dư",
       "SELECT fn_wallet_withdraw(1, -5);",
       "-- ERROR: Số tiền rút phải lớn hơn 0 (nhận -5)"
      ],
      "cap": "Kết quả mong đợi"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "DO, vòng lặp FOR và RAISE NOTICE",
    "body": [
     "DO chạy một khối PL/pgSQL tại chỗ, không cần tạo function; dùng để thử nhanh và viết script bảo trì.",
     {
      "pre": [
       "DO $$",
       "DECLARE",
       "    r record;",
       "    nhan text;",
       "BEGIN",
       "    FOR r IN SELECT name, fee_per_session FROM classes ORDER BY id LOOP",
       "        nhan := CASE",
       "                  WHEN r.fee_per_session >= 250000 THEN 'cao'",
       "                  WHEN r.fee_per_session >= 180000 THEN 'trung bình'",
       "                  ELSE 'thấp'",
       "                END;",
       "        RAISE NOTICE '% - % (%)', r.name, r.fee_per_session, nhan;",
       "    END LOOP;",
       "END;",
       "$$;",
       "-- NOTICE: Toán 9 - Nhóm A - 200000.00 (trung bình)",
       "-- NOTICE: Vật lý 11 - Nhóm B - 250000.00 (cao)",
       "-- NOTICE: Toán 12 - Luyện thi - 300000.00 (cao)",
       "-- NOTICE: Tiếng Anh 10 - 180000.00 (trung bình)",
       "-- NOTICE: Vật lý 12 - Cấp tốc - 280000.00 (cao)"
      ]
     },
     "RAISE NOTICE in thông báo ở psql (như print) và không gây lỗi. Các mức khác: DEBUG, INFO, WARNING, EXCEPTION."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "RETURNS TABLE: trả về nhiều dòng",
    "body": [
     {
      "pre": [
       "CREATE FUNCTION fn_class_roster(p_class integer)",
       "RETURNS TABLE (student_id integer, full_name text, so_buoi_co_mat bigint)",
       "LANGUAGE sql STABLE",
       "AS $$",
       "    SELECT s.id, s.full_name::text,",
       "           count(a.*) FILTER (WHERE a.present)",
       "    FROM enrollments e",
       "    JOIN students s ON s.id = e.student_id",
       "    LEFT JOIN sessions se ON se.class_id = e.class_id",
       "    LEFT JOIN attendance a ON a.session_id = se.id AND a.student_id = s.id",
       "    WHERE e.class_id = p_class",
       "    GROUP BY s.id, s.full_name",
       "    ORDER BY s.id",
       "$$;",
       "SELECT * FROM fn_class_roster(1);",
       "-- 1 | Nguyễn Minh Anh  | 3",
       "-- 5 | Hoàng Khánh Linh | 2"
      ]
     },
     "Dùng như một bảng: SELECT * FROM fn_class_roster(1), hoặc ghép với bảng khác bằng LATERAL: FROM classes c CROSS JOIN LATERAL fn_class_roster(c.id)."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Bắt lỗi bằng EXCEPTION và quản lý function",
    "body": [
     {
      "pre": [
       "CREATE FUNCTION fn_try_withdraw(p_student integer, p_amount numeric)",
       "RETURNS text",
       "LANGUAGE plpgsql",
       "AS $$",
       "BEGIN",
       "    PERFORM fn_wallet_withdraw(p_student, p_amount);",
       "    RETURN 'OK';",
       "EXCEPTION",
       "    WHEN SQLSTATE 'P0001' THEN",
       "        RETURN 'Không đủ tiền hoặc không có ví';",
       "    WHEN SQLSTATE '22023' THEN",
       "        RETURN 'Số tiền không hợp lệ';",
       "END;",
       "$$;",
       "BEGIN;",
       "SELECT fn_try_withdraw(1, 1000)     AS a,",
       "       fn_try_withdraw(3, 9999999) AS b,",
       "       fn_try_withdraw(1, 0)       AS c;",
       "ROLLBACK;",
       "-- a = OK | b = Không đủ tiền hoặc không có ví | c = Số tiền không hợp lệ"
      ]
     },
     {
      "note": "Khối BEGIN ... EXCEPTION trong PL/pgSQL hoạt động như một SAVEPOINT ngầm: nếu bắt lỗi, mọi thay đổi trong khối đó được hoàn tác. Tiện nhưng có chi phí; đừng bọc vòng lặp lớn.",
      "kind": "tip"
     },
     {
      "pre": [
       "\\df fn_*                              -- liệt kê function theo mẫu tên",
       "\\sf fn_wallet_withdraw                -- in mã nguồn function",
       "DROP FUNCTION fn_balance(integer);    -- xóa, phải ghi kiểu tham số"
      ]
     },
     "Sửa bằng CREATE OR REPLACE FUNCTION (không đổi được kiểu trả về hay tham số; khi đó DROP rồi tạo lại)."
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Lỗi thường gặp với function",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng / thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "syntax error at or near \"$\"",
        "Thiếu $$ đóng/mở hoặc psql tách lệnh giữa chừng",
        "Bao cả thân bằng $$ ... $$ và kết thúc ; sau $$"
       ],
       [
        "column reference \"balance\" is ambiguous",
        "Tham số/biến trùng tên cột",
        "Đặt tiền tố p_ / v_ cho tham số và biến"
       ],
       [
        "query has no destination for result data",
        "Dùng SELECT trong PL/pgSQL mà không lấy kết quả",
        "Dùng PERFORM ... hoặc SELECT ... INTO biến"
       ],
       [
        "control reached end of function without RETURN",
        "Có nhánh không RETURN",
        "Bảo đảm mọi nhánh đều RETURN"
       ],
       [
        "cannot change return type of existing function",
        "CREATE OR REPLACE đổi kiểu trả về",
        "DROP FUNCTION rồi tạo lại"
       ],
       [
        "Function STABLE nhưng lại UPDATE",
        "Khai báo sai nhãn",
        "Dùng VOLATILE (mặc định) cho function sửa dữ liệu"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập ngày 12 và đáp án",
    "body": [
     {
      "ul": [
       "Bài 1. Function SQL fn_total_paid(p_student integer) RETURNS numeric trả tổng tiền đã đóng (0 nếu chưa đóng); gọi cho học sinh 1 và 5.",
       "Bài 2. Function PL/pgSQL fn_grade_label(p_grade integer) RETURNS text: lớp 6-9 trả 'THCS', 10-12 trả 'THPT', khác trả 'Khác'; thử với 9, 11, 3.",
       "Bài 3. Dùng fn_grade_label thống kê số học sinh theo cấp (cột grade của students).",
       "Bài 4. Function RETURNS TABLE fn_sessions_between(p_from date, p_to date) trả id, class_id, session_date, status; gọi với 2026-11-02 và 2026-11-04.",
       "Gợi ý: bài 1 dùng COALESCE(sum(amount), 0); bài 2 dùng IF ... ELSIF ... END IF; bài 3 GROUP BY 1."
      ]
     },
     {
      "pre": [
       "-- Bài 1",
       "CREATE FUNCTION fn_total_paid(p_student integer)",
       "RETURNS numeric LANGUAGE sql STABLE",
       "AS $$ SELECT COALESCE(sum(amount), 0) FROM payments WHERE student_id = p_student $$;",
       "SELECT fn_total_paid(1) AS hs1, fn_total_paid(5) AS hs5;   -- 1000000.00 | 0",
       "",
       "-- Bài 2",
       "CREATE FUNCTION fn_grade_label(p_grade integer)",
       "RETURNS text LANGUAGE plpgsql IMMUTABLE",
       "AS $$",
       "BEGIN",
       "    IF p_grade BETWEEN 6 AND 9 THEN RETURN 'THCS';",
       "    ELSIF p_grade BETWEEN 10 AND 12 THEN RETURN 'THPT';",
       "    END IF;",
       "    RETURN 'Khác';",
       "END;",
       "$$;",
       "SELECT fn_grade_label(9) AS a, fn_grade_label(11) AS b, fn_grade_label(3) AS c;   -- THCS | THPT | Khác",
       "",
       "-- Bài 3",
       "SELECT fn_grade_label(grade::int) AS cap, count(*) AS so_hs",
       "FROM students GROUP BY 1 ORDER BY 1;   -- THCS 3 ; THPT 6",
       "",
       "-- Bài 4",
       "CREATE FUNCTION fn_sessions_between(p_from date, p_to date)",
       "RETURNS TABLE (id integer, class_id integer, session_date date, status text)",
       "LANGUAGE sql STABLE",
       "AS $$",
       "    SELECT s.id, s.class_id, s.session_date, s.status::text",
       "    FROM sessions s",
       "    WHERE s.session_date BETWEEN p_from AND p_to",
       "    ORDER BY s.session_date, s.id",
       "$$;",
       "SELECT * FROM fn_sessions_between('2026-11-02', '2026-11-04');",
       "-- 1 | 1 | 2026-11-02 | done ; 4 | 2 | 2026-11-03 | done ; 7 | 3 | 2026-11-04 | done"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Khác biệt giữa function STABLE và IMMUTABLE?",
    "IMMUTABLE luôn cùng kết quả với cùng tham số và không đọc bảng; STABLE cùng kết quả trong một câu lệnh và có thể đọc bảng",
    [
     "Hai nhãn giống nhau",
     "STABLE dùng cho function sửa dữ liệu",
     "IMMUTABLE cho phép INSERT"
    ],
    "Nhãn sai có thể gây kết quả sai do cache; function sửa dữ liệu phải là VOLATILE."
   ],
   [
    "RETURNING balance INTO v_new và IF NOT FOUND dùng để làm gì?",
    "Lấy giá trị sau UPDATE vào biến và kiểm tra UPDATE có ảnh hưởng dòng nào không",
    [
     "Khai báo biến toàn cục",
     "Tạo trigger",
     "Commit transaction"
    ],
    "FOUND là biến đặc biệt của PL/pgSQL."
   ],
   [
    "Khi nào dùng PERFORM thay vì SELECT trong PL/pgSQL?",
    "Khi gọi truy vấn/function mà không cần giữ kết quả",
    [
     "Khi muốn trả nhiều dòng",
     "Khi muốn tạo bảng",
     "Không bao giờ"
    ],
    "SELECT không có đích sẽ báo \"query has no destination for result data\"."
   ],
   [
    "Dollar-quoting $$ ... $$ có lợi gì?",
    "Không cần escape dấu nháy đơn trong thân function",
    [
     "Tăng tốc function",
     "Biến function thành IMMUTABLE",
     "Cho phép COMMIT trong function"
    ],
    "Đồng thời tránh psql tách lệnh giữa chừng."
   ],
   [
    "Function RETURNS TABLE được dùng như thế nào?",
    "Như một bảng: SELECT * FROM fn(...), hoặc CROSS JOIN LATERAL fn(c.id)",
    [
     "Chỉ gọi bằng CALL",
     "Chỉ dùng trong trigger",
     "Không dùng được trong FROM"
    ],
    "LATERAL cho phép truyền cột của bảng ngoài vào tham số."
   ],
   [
    "Khối BEGIN ... EXCEPTION trong PL/pgSQL có hệ quả gì?",
    "Hoạt động như SAVEPOINT ngầm: khi bắt lỗi thì thay đổi trong khối bị hoàn tác, và có chi phí",
    [
     "Không có chi phí nào",
     "Tự COMMIT khối",
     "Chỉ bắt được lỗi cú pháp"
    ],
    "Đừng bọc vòng lặp lớn."
   ],
   [
    "Đổi kiểu trả về của function đã có phải làm gì?",
    "DROP FUNCTION rồi tạo lại",
    [
     "CREATE OR REPLACE là đủ",
     "ALTER DATABASE",
     "Khởi động lại server"
    ],
    "CREATE OR REPLACE không đổi được kiểu trả về hoặc tham số."
   ],
   [
    "Vì sao nên đặt tiền tố p_ / v_ cho tham số và biến?",
    "Tránh lỗi \"column reference is ambiguous\" khi trùng tên cột",
    [
     "Bắt buộc bởi PostgreSQL",
     "Để function chạy nhanh hơn",
     "Để tự tạo index"
    ],
    "Đây là quy ước đặt tên của tài liệu."
   ]
  ]
 },
 {
  "day": 13,
  "short": "Ngày 13: Procedure, Trigger, audit",
  "title": "PostgreSQL ngày 13: procedure, trigger và audit log",
  "dek": "Phân biệt function và procedure (CALL), trigger BEFORE/AFTER mức dòng, NEW/OLD/TG_OP, bảng audit JSONB và trigger chặn thao tác.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Procedure và CALL",
    "body": [
     "Procedure gọi bằng CALL, không trả giá trị và (khác function) được phép COMMIT bên trong; hợp với việc bảo trì dài, xử lý theo lô. Procedure chuyển tiền giữa hai ví, khóa theo thứ tự cố định:",
     {
      "pre": [
       "CREATE PROCEDURE sp_wallet_transfer(p_from integer, p_to integer, p_amount numeric)",
       "LANGUAGE plpgsql",
       "AS $$",
       "BEGIN",
       "    IF p_from = p_to THEN",
       "        RAISE EXCEPTION 'Ví nguồn và ví đích phải khác nhau';",
       "    END IF;",
       "    PERFORM 1 FROM wallets WHERE student_id IN (p_from, p_to)",
       "      ORDER BY student_id FOR UPDATE;",
       "    PERFORM fn_wallet_withdraw(p_from, p_amount);",
       "    UPDATE wallets SET balance = balance + p_amount WHERE student_id = p_to;",
       "    IF NOT FOUND THEN",
       "        RAISE EXCEPTION 'Ví đích % không tồn tại', p_to;",
       "    END IF;",
       "END;",
       "$$;",
       "",
       "BEGIN;",
       "CALL sp_wallet_transfer(1, 2, 100000);",
       "SELECT student_id, balance FROM wallets WHERE student_id IN (1, 2) ORDER BY 1;",
       "ROLLBACK;",
       "-- 1 | 300000.00 ; 2 | 280000.00",
       "",
       "CALL sp_wallet_transfer(1, 99, 1000);",
       "-- ERROR: Ví đích 99 không tồn tại"
      ]
     },
     "Nếu bước nào lỗi (đích không tồn tại, nguồn thiếu tiền), RAISE EXCEPTION hủy cả transaction nên không có chuyện trừ ví nguồn mà chưa cộng ví đích."
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Trigger: các thành phần và NEW/OLD",
    "body": [
     "Trigger gồm hai phần: một trigger function (RETURNS trigger) và câu CREATE TRIGGER gắn nó vào bảng.",
     {
      "tbl": [
       [
        "Thành phần",
        "Lựa chọn",
        "Ý nghĩa"
       ],
       [
        "Thời điểm",
        "BEFORE / AFTER / INSTEAD OF",
        "Trước khi ghi (có thể sửa NEW), sau khi ghi, hoặc thay thế (cho view)"
       ],
       [
        "Sự kiện",
        "INSERT / UPDATE / DELETE / TRUNCATE",
        "Có thể ghép: INSERT OR UPDATE"
       ],
       [
        "Mức",
        "FOR EACH ROW / FOR EACH STATEMENT",
        "Chạy mỗi dòng hay một lần mỗi câu lệnh"
       ],
       [
        "WHEN (điều kiện)",
        "WHEN (OLD.* IS DISTINCT FROM NEW.*)",
        "Chỉ chạy khi thỏa"
       ]
      ]
     },
     "Trong trigger mức dòng có sẵn: NEW (dòng sau khi ghi, có ở INSERT/UPDATE), OLD (dòng trước, có ở UPDATE/DELETE), TG_OP ('INSERT'/'UPDATE'/'DELETE'), TG_TABLE_NAME."
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "Ví dụ 1: tự cập nhật updated_at",
    "body": [
     {
      "pre": [
       "CREATE FUNCTION trg_set_updated_at() RETURNS trigger",
       "LANGUAGE plpgsql AS $$",
       "BEGIN",
       "    NEW.updated_at := now();",
       "    RETURN NEW;",
       "END;",
       "$$;",
       "CREATE TRIGGER wallets_set_updated_at",
       "    BEFORE UPDATE ON wallets",
       "    FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at();",
       "",
       "BEGIN;",
       "SELECT updated_at < now() AS cu_hon_bay_gio FROM wallets WHERE student_id = 1;   -- t",
       "UPDATE wallets SET balance = balance + 1 WHERE student_id = 1",
       "RETURNING updated_at = now() AS updated_at_vua_doi;                              -- t",
       "ROLLBACK;"
      ]
     },
     {
      "note": "Với BEFORE ... FOR EACH ROW phải RETURN NEW (dòng đã sửa) để ghi; trả NULL sẽ âm thầm bỏ qua thao tác đó.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "Ví dụ 2: bảng audit ghi mọi thay đổi bằng JSONB",
    "body": [
     {
      "pre": [
       "CREATE TABLE audit_log (",
       "    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
       "    table_name text         NOT NULL,",
       "    op          text        NOT NULL,",
       "    old_data    jsonb,",
       "    new_data    jsonb,",
       "    changed_by text         NOT NULL DEFAULT current_user,",
       "    changed_at timestamptz NOT NULL DEFAULT now()",
       ");",
       "CREATE FUNCTION trg_audit() RETURNS trigger",
       "LANGUAGE plpgsql AS $$",
       "BEGIN",
       "    INSERT INTO audit_log (table_name, op, old_data, new_data)",
       "    VALUES (TG_TABLE_NAME, TG_OP,",
       "            CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END,",
       "            CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END);",
       "    RETURN NULL;",
       "END;",
       "$$;",
       "CREATE TRIGGER wallets_audit",
       "    AFTER INSERT OR UPDATE OR DELETE ON wallets",
       "    FOR EACH ROW EXECUTE FUNCTION trg_audit();",
       "CREATE TRIGGER classes_audit",
       "    AFTER UPDATE ON classes",
       "    FOR EACH ROW WHEN (OLD.fee_per_session IS DISTINCT FROM NEW.fee_per_session)",
       "    EXECUTE FUNCTION trg_audit();"
      ]
     },
     "Một trigger function dùng chung cho nhiều bảng nhờ TG_TABLE_NAME và to_jsonb(OLD/NEW). AFTER trigger trả NULL là bình thường (giá trị trả về bị bỏ qua). Trigger trên classes có WHEN nên chỉ ghi khi học phí thực sự đổi. Thử:",
     {
      "pre": [
       "BEGIN;",
       "UPDATE wallets SET balance = balance - 50000 WHERE student_id = 2;",
       "UPDATE classes SET fee_per_session = 230000 WHERE id = 1;",
       "UPDATE classes SET name = name WHERE id = 2;",
       "SELECT id, table_name, op,",
       "       old_data ->> 'balance' AS truoc, new_data ->> 'balance' AS sau,",
       "       old_data ->> 'fee_per_session' AS phi_truoc, new_data ->> 'fee_per_session' AS phi_sau",
       "FROM audit_log ORDER BY id;",
       "ROLLBACK;",
       "-- 1 | wallets | UPDATE | 180000.00 | 130000.00 | (null)    | (null)",
       "-- 2 | classes | UPDATE | (null)    | (null)    | 200000.00 | 230000.00"
      ]
     },
     {
      "note": "UPDATE classes SET name = name không sinh dòng audit nhờ WHEN. Bảng audit cũng nằm trong transaction nên rollback cùng dữ liệu.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Ví dụ",
    "title": "Ví dụ 3: chặn thao tác và quản lý trigger",
    "body": [
     {
      "pre": [
       "CREATE FUNCTION trg_protect_done_sessions() RETURNS trigger",
       "LANGUAGE plpgsql AS $$",
       "BEGIN",
       "    IF OLD.status = 'done' THEN",
       "        RAISE EXCEPTION 'Không được xóa buổi học đã hoàn thành (id=%)', OLD.id",
       "            USING ERRCODE = 'restrict_violation';",
       "    END IF;",
       "    RETURN OLD;",
       "END;",
       "$$;",
       "CREATE TRIGGER sessions_protect_done",
       "    BEFORE DELETE ON sessions",
       "    FOR EACH ROW EXECUTE FUNCTION trg_protect_done_sessions();",
       "",
       "DELETE FROM sessions WHERE id = 1;",
       "-- ERROR: Không được xóa buổi học đã hoàn thành (id=1)"
      ]
     },
     "Với BEFORE DELETE, RETURN OLD cho phép xóa, RETURN NULL âm thầm bỏ qua dòng đó. Ở đây chọn ném lỗi cho rõ ràng.",
     {
      "pre": [
       "\\d wallets                                           -- phần Triggers ở cuối",
       "ALTER TABLE wallets DISABLE TRIGGER wallets_audit;   -- tạm tắt (vd khi nhập số lượng lớn)",
       "ALTER TABLE wallets ENABLE TRIGGER wallets_audit;",
       "DROP TRIGGER wallets_audit ON wallets;"
      ]
     },
     {
      "note": "Trigger rất mạnh nhưng là logic ẩn: người đọc code ứng dụng không thấy nó. Dùng cho việc đồng nhất mọi đường ghi vào bảng (audit, updated_at, bảo vệ dữ liệu). Quy tắc nghiệp vụ lớn nên để ở tầng ứng dụng hoặc function được gọi rõ ràng.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Lỗi thường gặp với procedure và trigger",
    "body": [
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "function trg_x() does not exist / must return type trigger",
        "Trigger function sai kiểu trả về hoặc chưa tạo",
        "RETURNS trigger; tạo function trước CREATE TRIGGER"
       ],
       [
        "Dòng không được ghi, không có lỗi",
        "BEFORE trigger trả NULL",
        "Trả NEW (INSERT/UPDATE) hoặc OLD (DELETE)"
       ],
       [
        "stack depth limit exceeded",
        "Trigger UPDATE cùng bảng gây trigger lại",
        "Dùng WHEN, pg_trigger_depth() = 0, hoặc sửa NEW trong BEFORE"
       ],
       [
        "Audit thiếu dòng khi nhập CSV",
        "Đã DISABLE TRIGGER hoặc dùng session_replication_role",
        "Bật lại sau khi nhập"
       ],
       [
        "CALL ... COMMIT báo invalid transaction termination",
        "CALL nằm trong BEGIN hoặc trong transaction của function",
        "Gọi procedure ở chế độ autocommit"
       ],
       [
        "Chậm khi cập nhật hàng loạt",
        "Trigger mức dòng chạy mỗi dòng",
        "Trigger mức câu lệnh với transition table, hoặc tắt tạm khi bulk load"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập ngày 13 và đáp án",
    "body": [
     {
      "ul": [
       "Bài 1. Trigger BEFORE INSERT OR UPDATE trên students: student_code viết hoa (upper), full_name bỏ khoảng trắng thừa hai đầu (btrim). Thử chèn 'hx900', ' An ' trong rollback.",
       "Bài 2. Dùng audit_log: sửa học phí lớp 3 thành 260000 trong transaction, truy vấn audit_log in old_data ->> 'name', học phí trước và sau; rollback.",
       "Bài 3. Liệt kê mọi trigger trong schema public bằng information_schema.triggers (trigger_name, event_object_table, event_manipulation, action_timing).",
       "Bài 4. Gọi sp_wallet_transfer(2, 4, 999999999), quan sát lỗi, xác nhận số dư hai ví không đổi."
      ]
     },
     {
      "pre": [
       "-- Bài 1",
       "CREATE FUNCTION trg_students_normalize() RETURNS trigger",
       "LANGUAGE plpgsql AS $$",
       "BEGIN",
       "    NEW.student_code := upper(NEW.student_code);",
       "    NEW.full_name    := btrim(NEW.full_name);",
       "    RETURN NEW;",
       "END;",
       "$$;",
       "CREATE TRIGGER students_normalize",
       "    BEFORE INSERT OR UPDATE ON students",
       "    FOR EACH ROW EXECUTE FUNCTION trg_students_normalize();",
       "BEGIN;",
       "INSERT INTO students (student_code, full_name, grade)",
       "VALUES ('hx900', ' An ', 9)",
       "RETURNING student_code, '[' || full_name || ']' AS full_name;",
       "ROLLBACK;",
       "-- HX900 | [An]",
       "",
       "-- Bài 2",
       "BEGIN;",
       "UPDATE classes SET fee_per_session = 260000 WHERE id = 3;",
       "SELECT old_data ->> 'name' AS lop,",
       "       old_data ->> 'fee_per_session' AS truoc,",
       "       new_data ->> 'fee_per_session' AS sau",
       "FROM audit_log WHERE table_name = 'classes';",
       "ROLLBACK;",
       "-- Toán 12 - Luyện thi | 300000.00 | 260000.00",
       "",
       "-- Bài 3",
       "SELECT trigger_name, event_object_table, event_manipulation, action_timing",
       "FROM information_schema.triggers",
       "WHERE trigger_schema = 'public'",
       "ORDER BY event_object_table, trigger_name, event_manipulation;",
       "-- 8 dòng: classes_audit, sessions_protect_done, students_normalize (INSERT, UPDATE),",
       "-- wallets_audit (DELETE, INSERT, UPDATE), wallets_set_updated_at",
       "",
       "-- Bài 4",
       "CALL sp_wallet_transfer(2, 4, 999999999);",
       "SELECT student_id, balance FROM wallets WHERE student_id IN (2, 4) ORDER BY 1;",
       "-- ERROR: Ví của học sinh 2 không tồn tại hoặc không đủ số dư",
       "-- 2 | 180000.00 ; 4 | 300000.00 (không đổi)"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Khác biệt chính giữa procedure và function?",
    "Procedure gọi bằng CALL, không trả giá trị và được phép COMMIT bên trong",
    [
     "Procedure luôn trả bảng",
     "Procedure gọi bằng SELECT",
     "Function được COMMIT còn procedure thì không"
    ],
    "Procedure hợp với bảo trì dài, xử lý theo lô."
   ],
   [
    "Trong BEFORE INSERT/UPDATE ... FOR EACH ROW, trigger function trả NULL thì sao?",
    "Thao tác đó bị bỏ qua âm thầm",
    [
     "Dòng vẫn được ghi",
     "Báo lỗi cú pháp",
     "Transaction commit ngay"
    ],
    "Phải RETURN NEW để ghi dòng đã sửa."
   ],
   [
    "NEW và OLD có ở những sự kiện nào?",
    "NEW có ở INSERT/UPDATE; OLD có ở UPDATE/DELETE",
    [
     "Cả hai có ở mọi sự kiện",
     "NEW chỉ ở DELETE",
     "OLD chỉ ở INSERT"
    ],
    "TG_OP cho biết sự kiện đang chạy."
   ],
   [
    "Vì sao trigger audit dùng chung cho nhiều bảng được?",
    "Nhờ TG_TABLE_NAME, TG_OP và to_jsonb(OLD/NEW)",
    [
     "Vì trigger tự nhân bản",
     "Vì audit_log có nhiều cột",
     "Vì AFTER trigger bỏ qua kiểu dữ liệu"
    ],
    "JSONB chứa cả dòng bất kể cấu trúc bảng."
   ],
   [
    "Mệnh đề WHEN (OLD.fee_per_session IS DISTINCT FROM NEW.fee_per_session) có tác dụng gì?",
    "Trigger chỉ chạy khi học phí thực sự đổi",
    [
     "Trigger chạy mọi lần UPDATE",
     "Chặn mọi UPDATE",
     "Chuyển trigger sang mức câu lệnh"
    ],
    "UPDATE classes SET name = name không sinh dòng audit."
   ],
   [
    "Trigger BEFORE DELETE trả OLD hay NULL thì khác gì?",
    "RETURN OLD cho phép xóa; RETURN NULL âm thầm bỏ qua dòng đó",
    [
     "Cả hai đều xóa",
     "Cả hai đều báo lỗi",
     "NULL xóa mọi dòng"
    ],
    "Muốn rõ ràng thì RAISE EXCEPTION."
   ],
   [
    "Rủi ro lớn của trigger là gì?",
    "Là logic ẩn: người đọc code ứng dụng không thấy; chỉ dùng cho việc đồng nhất mọi đường ghi",
    [
     "Không chạy trong transaction",
     "Không thể tắt",
     "Luôn chậm hơn function"
    ],
    "Quy tắc nghiệp vụ lớn nên để ở ứng dụng hoặc function gọi rõ ràng."
   ],
   [
    "Khi nhập CSV hàng loạt có trigger audit mà bị thiếu dòng audit, thường vì sao?",
    "Đã DISABLE TRIGGER hoặc dùng session_replication_role và quên bật lại",
    [
     "Audit_log đầy",
     "CSV sai mã hóa",
     "COPY luôn bỏ qua trigger"
    ],
    "Bật lại trigger sau khi nhập."
   ]
  ]
 },
 {
  "day": 14,
  "short": "Ngày 14: Dự án báo cáo công nợ",
  "title": "PostgreSQL ngày 14: dự án nhỏ báo cáo công nợ, COPY và sequence",
  "dek": "Xây function báo cáo công nợ theo tháng, đóng gói thành view, xuất CSV bằng \\copy trong Docker và xử lý sequence sau khi nhập dữ liệu.",
  "theory": [
   {
    "tag": "Yêu cầu",
    "title": "Bài toán báo cáo công nợ theo tháng",
    "body": [
     "Trung tâm cần báo cáo công nợ theo tháng để gửi phụ huynh. Với tháng được chọn, mỗi học sinh có: (1) số buổi học có mặt, (2) tiền học phí phát sinh, (3) tiền đã đóng trong tháng, (4) công nợ lũy kế đến cuối tháng. Làm bằng function, rồi xuất CSV và đưa vào một view."
    ]
   },
   {
    "tag": "Xây dựng",
    "title": "Function fn_debt_report",
    "body": [
     {
      "pre": [
       "CREATE FUNCTION fn_debt_report(p_month date)",
       "RETURNS TABLE (student_id integer, full_name text, so_buoi bigint,",
       "               hoc_phi numeric, da_dong numeric, no_luy_ke numeric)",
       "LANGUAGE sql STABLE",
       "AS $$",
       "    WITH m AS (SELECT date_trunc('month', p_month)::date AS dau,",
       "                      (date_trunc('month', p_month) + interval '1 month')::date AS cuoi),",
       "    fee AS (",
       "        SELECT a.student_id, se.session_date, c.fee_per_session AS tien",
       "        FROM attendance a",
       "        JOIN sessions se ON se.id = a.session_id",
       "        JOIN classes c ON c.id = se.class_id",
       "        WHERE a.present",
       "    ),",
       "    pay AS (",
       "        SELECT p.student_id, p.paid_at::date AS ngay, p.amount FROM payments p",
       "    )",
       "    SELECT s.id, s.full_name::text,",
       "           count(*) FILTER (WHERE f.session_date >= m.dau AND f.session_date < m.cuoi),",
       "           COALESCE(sum(f.tien) FILTER (WHERE f.session_date >= m.dau",
       "                                           AND f.session_date < m.cuoi), 0),",
       "           COALESCE((SELECT sum(amount) FROM pay",
       "                     WHERE pay.student_id = s.id AND ngay >= m.dau AND ngay < m.cuoi), 0),",
       "           COALESCE((SELECT sum(amount) FROM pay",
       "                     WHERE pay.student_id = s.id AND ngay < m.cuoi), 0)",
       "         - COALESCE(sum(f.tien) FILTER (WHERE f.session_date < m.cuoi), 0)",
       "    FROM students s",
       "    CROSS JOIN m",
       "    LEFT JOIN fee f ON f.student_id = s.id",
       "    GROUP BY s.id, s.full_name, m.dau, m.cuoi",
       "    ORDER BY s.id",
       "$$;"
      ]
     },
     "Cột no_luy_ke là số dư: dương là dư (đóng trước), âm là còn nợ, cùng quy ước với v_student_balance. Chạy cho tháng 11/2026:",
     {
      "pre": [
       "SELECT * FROM fn_debt_report('2026-11-01') WHERE so_buoi > 0 OR da_dong > 0;",
       "-- student_id | full_name        | so_buoi | hoc_phi   | da_dong    | no_luy_ke",
       "-- 1 | Nguyễn Minh Anh  | 3 |  600000.00 | 1000000.00 |  400000.00",
       "-- 2 | Trần Gia Bảo     | 2 |  360000.00 |  540000.00 |  180000.00",
       "-- 3 | Lê Thu Hà        | 4 |  860000.00 | 1000000.00 |  140000.00",
       "-- 4 | Phạm Quốc Huy    | 1 |  250000.00 |  500000.00 |  250000.00",
       "-- 5 | Hoàng Khánh Linh | 2 |  400000.00 |          0 | -400000.00",
       "-- 6 | Vũ Tuấn Kiệt     | 2 |  600000.00 | 1200000.00 |  600000.00",
       "-- 7 | Đặng Bảo Ngọc    | 1 |  180000.00 |  540000.00 |  360000.00",
       "-- 8 | Bùi Anh Tú       | 1 |  300000.00 |          0 |  300000.00  (8 rows)"
      ]
     }
    ]
   },
   {
    "tag": "Kiểm tra",
    "title": "Kiểm tra chéo và đóng gói thành view",
    "body": [
     "Số dư lũy kế đến hết tháng 11 phải trùng với v_student_balance (mọi buổi học và khoản thu mẫu đều không muộn hơn tháng 11). Hai tập kết quả phải giống hệt:",
     {
      "pre": [
       "SELECT count(*) AS so_dong_lech",
       "FROM fn_debt_report('2026-11-01') r",
       "JOIN v_student_balance v ON v.student_id = r.student_id",
       "WHERE r.no_luy_ke <> v.so_du;",
       "-- so_dong_lech = 0",
       "",
       "CREATE VIEW v_debt_current AS",
       "SELECT * FROM fn_debt_report(date_trunc('month', now())::date)",
       "WHERE no_luy_ke < 0;",
       "SELECT count(*) AS so_hs_dang_no FROM v_debt_current;   -- 1"
      ]
     },
     "View gọi function với tháng hiện tại nên mỗi lần SELECT tự tính theo ngày hôm đó. Tháng 12/2026 chưa có dữ liệu mới nên chỉ còn các khoản nợ cũ (số dư âm)."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Xuất CSV bằng \\copy trong Docker",
    "body": [
     "COPY ghi trực tiếp trên máy chủ database (trong container); \\copy của psql ghi ra máy bạn nên hay dùng hơn. Với Docker, xuất ra stdout rồi chuyển hướng bằng Fish:",
     {
      "pre": [
       "cd ~/postgres-learning",
       "docker exec -i pg-edutrack psql -U duongpd -d edutrack \\",
       "  -c \"\\copy (SELECT * FROM fn_debt_report('2026-11-01')) \\",
       "      TO STDOUT WITH (FORMAT csv, HEADER true)\" \\",
       "  > cong_no_2026_11.csv"
      ],
      "cap": "Lệnh chạy trong shell (Fish)"
     },
     {
      "pre": [
       "student_id,full_name,so_buoi,hoc_phi,da_dong,no_luy_ke",
       "1,Nguyễn Minh Anh,3,600000.00,1000000.00,400000.00",
       "2,Trần Gia Bảo,2,360000.00,540000.00,180000.00",
       "3,Lê Thu Hà,4,860000.00,1000000.00,140000.00",
       "4,Phạm Quốc Huy,1,250000.00,500000.00,250000.00"
      ],
      "cap": "Nội dung file (4 dòng đầu)"
     },
     {
      "note": "Nếu tiếng Việt bị lỗi font khi mở bằng LibreOffice/Excel, chọn mã hóa UTF-8; muốn Excel tự nhận UTF-8 thì thêm ký tự BOM đầu file (tùy nhu cầu).",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Sequence và identity sau khi nhập dữ liệu",
    "body": [
     "Khi INSERT kèm id tường minh (nhập từ nơi khác, khôi phục dữ liệu), sequence không tự biết. Lần chèn kế tiếp bằng DEFAULT sẽ sinh id trùng và báo lỗi khóa chính. Tái hiện trên bảng thử:",
     {
      "pre": [
       "CREATE TABLE seq_demo (",
       "    id   integer GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,",
       "    name text",
       ");",
       "INSERT INTO seq_demo (id, name) VALUES (1, 'a'), (2, 'b'), (3, 'c');",
       "INSERT INTO seq_demo (name) VALUES ('d');",
       "-- ERROR: duplicate key value violates unique constraint \"seq_demo_pkey\"",
       "-- DETAIL: Key (id)=(1) already exists."
      ]
     },
     "Cách sửa: đặt lại sequence về giá trị lớn nhất hiện có bằng setval:",
     {
      "pre": [
       "SELECT setval(pg_get_serial_sequence('seq_demo', 'id'),",
       "              (SELECT max(id) FROM seq_demo)) AS da_dat;   -- 3",
       "INSERT INTO seq_demo (name) VALUES ('d') RETURNING id, name;   -- 4 | d",
       "DROP TABLE seq_demo;"
      ]
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "pg_get_serial_sequence('seq_demo','id')",
        "Trả về tên sequence ẩn của cột identity/serial"
       ],
       [
        "setval(seq, giá_trị)",
        "Đặt giá trị hiện tại; lần nextval kế tiếp ra giá_trị + 1"
       ],
       [
        "GENERATED BY DEFAULT",
        "Cho phép tự điền id; GENERATED ALWAYS chỉ được nếu thêm OVERRIDING SYSTEM VALUE"
       ]
      ]
     },
     {
      "note": "Sequence không rollback và có thể có khoảng trống (gap): giao dịch bị hủy vẫn \"đốt\" số. Đừng dùng id làm số hóa đơn liên tục theo luật kế toán; nếu cần số liền mạch, dùng bảng đếm riêng có khóa.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập ngày 14 và đáp án",
    "body": [
     {
      "ul": [
       "Bài 1. Gọi fn_debt_report('2026-12-01') và chỉ liệt kê học sinh còn nợ (no_luy_ke < 0) kèm số tiền nợ dương.",
       "Bài 2. Truy vấn tổng hợp: tổng học phí, tổng đã đóng và tổng công nợ ròng của toàn trung tâm trong tháng 11 từ fn_debt_report.",
       "Bài 3. Xuất v_student_balance ra CSV bằng \\copy (chỉ viết lệnh docker exec đúng cú pháp Fish, không cần chạy)."
      ]
     },
     {
      "pre": [
       "-- Bài 1",
       "SELECT student_id, full_name, -no_luy_ke AS con_no",
       "FROM fn_debt_report('2026-12-01')",
       "WHERE no_luy_ke < 0 ORDER BY con_no DESC, student_id;",
       "-- 5 | Hoàng Khánh Linh | 400000.00",
       "",
       "-- Bài 2",
       "SELECT sum(hoc_phi) AS tong_hoc_phi, sum(da_dong) AS tong_da_dong,",
       "       sum(no_luy_ke) AS so_du_rong",
       "FROM fn_debt_report('2026-11-01');",
       "-- 3550000.00 | 4780000.00 | 1830000.00",
       "",
       "-- Bài 3",
       "docker exec -i pg-edutrack psql -U duongpd -d edutrack -c \"\\copy (SELECT * FROM v_student_balance ORDER BY student_id) TO STDOUT WITH (FORMAT csv, HEADER true)\" > so_du.csv"
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Cột no_luy_ke trong fn_debt_report mang dấu thế nào?",
    "Dương là dư (đóng trước), âm là còn nợ, cùng quy ước v_student_balance",
    [
     "Dương là còn nợ",
     "Luôn không âm",
     "Luôn bằng học phí tháng"
    ],
    "Vì vậy dùng WHERE no_luy_ke < 0 để lọc người còn nợ."
   ],
   [
    "Cách kiểm tra chéo báo cáo với view số dư?",
    "JOIN hai nguồn và đếm số dòng có no_luy_ke <> so_du, phải bằng 0",
    [
     "So sánh số cột",
     "Chỉ nhìn bằng mắt",
     "Chạy ANALYZE"
    ],
    "Hai nguồn số liệu độc lập khớp nhau thì tin cậy hơn."
   ],
   [
    "View v_debt_current tính theo tháng nào?",
    "Tháng hiện tại, tự tính lại mỗi lần SELECT vì gọi function với date_trunc('month', now())",
    [
     "Luôn tháng 11/2026",
     "Tháng lúc tạo view",
     "Tháng trước"
    ],
    "View không lưu dữ liệu, chỉ lưu câu truy vấn."
   ],
   [
    "Vì sao dùng \\copy ... TO STDOUT thay vì COPY khi chạy Docker?",
    "\\copy chạy phía client nên ghi ra máy bạn; COPY ghi trên máy chủ trong container",
    [
     "COPY nhanh hơn trong mọi trường hợp",
     "\\copy chỉ đọc file",
     "Không có khác biệt"
    ],
    "Chuyển hướng stdout bằng > trong shell để tạo file CSV."
   ],
   [
    "Điều gì xảy ra nếu INSERT id tường minh rồi INSERT bằng DEFAULT?",
    "Sequence không biết nên sinh id trùng và báo lỗi duplicate key",
    [
     "Tự động bỏ qua",
     "Tự setval",
     "Tạo bảng mới"
    ],
    "Sửa bằng setval(pg_get_serial_sequence(...), max(id))."
   ],
   [
    "Sau setval(seq, 3), nextval kế tiếp trả về bao nhiêu?",
    "4",
    [
     "3",
     "0",
     "Ngẫu nhiên"
    ],
    "nextval trả giá_trị + 1."
   ],
   [
    "Vì sao không nên dùng id sequence làm số hóa đơn liên tục?",
    "Sequence không rollback và có gap: giao dịch hủy vẫn đốt số",
    [
     "Sequence chạy ngược",
     "Sequence chỉ có 100 số",
     "Sequence tự reset hằng ngày"
    ],
    "Cần số liền mạch thì dùng bảng đếm riêng có khóa."
   ]
  ]
 },
 {
  "day": 15,
  "short": "Ngày 15: Ôn tập cuối giai đoạn 2",
  "title": "PostgreSQL ngày 15: ôn tập, kiểm tra cuối giai đoạn 2 và chuẩn bị Giai đoạn 3",
  "dek": "Tự đánh giá, bài kiểm tra 12 câu cùng đáp án và chuẩn bị container với pg_stat_statements cho Giai đoạn 3.",
  "theory": [
   {
    "tag": "Tổng hợp",
    "title": "Tự đánh giá cuối giai đoạn",
    "body": [
     {
      "tbl": [
       [
        "Chủ đề",
        "Bạn cần làm được"
       ],
       [
        "CTE, đệ quy, LATERAL",
        "Viết truy vấn nhiều bước, duyệt cây"
       ],
       [
        "Window functions",
        "Top-N theo nhóm, lũy kế, tăng trưởng"
       ],
       [
        "UPSERT / MERGE / CSV",
        "Nhập dữ liệu chạy lại được nhiều lần"
       ],
       [
        "JSONB / array / range",
        "Chọn đúng kiểu; dùng EXCLUDE"
       ],
       [
        "Transaction và isolation",
        "Tránh lost update; biết retry"
       ],
       [
        "Locking",
        "FOR UPDATE, SKIP LOCKED, phòng deadlock"
       ],
       [
        "View / matview",
        "Chọn đúng loại, refresh concurrently"
       ],
       [
        "Function / trigger",
        "Viết plpgsql, trigger audit"
       ]
      ]
     },
     {
      "note": "Tự chấm từng chủ đề 1-5. Chủ đề nào dưới 3 điểm, quay lại ngày tương ứng làm lại bài tập trước khi sang Giai đoạn 3.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài kiểm tra 12 câu (90 phút)",
    "body": [
     "Không xem tài liệu. Bốn câu đầu lý thuyết, tám câu sau thực hành. Mỗi câu 1 điểm: từ 10/12 là đạt; 8-9 điểm thì ôn lại phần sai; dưới 8 điểm nên làm lại tuần tương ứng.",
     {
      "ul": [
       "Câu 1. Khác biệt giữa rank() và dense_rank() khi có hạng hòa?",
       "Câu 2. Vì sao window function không dùng được trong WHERE, và cách lách?",
       "Câu 3. Non-repeatable read là gì? Mức cô lập nào ngăn nó và ứng dụng phải làm gì thêm?",
       "Câu 4. Khi nào dùng SKIP LOCKED và khi nào dùng NOWAIT?",
       "Câu 5. Với mỗi lớp, tên lớp và tên học sinh có tổng tiền học phí phát sinh cao nhất (số buổi có mặt x học phí).",
       "Câu 6. UPSERT vào daily_stats cho current_date với 1 buổi, 200000đ; nếu đã có thì cộng dồn; trả về dòng sau khi ghi (rollback).",
       "Câu 7. Truy vấn đệ quy trả về đường dẫn đầy đủ Toán 9 > Chương 2: Hàm số y = ax^2 > Bài 1: Hàm số y = ax^2 cho nút id = 7.",
       "Câu 8. Tìm các cặp buổi học của cùng một gia sư có thời gian chồng lấn, bỏ buổi đã hủy (hiện tại 0 dòng).",
       "Câu 9. Rút 50000 từ ví học sinh 4 chỉ khi đủ, bằng một lệnh duy nhất (rollback).",
       "Câu 10. Tạo materialized view mv_class_revenue (tên lớp, doanh thu = số buổi done x học phí), UNIQUE index trên lop, rồi REFRESH ... CONCURRENTLY.",
       "Câu 11. Trigger AFTER INSERT trên payments ghi một dòng notifications cho học sinh đó với nội dung 'Đã nhận ... đ'; thử trong rollback và đếm thông báo mới của học sinh 1.",
       "Câu 12. Dùng \\df liệt kê function đã tạo trong giai đoạn và xác nhận qua pg_proc rằng chúng nằm trong schema public."
      ]
     }
    ]
   },
   {
    "tag": "Đáp án",
    "title": "Đáp án câu 1-4 (lý thuyết)",
    "body": [
     {
      "ul": [
       "Câu 1: rank để lại khoảng trống sau hạng hòa (1, 2, 2, 4); dense_rank thì liền kề (1, 2, 2, 3).",
       "Câu 2: window chạy sau WHERE/GROUP BY trong thứ tự xử lý. Bọc truy vấn có window trong subquery hoặc CTE rồi lọc ở truy vấn ngoài.",
       "Câu 3: cùng một truy vấn đọc hai lần trong một transaction cho kết quả khác vì có commit chen giữa. REPEATABLE READ (hoặc cao hơn) ngăn; ứng dụng phải retry khi gặp lỗi 40001.",
       "Câu 4: SKIP LOCKED cho hàng đợi công việc (nhiều worker, bỏ dòng bị khóa lấy dòng khác); NOWAIT khi muốn thất bại ngay thay vì chờ."
      ]
     }
    ]
   },
   {
    "tag": "Đáp án",
    "title": "Đáp án câu 5-8 (CTE, UPSERT, đệ quy, chồng lấn)",
    "body": [
     {
      "pre": [
       "-- Câu 5",
       "WITH t AS (",
       "    SELECT se.class_id, a.student_id, count(*) * c.fee_per_session AS tien",
       "    FROM attendance a",
       "    JOIN sessions se ON se.id = a.session_id",
       "    JOIN classes c    ON c.id = se.class_id",
       "    WHERE a.present",
       "    GROUP BY se.class_id, a.student_id, c.fee_per_session",
       "), r AS (",
       "    SELECT t.*, row_number() OVER (PARTITION BY class_id ORDER BY tien DESC, student_id) AS rn",
       "    FROM t",
       ")",
       "SELECT c.name AS lop, s.full_name, r.tien",
       "FROM r JOIN classes c ON c.id = r.class_id JOIN students s ON s.id = r.student_id",
       "WHERE r.rn = 1 ORDER BY c.id;",
       "-- Toán 9 - Nhóm A | Nguyễn Minh Anh | 600000.00",
       "-- Vật lý 11 - Nhóm B | Lê Thu Hà | 500000.00",
       "-- Toán 12 - Luyện thi | Vũ Tuấn Kiệt | 600000.00",
       "-- Tiếng Anh 10 | Trần Gia Bảo | 360000.00"
      ]
     },
     {
      "pre": [
       "-- Câu 6",
       "BEGIN;",
       "INSERT INTO daily_stats (stat_date, sessions_done, revenue)",
       "VALUES (current_date, 1, 200000)",
       "ON CONFLICT (stat_date) DO UPDATE",
       "    SET sessions_done = daily_stats.sessions_done + EXCLUDED.sessions_done,",
       "        revenue       = daily_stats.revenue + EXCLUDED.revenue",
       "RETURNING sessions_done, revenue;",
       "ROLLBACK;",
       "-- 1 | 200000.00"
      ]
     },
     {
      "pre": [
       "-- Câu 7",
       "WITH RECURSIVE up AS (",
       "    SELECT id, parent_id, title, 0 AS bac FROM curriculum WHERE id = 7",
       "  UNION ALL",
       "    SELECT c.id, c.parent_id, c.title, up.bac + 1",
       "    FROM curriculum c JOIN up ON c.id = up.parent_id",
       ")",
       "SELECT string_agg(title, ' > ' ORDER BY bac DESC) AS duong_dan FROM up;",
       "-- Toán 9 > Chương 2: Hàm số y = ax^2 > Bài 1: Hàm số y = ax^2"
      ]
     },
     {
      "pre": [
       "-- Câu 8",
       "SELECT a.id AS buoi_a, b.id AS buoi_b, ca.tutor_id",
       "FROM sessions a",
       "JOIN sessions b ON a.id < b.id AND a.period && b.period",
       "JOIN classes ca ON ca.id = a.class_id",
       "JOIN classes cb ON cb.id = b.class_id AND cb.tutor_id = ca.tutor_id",
       "WHERE a.status <> 'cancelled' AND b.status <> 'cancelled';",
       "-- (0 rows)"
      ]
     }
    ]
   },
   {
    "tag": "Đáp án",
    "title": "Đáp án câu 9-12 (UPDATE an toàn, matview, trigger, pg_proc)",
    "body": [
     {
      "pre": [
       "-- Câu 9",
       "BEGIN;",
       "UPDATE wallets SET balance = balance - 50000",
       "WHERE student_id = 4 AND balance >= 50000",
       "RETURNING balance;",
       "ROLLBACK;",
       "-- 250000.00"
      ]
     },
     {
      "pre": [
       "-- Câu 10",
       "CREATE MATERIALIZED VIEW mv_class_revenue AS",
       "SELECT c.name AS lop, count(*) * c.fee_per_session AS doanh_thu",
       "FROM sessions s JOIN classes c ON c.id = s.class_id",
       "WHERE s.status = 'done'",
       "GROUP BY c.id, c.name, c.fee_per_session;",
       "CREATE UNIQUE INDEX mv_class_revenue_uq ON mv_class_revenue (lop);",
       "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_class_revenue;",
       "SELECT * FROM mv_class_revenue ORDER BY lop;",
       "-- Tiếng Anh 10 360000.00 ; Toán 12 - Luyện thi 600000.00",
       "-- Toán 9 - Nhóm A 600000.00 ; Vật lý 11 - Nhóm B 500000.00"
      ]
     },
     {
      "pre": [
       "-- Câu 11",
       "CREATE FUNCTION trg_payment_notify() RETURNS trigger",
       "LANGUAGE plpgsql AS $$",
       "BEGIN",
       "    INSERT INTO notifications (student_id, message)",
       "    VALUES (NEW.student_id, 'Đã nhận ' || NEW.amount::bigint || ' đ');",
       "    RETURN NULL;",
       "END;",
       "$$;",
       "CREATE TRIGGER payments_notify AFTER INSERT ON payments",
       "    FOR EACH ROW EXECUTE FUNCTION trg_payment_notify();",
       "BEGIN;",
       "INSERT INTO payments (student_id, amount, method) VALUES (1, 100000, 'cash');",
       "SELECT message FROM notifications WHERE student_id = 1 ORDER BY id DESC LIMIT 1;",
       "ROLLBACK;",
       "-- Đã nhận 100000 đ"
      ]
     },
     {
      "pre": [
       "-- Câu 12",
       "SELECT proname, prokind",
       "FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace",
       "WHERE n.nspname = 'public'",
       "ORDER BY proname;",
       "-- gồm fn_balance, fn_class_roster, fn_debt_report, fn_grade_label, fn_sessions_between,",
       "-- fn_total_paid, fn_try_withdraw, fn_wallet_withdraw (prokind f)... và các hàm của extension"
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Chuẩn bị Giai đoạn 3: pg_stat_statements",
    "body": [
     "Giai đoạn 3 (Indexing và Performance) cần extension pg_stat_statements, phải nạp lúc khởi động server, và một bộ dữ liệu lớn hơn (ngày đầu Giai đoạn 3 sẽ tạo ngay trong database này). Với Docker, tạo lại container với tham số -c; dữ liệu giữ nguyên vì nằm trong volume.",
     {
      "pre": [
       "docker exec pg-edutrack pg_dump -U duongpd edutrack > backup_gd2.sql   # sao lưu trước",
       "",
       "docker stop pg-edutrack",
       "docker rm pg-edutrack",
       "docker run -d --name pg-edutrack \\",
       "  -e POSTGRES_USER=duongpd -e POSTGRES_PASSWORD=edutrack123 -e POSTGRES_DB=edutrack \\",
       "  -p 5432:5432 \\",
       "  -v pgdata-edutrack:/var/lib/postgresql/data \\",
       "  postgres:17 \\",
       "  -c shared_preload_libraries=pg_stat_statements \\",
       "  -c pg_stat_statements.track=all",
       "",
       "docker exec -it pg-edutrack psql -U duongpd -d edutrack -c \"SHOW shared_preload_libraries\""
      ],
      "cap": "Kết quả phải là pg_stat_statements"
     },
     {
      "tbl": [
       [
        "Phần của lệnh",
        "Ý nghĩa"
       ],
       [
        "docker rm pg-edutrack",
        "Chỉ xóa container; volume pgdata-edutrack (dữ liệu) vẫn còn"
       ],
       [
        "-v pgdata-edutrack:/var/lib/postgresql/data",
        "Gắn lại đúng volume cũ; tên phải giống Giai đoạn 1, kiểm tra bằng docker volume ls"
       ],
       [
        "postgres:17 -c ...",
        "Mọi tham số sau tên image được truyền cho server postgres"
       ]
      ]
     },
     {
      "note": "Trước khi tạo lại container, sao lưu bằng pg_dump (Giai đoạn 1, ngày 11) để phòng sai tên volume.",
      "kind": "warn"
     },
     "Checklist: đạt ít nhất 10/12 câu; container chạy với shared_preload_libraries=pg_stat_statements; đã sao lưu bằng pg_dump; sẵn sàng vào Giai đoạn 3."
    ]
   }
  ],
  "quiz": [
   [
    "rank() và dense_rank() khác nhau thế nào khi có hạng hòa?",
    "rank để lại khoảng trống (1,2,2,4); dense_rank liền kề (1,2,2,3)",
    [
     "Hai hàm giống hệt nhau",
     "dense_rank để lại khoảng trống",
     "rank không hỗ trợ hạng hòa"
    ],
    "Chọn theo nhu cầu có muốn bỏ số hạng sau hòa hay không."
   ],
   [
    "Làm sao lọc theo kết quả của window function?",
    "Bọc trong subquery hoặc CTE rồi lọc ở truy vấn ngoài",
    [
     "Đặt trực tiếp trong WHERE",
     "Đặt trong GROUP BY",
     "Dùng LIMIT"
    ],
    "Window chạy sau WHERE/GROUP BY."
   ],
   [
    "Non-repeatable read là gì và cách ngăn?",
    "Đọc hai lần cùng truy vấn trong một transaction ra kết quả khác do commit chen giữa; dùng REPEATABLE READ và retry lỗi 40001",
    [
     "Đọc dữ liệu chưa commit",
     "Hai transaction chờ nhau",
     "Mất dữ liệu sau crash"
    ],
    "Đây là hệ quả của READ COMMITTED."
   ],
   [
    "SKIP LOCKED khác NOWAIT ra sao?",
    "SKIP LOCKED bỏ dòng bị khóa để lấy dòng khác (hàng đợi); NOWAIT báo lỗi ngay thay vì chờ",
    [
     "Cả hai chờ vô hạn",
     "NOWAIT bỏ qua dòng bị khóa",
     "Giống nhau"
    ],
    "SKIP LOCKED dành cho nhiều worker."
   ],
   [
    "Cách rút tiền an toàn bằng một lệnh?",
    "UPDATE ... SET balance = balance - n WHERE student_id = x AND balance >= n RETURNING balance",
    [
     "SELECT rồi UPDATE ở ứng dụng",
     "DELETE rồi INSERT",
     "TRUNCATE rồi INSERT"
    ],
    "Kiểm tra điều kiện và trừ tiền nguyên tử trong một lệnh."
   ],
   [
    "REFRESH MATERIALIZED VIEW CONCURRENTLY yêu cầu gì?",
    "Phải có UNIQUE index trên materialized view",
    [
     "Không yêu cầu gì",
     "Phải xóa view trước",
     "Phải tắt autovacuum"
    ],
    "Bù lại không chặn người đang đọc view."
   ],
   [
    "Trước khi tạo lại container PostgreSQL để thêm pg_stat_statements nên làm gì, và dữ liệu có mất không?",
    "Sao lưu bằng pg_dump; dữ liệu không mất vì nằm trong volume gắn lại đúng tên",
    [
     "Không cần làm gì; dữ liệu luôn mất",
     "Xóa volume",
     "Chạy install.sh"
    ],
    "docker rm chỉ xóa container, không xóa volume."
   ],
   [
    "Vì sao pg_stat_statements phải cấu hình bằng shared_preload_libraries?",
    "Phải được nạp lúc server khởi động",
    [
     "Chỉ vì thói quen",
     "Vì nó là extension trả phí",
     "Vì chỉ chạy trên Windows"
    ],
    "Truyền bằng -c sau tên image trong docker run."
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
