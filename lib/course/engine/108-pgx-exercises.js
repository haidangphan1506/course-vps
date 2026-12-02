(function (G) {
'use strict';
/* Chương 9 (nhóm "PostgreSQL: bài tập"): 14 bài tương ứng 14 ngày của tài liệu "PostgreSQL từ Core đến Advanced - Giai đoạn 1: Core"
   (schema EduTrack, container pg-edutrack, database edutrack, user duongpd). Mỗi bài: lý thuyết theo ngày, bài tập tự làm và quiz.
   Lab SQL chưa có: mô phỏng psql chưa chạy được SQL tổng quát, nên học viên tự gõ trong psql thật. Dữ liệu nằm trong DATA (JSON). */
var C = G.COURSE;
var GROUP = 'PostgreSQL: bài tập';
var DATA = [
 {
  "day": 1,
  "short": "Ngày 1: Môi trường, psql",
  "title": "PostgreSQL ngày 1: cài môi trường và làm quen với psql",
  "dek": "Mô hình client-server, dựng PostgreSQL 17 bằng Docker, vào psql, các lệnh meta, múi giờ và kết nối DBeaver.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Client-server và các cấp tổ chức",
    "body": [
     "PostgreSQL là một server chạy nền, lắng nghe ở cổng 5432. psql, DBeaver hay ứng dụng NestJS đều là client kết nối vào server bằng giao thức mạng, nên chạy server trong Docker hay trên VPS không đổi cách viết SQL.",
     {
      "tbl": [
       [
        "Cấp",
        "Là gì",
        "Ví dụ"
       ],
       [
        "Cluster (instance)",
        "Một tiến trình PostgreSQL cùng thư mục dữ liệu",
        "Container pg-edutrack"
       ],
       [
        "Database",
        "Vùng dữ liệu độc lập; một kết nối chỉ làm việc với 1 database",
        "edutrack"
       ],
       [
        "Schema",
        "Không gian tên trong database, mặc định là public",
        "public"
       ],
       [
        "Table",
        "Bảng gồm cột và dòng",
        "students, classes..."
       ]
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Dựng PostgreSQL 17 bằng docker run",
    "body": [
     "Môi trường dùng xuyên suốt: image postgres:17, container pg-edutrack, volume pgdata-edutrack, database edutrack, user duongpd, múi giờ Asia/Ho_Chi_Minh.",
     {
      "pre": [
       "docker run -d --name pg-edutrack \\",
       "  -e POSTGRES_USER=duongpd \\",
       "  -e POSTGRES_PASSWORD=edutrack123 \\",
       "  -e POSTGRES_DB=edutrack \\",
       "  -e TZ=Asia/Ho_Chi_Minh \\",
       "  -p 5432:5432 \\",
       "  -v pgdata-edutrack:/var/lib/postgresql/data \\",
       "  postgres:17"
      ],
      "cap": "Lệnh chính của cả giai đoạn"
     },
     {
      "note": "POSTGRES_PASSWORD chỉ có tác dụng ở lần đầu tạo volume. Lần chạy đầu log in \"ready to accept connections\" hai lần; kết nối giữa hai lần sẽ gặp \"the database system is starting up\", chờ vài giây rồi thử lại.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Vào psql và các lệnh meta",
    "body": [
     "psql chạy ngay trong container, không cần cài thêm. Lệnh bắt đầu bằng dấu gạch chéo là lệnh của psql, không phải SQL, và không cần dấu chấm phẩy.",
     {
      "pre": [
       "docker exec -it pg-edutrack psql -U duongpd -d edutrack"
      ],
      "cap": "-it: giữ đầu vào tương tác và cấp terminal"
     },
     {
      "tbl": [
       [
        "Lệnh",
        "Chức năng"
       ],
       [
        "\\l",
        "Liệt kê database"
       ],
       [
        "\\c tên_db",
        "Kết nối sang database khác (hoặc kết nối lại)"
       ],
       [
        "\\dt",
        "Liệt kê bảng trong schema hiện tại"
       ],
       [
        "\\d tên_bảng",
        "Cấu trúc bảng: cột, kiểu, ràng buộc, index"
       ],
       [
        "\\x",
        "Bật/tắt hiển thị dọc"
       ],
       [
        "\\timing",
        "In thời gian chạy từng câu lệnh"
       ],
       [
        "\\i file",
        "Chạy file SQL"
       ],
       [
        "\\conninfo",
        "Thông tin kết nối hiện tại"
       ],
       [
        "\\q",
        "Thoát psql"
       ]
      ]
     },
     {
      "note": "Dấu nhắc edutrack=# nghĩa là bạn là superuser (user thường là >). Dấu nhắc edutrack-# nghĩa là psql đang chờ bạn gõ tiếp vì câu lệnh chưa kết thúc bằng dấu chấm phẩy.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cấu hình",
    "title": "Múi giờ, SQL đầu tiên và DBeaver",
    "body": [
     {
      "pre": [
       "SELECT current_database(), current_user;",
       "SELECT 1 + 1 AS ket_qua, 'xin chào' AS loi_chao;",
       "ALTER DATABASE edutrack SET timezone TO 'Asia/Ho_Chi_Minh';",
       "\\c edutrack",
       "SHOW timezone;"
      ],
      "cap": "Cài đặt múi giờ chỉ áp dụng cho kết nối mới"
     },
     "DBeaver kết nối bằng: PostgreSQL, host localhost, cổng 5432, database edutrack, user duongpd, mật khẩu edutrack123. Chuỗi dùng nháy đơn; nháy kép dành cho tên cột và bảng.",
     {
      "note": "Nếu SHOW timezone trả UTC thì bạn chưa kết nối lại: gõ \\c edutrack hoặc thoát rồi vào lại psql.",
      "kind": "tip"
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
       "Dừng bằng docker stop pg-edutrack, chạy lại bằng docker start pg-edutrack, rồi xác nhận múi giờ vẫn là Asia/Ho_Chi_Minh.",
       "Dùng \\l để nhận ra 3 database có sẵn ngoài edutrack: postgres, template0, template1.",
       "Bật \\timing, rồi chạy SELECT 1; và ghi lại thời gian thực thi.",
       "Tính 7 / 2, 7.0 / 2 và 7 % 2 trong một câu SELECT, giải thích vì sao kết quả đầu là 3."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "docker ps thấy pg-edutrack trạng thái Up.",
       "Vào được psql và thoát bằng \\q.",
       "DBeaver kết nối thành công và chạy được SELECT 1;.",
       "SHOW timezone; trả về Asia/Ho_Chi_Minh.",
       "Thuộc lòng 6 lệnh meta: \\l, \\c, \\dt, \\d, \\x, \\q."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Biến POSTGRES_PASSWORD của image postgres có hiệu lực khi nào?",
    "Chỉ ở lần đầu khởi tạo volume dữ liệu rỗng",
    [
     "Mỗi lần container khởi động",
     "Mỗi lần chạy psql",
     "Chỉ khi dùng docker compose"
    ],
    "Muốn đặt lại từ đầu phải xoá container và volume: docker rm -f pg-edutrack && docker volume rm pgdata-edutrack."
   ],
   [
    "Dấu nhắc edutrack-# (thay vì edutrack=#) cho biết điều gì?",
    "psql đang chờ bạn gõ tiếp vì câu lệnh chưa kết thúc bằng dấu chấm phẩy",
    [
     "Bạn đã mất kết nối",
     "Bạn đang là user thường",
     "Database edutrack không tồn tại"
    ],
    "Gõ ; rồi Enter, hoặc \\r để hủy câu đang gõ."
   ],
   [
    "Lệnh meta nào xem cấu trúc một bảng (cột, kiểu, ràng buộc, index)?",
    "\\d tên_bảng",
    [
     "\\dt",
     "\\l",
     "\\du"
    ],
    "\\dt chỉ liệt kê bảng, \\l liệt kê database, \\du liệt kê role."
   ],
   [
    "Vì sao dùng docker exec -i (không có -t) khi chạy file SQL bằng dấu <?",
    "Vì dữ liệu được đẩy vào bằng chuyển hướng, không cần terminal tương tác",
    [
     "Vì -t làm psql chạy chậm",
     "Vì -i bị cấm trong Fish",
     "Vì -t chỉ dùng với docker compose"
    ],
    "Cần -t chỉ khi bạn gõ lệnh tương tác."
   ],
   [
    "Sau ALTER DATABASE edutrack SET timezone ..., vì sao SHOW timezone vẫn trả UTC?",
    "Cài đặt chỉ áp dụng cho kết nối mới; cần \\c edutrack hoặc vào lại psql",
    [
     "Vì phải khởi động lại máy",
     "Vì ALTER DATABASE không đổi được múi giờ",
     "Vì cần quyền root"
    ],
    "Kết nối lại là đủ."
   ],
   [
    "Thứ tự các cấp tổ chức từ lớn đến nhỏ là gì?",
    "Cluster, database, schema, table",
    [
     "Database, cluster, table, schema",
     "Schema, database, cluster, table",
     "Table, schema, database, cluster"
    ],
    "Cluster chứa nhiều database; mỗi database chứa nhiều schema; schema chứa bảng."
   ]
  ]
 },
 {
  "day": 2,
  "short": "Ngày 2: Kiểu dữ liệu, CREATE TABLE",
  "title": "PostgreSQL ngày 2: kiểu dữ liệu và CREATE TABLE",
  "dek": "Chọn kiểu cho số, tiền, chuỗi, ngày giờ; khóa chính tự tăng bằng IDENTITY; 6 bảng của EduTrack và quy tắc đặt tên.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Các kiểu dữ liệu thường dùng",
    "body": [
     {
      "tbl": [
       [
        "Nhóm",
        "Kiểu",
        "Dùng khi"
       ],
       [
        "Số nguyên",
        "smallint, integer, bigint",
        "Đếm, id. integer tới khoảng 2,1 tỷ; bảng rất lớn dùng bigint"
       ],
       [
        "Thập phân chính xác",
        "numeric(p, s)",
        "Tiền, học phí"
       ],
       [
        "Thập phân gần đúng",
        "real, double precision",
        "Đo đạc khoa học, không dùng cho tiền"
       ],
       [
        "Chuỗi",
        "text, varchar(n)",
        "text và varchar nhanh như nhau; varchar(n) chỉ để giới hạn độ dài"
       ],
       [
        "Logic",
        "boolean",
        "true / false / NULL"
       ],
       [
        "Ngày giờ",
        "date, time, timestamp, timestamptz, interval",
        "date cho ngày sinh; timestamptz cho thời điểm xảy ra sự kiện"
       ],
       [
        "Khác",
        "uuid, jsonb, array",
        "Id khó đoán, dữ liệu linh hoạt (Giai đoạn 2)"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "Vì sao tiền dùng numeric, và date khác timestamptz",
    "body": [
     {
      "pre": [
       "SELECT 0.1::double precision + 0.2::double precision AS float_sum,",
       "       0.1::numeric + 0.2::numeric AS numeric_sum;",
       "-- float_sum = 0.30000000000000004, numeric_sum = 0.3"
      ],
      "cap": "Số thực nhị phân không biểu diễn chính xác 0,1 và 0,2"
     },
     "timestamptz lưu một thời điểm tuyệt đối (UTC) và hiển thị theo múi giờ của phiên làm việc. Quy tắc gọn: sự kiện xảy ra tại một thời điểm (thanh toán, tạo bản ghi) dùng timestamptz; một ngày lịch thuần túy (ngày sinh, ngày học) dùng date. Tránh timestamp không có múi giờ.",
     {
      "note": "length đếm ký tự, octet_length đếm byte. length('Nguyễn') là 6 còn octet_length là 8, vì chữ ễ chiếm 3 byte trong UTF-8.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "CREATE TABLE với khóa chính IDENTITY",
    "body": [
     "Khóa chính tự tăng theo chuẩn SQL: integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY. ALWAYS cấm bạn tự chèn giá trị cho cột này, an toàn hơn serial cũ. Hôm nay tạo bảng ở dạng bản nháp, chưa có ràng buộc, để Ngày 8 và Ngày 9 thấy vì sao cần chúng.",
     {
      "pre": [
       "CREATE TABLE tutors (",
       "  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,",
       "  full_name varchar(100),",
       "  email varchar(120),",
       "  phone varchar(15),",
       "  created_at timestamptz DEFAULT now()",
       ");",
       "",
       "CREATE TABLE enrollments (",
       "  student_id integer,",
       "  class_id integer,",
       "  enrolled_at date,",
       "  PRIMARY KEY (student_id, class_id)",
       ");"
      ],
      "cap": "enrollments dùng khóa chính tổng hợp (composite key) gồm hai cột"
     },
     "EduTrack gồm 6 bảng: tutors, students, classes, enrollments, sessions, payments. Kiểm tra bằng \\dt và \\d students."
    ]
   },
   {
    "tag": "Quy ước",
    "title": "Quy tắc đặt tên và các lỗi thường gặp",
    "body": [
     {
      "ul": [
       "Dùng snake_case, chữ thường, không dấu: student_code.",
       "Tên bảng số nhiều (students); khóa ngoại dạng <bảng_số_ít>_id (tutor_id).",
       "Đặt tên có chữ hoa trong nháy kép thì từ đó phải luôn viết đúng nháy kép và chữ hoa: nguồn lỗi kinh điển.",
       "Tránh trùng từ khóa SQL (user, order, group): vì vậy dùng tutors, sessions."
      ]
     },
     {
      "tbl": [
       [
        "Thông báo",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "relation \"students\" already exists",
        "Đã tạo bảng đó rồi",
        "DROP TABLE hoặc CREATE TABLE IF NOT EXISTS"
       ],
       [
        "syntax error at or near \")\"",
        "Dư dấu phẩy ở cột cuối",
        "Xóa dấu phẩy thừa"
       ],
       [
        "type \"string\" does not exist",
        "Dùng tên kiểu của ngôn ngữ khác",
        "Dùng text hoặc varchar(n)"
       ],
       [
        "Dấu nhắc thành edutrack-#",
        "Quên dấu ; cuối câu",
        "Gõ ; rồi Enter"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 2)",
    "body": [
     "Làm trong psql:",
     {
      "ul": [
       "Dùng \\d sessions xem cấu trúc bảng sessions và cho biết cột nào có kiểu time.",
       "Truy vấn information_schema.columns để liệt kê tên cột, kiểu dữ liệu và cho phép NULL của bảng payments theo thứ tự cột.",
       "Tính 10 / 3, 10 / 3.0, 10::numeric / 3, 10 % 3 trong một câu SELECT và giải thích khác biệt.",
       "Viết câu SELECT tính số ngày từ 2026-11-30 tới 2027-01-10 (gợi ý: trừ hai giá trị date)."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "\\dt hiển thị đủ 6 bảng.",
       "Giải thích được vì sao tiền dùng numeric mà không dùng float.",
       "Phân biệt được date, timestamp, timestamptz.",
       "Đã lưu file sql/day02_create_tables.sql."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao tiền nên dùng numeric(12,2) thay vì float?",
    "numeric lưu chính xác số thập phân; float gây sai số như 0.1 + 0.2 = 0.30000000000000004",
    [
     "float tốn nhiều bộ nhớ hơn",
     "PostgreSQL không có kiểu float",
     "numeric chạy nhanh hơn float trong mọi trường hợp"
    ],
    "Sai số nhỏ cộng dồn sẽ làm tổng tiền lệch từng đồng."
   ],
   [
    "Ngày sinh của học sinh nên lưu bằng kiểu nào?",
    "date",
    [
     "timestamptz",
     "text",
     "time"
    ],
    "Một ngày lịch thuần túy dùng date; thời điểm xảy ra sự kiện mới dùng timestamptz."
   ],
   [
    "GENERATED ALWAYS AS IDENTITY khác gì tự gán id?",
    "PostgreSQL tự sinh số tăng dần và từ chối INSERT có giá trị id tự gán (trừ khi dùng OVERRIDING SYSTEM VALUE)",
    [
     "Cho phép tự gán id tùy ý",
     "Chỉ chạy được với kiểu text",
     "Bắt buộc phải có ràng buộc UNIQUE thêm"
    ],
    "Thông báo lỗi: cannot insert a non-DEFAULT value into column \"id\"."
   ],
   [
    "Vì sao length('Nguyễn') là 6 còn octet_length là 8?",
    "length đếm ký tự, octet_length đếm byte; chữ ễ chiếm 3 byte trong UTF-8",
    [
     "Hai hàm giống nhau",
     "PostgreSQL lưu mỗi ký tự 2 byte",
     "octet_length đếm cả khoảng trắng"
    ],
    "PostgreSQL lưu chuỗi bằng UTF-8 nên tiếng Việt có dấu không có vấn đề."
   ],
   [
    "Khóa chính tổng hợp (student_id, class_id) của enrollments bảo đảm điều gì?",
    "Một học sinh đăng ký một lớp đúng một lần, nhưng có thể học nhiều lớp",
    [
     "Mỗi học sinh chỉ học được một lớp",
     "Mỗi lớp chỉ có một học sinh",
     "Hai cột luôn có cùng giá trị"
    ],
    "Đây là mô hình nhiều-nhiều qua bảng trung gian."
   ],
   [
    "Quy tắc đặt tên nào đúng?",
    "snake_case chữ thường không dấu, bảng số nhiều, khóa ngoại dạng <bảng_số_ít>_id",
    [
     "Viết hoa mỗi từ và đặt trong nháy kép",
     "Đặt bảng người dùng là user cho ngắn",
     "Tên bảng số ít và có dấu tiếng Việt"
    ],
    "Tên viết hoa trong nháy kép buộc phải viết y hệt về sau; user là từ khóa SQL."
   ]
  ]
 },
 {
  "day": 3,
  "short": "Ngày 3: INSERT, UPDATE, DELETE",
  "title": "PostgreSQL ngày 3: INSERT, UPDATE, DELETE và RETURNING",
  "dek": "Thêm dữ liệu một và nhiều dòng, sửa xóa có điều kiện, RETURNING, và BEGIN ... ROLLBACK làm lưới an toàn.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "INSERT và RETURNING",
    "body": [
     {
      "pre": [
       "INSERT INTO tutors (full_name, email, phone)",
       "VALUES ('Phan Đăng Dương', 'duongpd@haiphan.org', '0901234567')",
       "RETURNING id, full_name;"
      ],
      "cap": "RETURNING trả về dòng vừa thêm, biết ngay id được sinh"
     },
     {
      "ul": [
       "Luôn liệt kê tên cột: thêm cột mới sau này thì câu lệnh cũ vẫn chạy đúng. Bỏ qua id và created_at vì đã có giá trị tự sinh.",
       "Chèn nhiều dòng trong một lệnh nhanh và an toàn hơn nhiều lệnh rời: hoặc cả 9 dòng vào, hoặc không dòng nào.",
       "NULL nghĩa là \"không có giá trị\" (học sinh HS2026007 chưa có số phụ huynh).",
       "Dữ liệu mẫu EduTrack: 2 tutors, 9 students, 5 classes, 9 enrollments, 12 sessions, 8 payments."
      ]
     },
     {
      "note": "Cột GENERATED ALWAYS không cho tự gán: INSERT có id sẽ báo lỗi cùng HINT dùng OVERRIDING SYSTEM VALUE, chỉ nên dùng khi import dữ liệu cũ.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "UPDATE và DELETE: phần quan trọng nhất là WHERE",
    "body": [
     {
      "pre": [
       "UPDATE students SET parent_phone = '0912345607'",
       "WHERE student_code = 'HS2026007'",
       "RETURNING id, full_name, parent_phone;",
       "",
       "UPDATE classes SET fee_per_session = fee_per_session + 20000 WHERE id = 5;",
       "",
       "DELETE FROM students WHERE student_code = 'HS2026TEST' RETURNING id, full_name;"
      ],
      "cap": "Vế phải của SET dùng được giá trị hiện tại của chính dòng đó"
     },
     {
      "note": "UPDATE và DELETE không có WHERE tác động lên toàn bộ bảng và PostgreSQL không hỏi lại. Thói quen an toàn: viết WHERE trước, hoặc chạy SELECT cùng điều kiện để xem trước các dòng sẽ bị ảnh hưởng.",
      "kind": "warn"
     },
     "Sau khi xóa dòng có id 10, học sinh mới tiếp theo nhận id 11: identity không dùng lại số đã cấp, đừng cố lấp lỗ hổng."
    ]
   },
   {
    "tag": "An toàn",
    "title": "BEGIN ... ROLLBACK và TRUNCATE",
    "body": [
     {
      "pre": [
       "BEGIN;",
       "UPDATE classes SET fee_per_session = 0;   -- quên WHERE",
       "SELECT id, name, fee_per_session FROM classes ORDER BY id;",
       "ROLLBACK;                                  -- mọi thay đổi bị hủy"
      ],
      "cap": "Thử lệnh nguy hiểm trong transaction rồi hủy"
     },
     {
      "tbl": [
       [
        "",
        "DELETE (không WHERE)",
        "TRUNCATE"
       ],
       [
        "Tốc độ",
        "Chậm với bảng lớn, xóa từng dòng",
        "Rất nhanh, bỏ nguyên dữ liệu"
       ],
       [
        "Điều kiện WHERE",
        "Có",
        "Không"
       ],
       [
        "Đặt lại bộ đếm identity",
        "Không",
        "Có nếu thêm RESTART IDENTITY"
       ]
      ]
     },
     "Transaction học sâu ở Giai đoạn 2. Hiện chỉ cần nhớ: trước UPDATE/DELETE có rủi ro, gõ BEGIN;, kiểm tra kết quả, rồi COMMIT; hoặc ROLLBACK;."
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 3)",
    "body": [
     "Chạy trong BEGIN/ROLLBACK để không làm đổi dữ liệu mẫu:",
     {
      "ul": [
       "Thêm học sinh 'Mai Thanh Tâm', lớp 10, trạng thái 'active' rồi dùng RETURNING để xem id được cấp.",
       "Chuyển học sinh HS2026005 từ 'paused' sang 'active', kiểm tra bằng RETURNING.",
       "Giảm học phí tất cả lớp môn math đi 10%, hiển thị kết quả bằng RETURNING.",
       "Xóa các buổi học bị hủy (status = 'cancelled') và xem buổi nào bị xóa."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Đã nạp đủ dữ liệu mẫu (2/9/5/9/12/8 dòng).",
       "Luôn liệt kê tên cột khi INSERT.",
       "Hiểu RETURNING và biết dùng khi INSERT/UPDATE/DELETE.",
       "Biết dùng BEGIN / ROLLBACK để thử lệnh nguy hiểm.",
       "Đã lưu sql/day03_seed_and_dml.sql."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao luôn liệt kê tên cột khi INSERT?",
    "Thêm cột mới sau này không làm câu lệnh cũ chạy sai",
    [
     "Để INSERT chạy nhanh hơn",
     "Vì PostgreSQL bắt buộc",
     "Để tránh phải dùng RETURNING"
    ],
    "Không liệt kê thì câu lệnh phụ thuộc thứ tự cột của bảng."
   ],
   [
    "RETURNING dùng để làm gì?",
    "Nhận lại các cột của dòng vừa thêm, sửa hoặc xóa mà không cần SELECT lại",
    [
     "Hủy câu lệnh vừa chạy",
     "Đưa dữ liệu trở lại bảng sau khi xóa",
     "Trả về số dòng của toàn bộ bảng"
    ],
    "ORM như Drizzle gọi .returning() chính là RETURNING này."
   ],
   [
    "UPDATE classes SET fee_per_session = 0; (không WHERE) làm gì?",
    "Sửa toàn bộ dòng của bảng và PostgreSQL không hỏi lại",
    [
     "Không làm gì vì thiếu WHERE",
     "Chỉ sửa dòng đầu tiên",
     "Báo lỗi cú pháp"
    ],
    "Đây là lỗi thường gặp nhất, nên thử trong BEGIN ... ROLLBACK."
   ],
   [
    "Cách an toàn để thử một UPDATE có thể sai là gì?",
    "BEGIN; chạy lệnh; kiểm tra bằng SELECT hoặc RETURNING; ROLLBACK;",
    [
     "Chạy thẳng rồi khôi phục sau",
     "Thêm LIMIT vào UPDATE",
     "Tắt psql trước khi chạy"
    ],
    "ROLLBACK hủy mọi thay đổi kể từ BEGIN; COMMIT thì xác nhận lưu."
   ],
   [
    "Xóa dòng có id = 10, học sinh mới tiếp theo nhận id nào?",
    "11, vì identity không dùng lại số đã cấp",
    [
     "10",
     "9",
     "Một số ngẫu nhiên"
    ],
    "Đó là hành vi bình thường của identity."
   ],
   [
    "TRUNCATE khác DELETE (không WHERE) ở điểm nào?",
    "TRUNCATE rất nhanh, không có WHERE, và có thể đặt lại identity bằng RESTART IDENTITY",
    [
     "TRUNCATE chậm hơn nhưng an toàn hơn",
     "TRUNCATE có WHERE còn DELETE thì không",
     "Hai lệnh giống hệt nhau"
    ],
    "DELETE xóa từng dòng và không đặt lại bộ đếm identity."
   ]
  ]
 },
 {
  "day": 4,
  "short": "Ngày 4: SELECT, WHERE, ORDER BY",
  "title": "PostgreSQL ngày 4: SELECT, WHERE, ORDER BY, LIMIT",
  "dek": "Chọn cột, lọc bằng WHERE, NULL và logic ba giá trị, sắp xếp và phân trang, COALESCE, CASE và thứ tự xử lý của SELECT.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "SELECT và WHERE",
    "body": [
     "SELECT * hợp để khám phá dữ liệu; trong code ứng dụng nên liệt kê cột cần dùng. Không có ORDER BY thì thứ tự dòng không được đảm bảo.",
     {
      "tbl": [
       [
        "Toán tử",
        "Ý nghĩa",
        "Ví dụ"
       ],
       [
        "=, <>, !=",
        "Bằng, khác",
        "status <> 'active'"
       ],
       [
        "<, <=, >, >=",
        "So sánh",
        "grade >= 11"
       ],
       [
        "AND, OR, NOT",
        "Kết hợp điều kiện",
        "grade = 9 AND status = 'active'"
       ],
       [
        "IN (...)",
        "Thuộc danh sách",
        "grade IN (9, 12)"
       ],
       [
        "BETWEEN a AND b",
        "Trong khoảng, gồm cả hai đầu",
        "grade BETWEEN 9 AND 10"
       ],
       [
        "LIKE / ILIKE",
        "Khớp mẫu (% = bất kỳ, _ = một ký tự)",
        "school LIKE '%Kim%'"
       ],
       [
        "IS NULL",
        "Kiểm tra rỗng",
        "topic IS NULL"
       ]
      ]
     },
     {
      "note": "AND ưu tiên cao hơn OR: a OR b AND c hiểu là a OR (b AND c). Khi trộn cả hai, luôn dùng ngoặc. ILIKE chỉ bỏ phân biệt hoa thường, không bỏ dấu tiếng Việt: '%lien%' không khớp 'liên'.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "NULL và logic ba giá trị",
    "body": [
     "NULL nghĩa là không biết, không phải 0 hay chuỗi rỗng. Mọi phép so sánh với NULL đều cho kết quả NULL chứ không phải true.",
     {
      "pre": [
       "SELECT NULL = NULL AS bang_nhau,      -- (null)",
       "       NULL IS NULL AS la_null,       -- t",
       "       NULL AND false AS null_and_false, -- f",
       "       NULL OR true AS null_or_true;  -- t",
       "",
       "SELECT id, topic FROM sessions WHERE topic IS NULL;"
      ],
      "cap": "WHERE topic = NULL không bao giờ trả dòng nào"
     },
     "Để psql hiển thị NULL rõ ràng, tạo file psqlrc với dòng \\pset null '(null)' rồi docker cp vào container thành /root/.psqlrc."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "ORDER BY, LIMIT, OFFSET, DISTINCT",
    "body": [
     {
      "pre": [
       "SELECT full_name, grade, birth_date FROM students",
       "ORDER BY grade DESC, birth_date ASC;",
       "",
       "SELECT id, full_name FROM students ORDER BY id LIMIT 3 OFFSET 3;  -- dòng 4, 5, 6",
       "SELECT DISTINCT grade FROM students ORDER BY grade;"
      ],
      "cap": "ASC là mặc định, DESC là giảm dần"
     },
     {
      "note": "Phân trang bằng OFFSET càng về trang sau càng chậm vì vẫn phải đọc và bỏ qua các dòng trước. Bảng lớn dùng keyset pagination (WHERE id > id_cuối ORDER BY id LIMIT n), học ở Giai đoạn 3.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Biểu thức, COALESCE, CASE và thứ tự xử lý",
    "body": [
     {
      "pre": [
       "SELECT student_code || ' - ' || full_name AS nhan FROM students WHERE grade = 9;",
       "SELECT id, COALESCE(topic, '(chưa có chủ đề)') AS chu_de FROM sessions;",
       "SELECT full_name, CASE WHEN grade <= 9 THEN 'THCS' ELSE 'THPT' END AS cap_hoc FROM students;",
       "SELECT full_name, EXTRACT(year FROM birth_date) AS nam_sinh FROM students;"
      ],
      "cap": "COALESCE trả về giá trị đầu tiên không NULL"
     },
     {
      "tbl": [
       [
        "Bước",
        "Mệnh đề",
        "Việc làm"
       ],
       [
        "1",
        "FROM / JOIN",
        "Xác định nguồn dữ liệu"
       ],
       [
        "2",
        "WHERE",
        "Lọc dòng (chưa có alias của SELECT)"
       ],
       [
        "3",
        "GROUP BY",
        "Gom nhóm"
       ],
       [
        "4",
        "HAVING",
        "Lọc nhóm"
       ],
       [
        "5",
        "SELECT",
        "Tính biểu thức, đặt alias"
       ],
       [
        "6",
        "DISTINCT",
        "Loại trùng"
       ],
       [
        "7",
        "ORDER BY",
        "Sắp xếp (dùng được alias)"
       ],
       [
        "8",
        "LIMIT / OFFSET",
        "Cắt kết quả"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 4)",
    "body": [
     "Viết trong psql:",
     {
      "ul": [
       "Liệt kê học sinh khối 10 hoặc 11 đang active, sắp xếp theo id.",
       "Tìm học sinh có tên chứa chữ \"Anh\" (không phân biệt hoa thường).",
       "Liệt kê 3 học sinh nhỏ tuổi nhất (sinh gần đây nhất).",
       "Với mỗi lớp, hiển thị tên lớp và học phí 12 buổi; thêm cột muc_phi là 'cao' nếu học phí/buổi >= 250000, ngược lại 'thuong'.",
       "Liệt kê các buổi học trong khoảng 2026-11-03 đến 2026-11-10 (gồm cả hai đầu)."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Phân biệt LIKE và ILIKE, biết % và _.",
       "Giải thích được vì sao = NULL không hoạt động.",
       "Biết BETWEEN gồm cả hai đầu.",
       "Luôn có ORDER BY khi cần thứ tự ổn định.",
       "Thuộc thứ tự xử lý FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao WHERE ghi_chu = NULL không trả về dòng nào?",
    "NULL không bằng giá trị nào, kể cả NULL, nên điều kiện không bao giờ đúng",
    [
     "NULL được coi là chuỗi rỗng",
     "psql không hỗ trợ NULL trong WHERE",
     "Cột ghi_chu không được chứa NULL"
    ],
    "Dùng ghi_chu IS NULL."
   ],
   [
    "Điều kiện a OR b AND c được PostgreSQL hiểu thế nào?",
    "a OR (b AND c), vì AND ưu tiên cao hơn OR",
    [
     "(a OR b) AND c",
     "Xử lý từ trái sang phải",
     "Báo lỗi cú pháp"
    ],
    "Khi trộn AND và OR, luôn dùng ngoặc cho rõ ý."
   ],
   [
    "ILIKE '%lien%' có khớp chuỗi 'THPT Kim Liên' không?",
    "Không: ILIKE bỏ phân biệt hoa thường nhưng không bỏ dấu tiếng Việt",
    [
     "Có, vì ILIKE bỏ cả dấu",
     "Có, vì chữ L viết hoa",
     "Báo lỗi vì có ký tự tiếng Việt"
    ],
    "Muốn bỏ dấu cần extension unaccent (Giai đoạn 3)."
   ],
   [
    "COALESCE(topic, '(chưa có chủ đề)') làm gì?",
    "Trả giá trị đầu tiên không NULL; ở đây thay NULL bằng chuỗi mặc định",
    [
     "Xóa các dòng có topic NULL",
     "Nối hai chuỗi lại với nhau",
     "Đổi topic thành NULL"
    ],
    "Cách chuẩn để thay NULL bằng giá trị mặc định khi hiển thị."
   ],
   [
    "Vì sao không dùng alias của SELECT trong WHERE?",
    "WHERE được xử lý trước SELECT nên chưa biết alias",
    [
     "Alias chỉ dùng được với số",
     "PostgreSQL cấm alias tiếng Việt",
     "Vì alias làm WHERE chạy chậm"
    ],
    "ORDER BY chạy sau SELECT nên dùng được alias."
   ],
   [
    "Muốn lấy trang 3, mỗi trang 10 dòng, viết mệnh đề nào?",
    "LIMIT 10 OFFSET 20",
    [
     "LIMIT 30",
     "LIMIT 10 OFFSET 30",
     "OFFSET 3 LIMIT 10"
    ],
    "Bỏ qua 2 trang (20 dòng) rồi lấy 10 dòng."
   ]
  ]
 },
 {
  "day": 5,
  "short": "Ngày 5: Hàm tổng hợp, GROUP BY",
  "title": "PostgreSQL ngày 5: hàm tổng hợp, GROUP BY và HAVING",
  "dek": "count, sum, avg, min, max và cách chúng xử lý NULL; GROUP BY, HAVING, date_trunc, FILTER, string_agg.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Hàm tổng hợp và NULL",
    "body": [
     {
      "pre": [
       "SELECT count(*) AS so_buoi, count(topic) AS co_chu_de FROM sessions;  -- 12 và 10",
       "SELECT sum(amount), round(avg(amount), 0), min(amount), max(amount) FROM payments;"
      ],
      "cap": "count(*) đếm số dòng; count(cột) chỉ đếm giá trị khác NULL"
     },
     {
      "tbl": [
       [
        "Hàm",
        "Ý nghĩa",
        "Với NULL"
       ],
       [
        "count(*)",
        "Số dòng",
        "Đếm cả dòng có NULL"
       ],
       [
        "count(cột)",
        "Số giá trị khác NULL",
        "Bỏ qua NULL"
       ],
       [
        "sum, avg",
        "Tổng, trung bình",
        "Bỏ qua NULL; toàn NULL thì trả NULL"
       ],
       [
        "min, max",
        "Nhỏ nhất, lớn nhất",
        "Bỏ qua NULL"
       ]
      ]
     },
     {
      "note": "avg bỏ qua NULL nên có thể khác kỳ vọng. Muốn coi NULL là 0 phải viết rõ avg(COALESCE(cột, 0)).",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "GROUP BY: quy tắc vàng",
    "body": [
     {
      "pre": [
       "SELECT grade, count(*) AS so_hs FROM students GROUP BY grade ORDER BY grade;",
       "SELECT method, count(*) AS so_lan, sum(amount) AS tong_tien FROM payments GROUP BY method;"
      ],
      "cap": "Chia các dòng thành nhóm rồi chạy hàm tổng hợp trong từng nhóm"
     },
     {
      "note": "Mọi cột trong SELECT phải hoặc nằm trong GROUP BY, hoặc nằm trong một hàm tổng hợp. Vi phạm sẽ gặp lỗi: column \"students.full_name\" must appear in the GROUP BY clause or be used in an aggregate function.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "WHERE hay HAVING?",
    "body": [
     {
      "tbl": [
       [
        "",
        "WHERE",
        "HAVING"
       ],
       [
        "Lọc cái gì",
        "Từng dòng, trước khi gom nhóm",
        "Cả nhóm, sau khi gom nhóm"
       ],
       [
        "Dùng hàm tổng hợp",
        "Không được",
        "Được"
       ],
       [
        "Ví dụ",
        "WHERE status = 'done'",
        "HAVING count(*) > 2"
       ]
      ]
     },
     {
      "pre": [
       "SELECT student_id, sum(amount) AS tong_da_dong FROM payments",
       "GROUP BY student_id HAVING sum(amount) >= 1000000 ORDER BY student_id;"
      ],
      "cap": "Chỉ giữ học sinh đã đóng từ 1.000.000đ"
     },
     "Điều kiện nào lọc được bằng WHERE thì để ở WHERE, vì lọc sớm thì ít dòng phải gom nhóm hơn."
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Theo thời gian, FILTER, string_agg",
    "body": [
     {
      "pre": [
       "SELECT date_trunc('month', paid_at) AS thang, count(*), sum(amount) FROM payments GROUP BY 1 ORDER BY 1;",
       "SELECT to_char(paid_at, 'YYYY-MM') AS thang, sum(amount) FROM payments GROUP BY 1 ORDER BY 1;",
       "",
       "SELECT count(*) AS tong, count(*) FILTER (WHERE status = 'done') AS da_day,",
       "       count(*) FILTER (WHERE status = 'cancelled') AS da_huy FROM sessions;",
       "",
       "SELECT class_id, string_agg(to_char(session_date, 'DD/MM'), ', ' ORDER BY session_date) FROM sessions GROUP BY class_id;"
      ],
      "cap": "date_trunc cắt thời điểm về đầu kỳ; FILTER gắn điều kiện riêng cho từng hàm"
     },
     "count(DISTINCT student_id) đếm số học sinh khác nhau đã đóng tiền. GROUP BY 1 nghĩa là nhóm theo cột thứ nhất trong SELECT: gọn nhưng dễ sai khi đổi thứ tự cột."
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 5)",
    "body": [
     "Viết trong psql:",
     {
      "ul": [
       "Đếm số học sinh theo từng trường, chỉ hiện trường có từ 2 học sinh trở lên, sắp xếp theo số học sinh giảm dần rồi theo trường.",
       "Tính tổng tiền đã thu theo từng học sinh, sắp xếp giảm dần.",
       "Với mỗi lớp, tính tổng số phút học đã diễn ra (status = 'done').",
       "Tính tổng thu theo tháng nhưng chỉ lấy phiếu thu bằng transfer.",
       "Trong một câu SQL, đếm số học sinh theo từng trạng thái bằng FILTER (ba cột: active, paused, stopped)."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Giải thích được count(*) khác count(cột).",
       "Biết khi nào dùng WHERE, khi nào dùng HAVING.",
       "Viết được báo cáo theo tháng bằng date_trunc hoặc to_char.",
       "Biết dùng FILTER để đếm nhiều điều kiện trong một câu."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Bảng sessions có 12 buổi, 10 buổi có chủ đề. count(*) và count(topic) lần lượt là?",
    "12 và 10",
    [
     "10 và 12",
     "12 và 12",
     "10 và 10"
    ],
    "count(cột) bỏ qua dòng mà cột là NULL."
   ],
   [
    "SELECT grade, full_name, count(*) FROM students GROUP BY grade; lỗi vì sao?",
    "full_name không nằm trong GROUP BY và cũng không nằm trong hàm tổng hợp",
    [
     "count(*) không dùng được với GROUP BY",
     "grade không phải kiểu số",
     "Thiếu ORDER BY"
    ],
    "Một khối có nhiều học sinh, PostgreSQL không biết nên hiện tên nào."
   ],
   [
    "Điều kiện sum(amount) >= 1000000 đặt ở đâu?",
    "Trong HAVING",
    [
     "Trong WHERE",
     "Trong ORDER BY",
     "Trong FROM"
    ],
    "WHERE không được dùng hàm tổng hợp (lỗi aggregate functions are not allowed in WHERE)."
   ],
   [
    "Cách nào cho tổng thu theo tháng?",
    "GROUP BY date_trunc('month', paid_at) hoặc to_char(paid_at, 'YYYY-MM')",
    [
     "GROUP BY amount",
     "ORDER BY month(paid_at)",
     "HAVING paid_at = month"
    ],
    "date_trunc cắt thời điểm về ngày đầu tháng."
   ],
   [
    "count(*) FILTER (WHERE status = 'done') làm gì?",
    "Chỉ đếm các dòng thỏa điều kiện, cho phép tính nhiều con số trong một lần quét bảng",
    [
     "Xóa các dòng không phải done",
     "Lọc bảng vĩnh viễn",
     "Chỉ dùng được với sum"
    ],
    "Gọn hơn nhiều CASE WHEN."
   ],
   [
    "Muốn avg coi giá trị NULL là 0, viết thế nào?",
    "avg(COALESCE(cột, 0))",
    [
     "avg(cột) là đủ",
     "avg(NULL)",
     "count(cột) / sum(cột)"
    ],
    "Mặc định avg bỏ qua NULL."
   ]
  ]
 },
 {
  "day": 6,
  "short": "Ngày 6: JOIN",
  "title": "PostgreSQL ngày 6: JOIN các loại",
  "dek": "INNER, LEFT, FULL, CROSS JOIN, nối nhiều bảng, anti-join và cạm bẫy JOIN làm nhân dòng.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Vì sao cần JOIN và các loại JOIN",
    "body": [
     "Dữ liệu tách thành nhiều bảng để không lặp lại. classes chỉ lưu tutor_id, còn tên gia sư nằm ở tutors, nên muốn xem tên lớp kèm tên gia sư phải nối theo classes.tutor_id = tutors.id.",
     {
      "tbl": [
       [
        "Loại JOIN",
        "Lấy những dòng nào"
       ],
       [
        "INNER JOIN (JOIN)",
        "Chỉ dòng có cặp khớp ở cả hai bảng"
       ],
       [
        "LEFT JOIN",
        "Tất cả dòng bảng trái; bên phải không khớp thì cột là NULL"
       ],
       [
        "RIGHT JOIN",
        "Ngược lại với LEFT (ít dùng, thường đảo vế để dùng LEFT)"
       ],
       [
        "FULL JOIN",
        "Tất cả dòng của cả hai bảng, bên nào không khớp thì NULL"
       ],
       [
        "CROSS JOIN",
        "Tích Descartes: mọi dòng trái ghép với mọi dòng phải"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "INNER JOIN và nối ba bảng",
    "body": [
     {
      "pre": [
       "SELECT c.id, c.name AS lop, t.full_name AS gia_su",
       "FROM classes c JOIN tutors t ON t.id = c.tutor_id ORDER BY c.id;",
       "",
       "SELECT s.full_name AS hoc_sinh, c.name AS lop",
       "FROM students s",
       "JOIN enrollments e ON e.student_id = s.id",
       "JOIN classes c ON c.id = e.class_id",
       "ORDER BY c.id, s.id;"
      ],
      "cap": "Có alias bảng thì mọi cột viết bảng.cột để rõ nguồn"
     },
     "enrollments là bảng trung gian của quan hệ nhiều-nhiều. Học sinh Lê Thu Hà xuất hiện hai lần vì học hai lớp."
    ]
   },
   {
    "tag": "Mẫu",
    "title": "LEFT JOIN và anti-join",
    "body": [
     {
      "pre": [
       "SELECT c.id, c.name, e.student_id",
       "FROM classes c LEFT JOIN enrollments e ON e.class_id = c.id;   -- lớp 5 vẫn hiện, student_id là NULL",
       "",
       "SELECT s.id, s.full_name",
       "FROM students s LEFT JOIN enrollments e ON e.student_id = s.id",
       "WHERE e.student_id IS NULL;                                       -- học sinh chưa đăng ký lớp nào"
      ],
      "cap": "Công thức anti-join: LEFT JOIN rồi lọc IS NULL ở khóa bảng phải"
     },
     {
      "note": "Nếu thêm điều kiện lọc cột của bảng bên phải vào WHERE (ví dụ WHERE e.class_id = 1), các dòng NULL bị loại và LEFT JOIN biến thành INNER JOIN. Muốn giữ ý nghĩa LEFT, đưa điều kiện đó vào ON.",
      "kind": "warn"
     },
     "FULL JOIN ... WHERE s.id IS NULL OR e.student_id IS NULL tìm dòng mồ côi ở một trong hai phía. CROSS JOIN không có ON, dùng để sinh tổ hợp."
    ]
   },
   {
    "tag": "Bẫy",
    "title": "JOIN kết hợp GROUP BY và nhân dòng",
    "body": [
     {
      "pre": [
       "SELECT c.name, count(*) AS count_sao, count(e.student_id) AS so_hs",
       "FROM classes c LEFT JOIN enrollments e ON e.class_id = c.id GROUP BY c.id, c.name;",
       "-- lớp 5: count(*) = 1 nhưng count(e.student_id) = 0",
       "",
       "SELECT sum(p.amount) FROM payments p JOIN enrollments e ON e.student_id = p.student_id",
       "WHERE p.student_id = 3;   -- 2.000.000 (sai), thực tế là 1.000.000"
      ],
      "cap": "Học sinh 3 học 2 lớp nên phiếu thu bị nhân đôi"
     },
     {
      "ul": [
       "Đếm phía \"nhiều\" bằng cột của chính bảng đó (count(e.student_id)), không dùng count(*).",
       "Sau mỗi JOIN, tự hỏi: một dòng của bảng gốc ghép được với bao nhiêu dòng bảng mới? Nếu hơn 1, SUM/COUNT có nguy cơ bị nhân.",
       "Cách tránh: chỉ JOIN khi cần cột của bảng đó; gom nhóm từng bảng trước rồi mới JOIN; so tổng sau JOIN với tổng ban đầu."
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 6)",
    "body": [
     "Viết trong psql:",
     {
      "ul": [
       "Liệt kê mỗi buổi học kèm tên lớp và tên gia sư, chỉ lấy buổi done, sắp xếp theo ngày rồi id.",
       "Liệt kê học sinh chưa đóng bất kỳ khoản học phí nào (dùng LEFT JOIN).",
       "Với mỗi học sinh, hiển thị số lớp đang học (chưa học lớp nào hiện 0).",
       "Tính tổng học phí/buổi của các lớp mỗi gia sư phụ trách (gia sư chưa có lớp nào hiện NULL hoặc 0).",
       "Liệt kê tên học sinh cùng tên lớp của những học sinh học lớp môn physics."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Vẽ được sơ đồ quan hệ giữa các bảng ra giấy.",
       "Phân biệt JOIN và LEFT JOIN bằng ví dụ \"lớp chưa có học sinh\".",
       "Viết được anti-join (LEFT JOIN ... IS NULL).",
       "Nhận biết lỗi nhân dòng khi SUM sau JOIN."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Lớp \"Vật lý 12 - Cấp tốc\" chưa có học sinh. INNER JOIN enrollments sẽ xử lý lớp này thế nào?",
    "Loại mất lớp này vì không có dòng khớp",
    [
     "Giữ lại với student_id là NULL",
     "Báo lỗi",
     "Nhân đôi lớp này"
    ],
    "Muốn giữ lớp không có học sinh phải dùng LEFT JOIN."
   ],
   [
    "Cách viết nào tìm học sinh chưa đăng ký lớp nào?",
    "LEFT JOIN enrollments e ON e.student_id = s.id WHERE e.student_id IS NULL",
    [
     "INNER JOIN ... WHERE e.student_id IS NULL",
     "LEFT JOIN ... WHERE e.student_id IS NOT NULL",
     "CROSS JOIN enrollments"
    ],
    "INNER JOIN đã loại sẵn các học sinh không khớp."
   ],
   [
    "Thêm WHERE e.class_id = 1 vào một LEFT JOIN thì chuyện gì xảy ra?",
    "Các dòng NULL bị loại, LEFT JOIN thành INNER JOIN; nên đưa điều kiện vào ON",
    [
     "Không có gì thay đổi",
     "Kết quả có thêm dòng NULL",
     "PostgreSQL báo lỗi"
    ],
    "Điều kiện trong ON giữ nguyên ý nghĩa LEFT."
   ],
   [
    "Sau LEFT JOIN, với lớp chưa có học sinh, count(*) và count(e.student_id) lần lượt là?",
    "1 và 0",
    [
     "0 và 0",
     "0 và 1",
     "1 và 1"
    ],
    "Dòng NULL vẫn được count(*) tính là một dòng, còn count(cột) bỏ qua NULL."
   ],
   [
    "Học sinh id 3 có 1 phiếu thu 1.000.000đ và học 2 lớp. sum(p.amount) sau khi JOIN enrollments cho kết quả?",
    "2.000.000đ (bị nhân đôi)",
    [
     "1.000.000đ",
     "0đ",
     "500.000đ"
    ],
    "Mỗi dòng payments ghép với 2 dòng enrollments nên bị tính hai lần."
   ],
   [
    "CROSS JOIN dùng để làm gì?",
    "Ghép mọi dòng bên trái với mọi dòng bên phải để sinh tổ hợp",
    [
     "Chỉ lấy dòng có cặp khớp",
     "Loại các dòng trùng",
     "Nối hai bảng theo khóa ngoại"
    ],
    "CROSS JOIN không có mệnh đề ON."
   ]
  ]
 },
 {
  "day": 7,
  "short": "Ngày 7: Subquery, tập hợp",
  "title": "PostgreSQL ngày 7: subquery, phép toán tập hợp và ôn tập tuần 1",
  "dek": "Subquery ở WHERE, FROM, SELECT; IN, EXISTS và bẫy NOT IN; UNION, INTERSECT, EXCEPT; ôn tập tuần 1.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "Subquery: scalar, một cột, tương quan",
    "body": [
     {
      "pre": [
       "-- scalar: trả một giá trị",
       "SELECT id, student_id, amount FROM payments WHERE amount > (SELECT avg(amount) FROM payments);",
       "",
       "-- một cột: IN",
       "SELECT id, full_name FROM students WHERE id IN (SELECT student_id FROM payments);",
       "",
       "-- tương quan: chạy cho từng dòng ngoài",
       "SELECT s.id, s.full_name FROM students s",
       "WHERE NOT EXISTS (SELECT 1 FROM payments p WHERE p.student_id = s.id);",
       "",
       "-- ở SELECT và ở FROM (phải có alias)",
       "SELECT c.name, (SELECT count(*) FROM sessions s WHERE s.class_id = c.id AND s.status = 'done') FROM classes c;",
       "SELECT round(avg(tong), 0) FROM (SELECT student_id, sum(amount) AS tong FROM payments GROUP BY student_id) AS t;"
      ],
      "cap": "Subquery nằm trong ngoặc tròn"
     },
     {
      "note": "Subquery trong FROM là cách \"gom nhóm trước rồi mới dùng\" để tránh nhân dòng ở Ngày 6.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Bẫy",
    "title": "NOT IN hay NOT EXISTS",
    "body": [
     "Chỉ cần một giá trị NULL trong subquery là toàn bộ NOT IN không trả dòng nào (vì logic ba giá trị). NOT EXISTS không có bẫy này nên luôn an toàn hơn. Với EXISTS, giá trị SELECT không quan trọng, chỉ cần có dòng hay không.",
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "more than one row returned by a subquery used as an expression",
        "Subquery dùng như một giá trị lại trả nhiều dòng",
        "Dùng IN, LIMIT 1 hoặc hàm tổng hợp"
       ],
       [
        "subquery in FROM must have an alias",
        "Thiếu alias",
        "Thêm AS t sau ngoặc"
       ],
       [
        "NOT IN không trả dòng nào dù lẽ ra có",
        "Subquery chứa NULL",
        "Đổi sang NOT EXISTS"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "UNION, UNION ALL, INTERSECT, EXCEPT",
    "body": [
     {
      "tbl": [
       [
        "Phép",
        "Kết quả"
       ],
       [
        "UNION",
        "Gộp hai kết quả, loại trùng"
       ],
       [
        "UNION ALL",
        "Gộp hai kết quả, giữ trùng (nhanh hơn)"
       ],
       [
        "INTERSECT",
        "Chỉ dòng có ở cả hai"
       ],
       [
        "EXCEPT",
        "Dòng ở kết quả thứ nhất mà không có ở thứ hai"
       ]
      ]
     },
     {
      "pre": [
       "SELECT id FROM students EXCEPT SELECT student_id FROM payments;   -- học sinh chưa có phiếu thu: 5 và 9",
       "SELECT student_id FROM payments UNION SELECT student_id FROM enrollments;   -- 8 giá trị khác nhau"
      ],
      "cap": "Hai vế phải có cùng số cột và các cột tương ứng cùng kiểu"
     },
     "UNION ALL ra 17 dòng (8 + 9) còn UNION chỉ ra 8 giá trị. Nếu chắc chắn không trùng lặp thì dùng UNION ALL cho nhanh."
    ]
   },
   {
    "tag": "Tổng kết",
    "title": "Ôn tập tuần 1",
    "body": [
     {
      "tbl": [
       [
        "Chủ đề",
        "Câu lệnh cần nhớ",
        "Học ở"
       ],
       [
        "Môi trường",
        "docker exec -it, \\dt, \\d, \\x",
        "Ngày 1"
       ],
       [
        "Tạo bảng",
        "CREATE TABLE, identity, kiểu dữ liệu",
        "Ngày 2"
       ],
       [
        "Ghi dữ liệu",
        "INSERT/UPDATE/DELETE ... RETURNING, BEGIN/ROLLBACK",
        "Ngày 3"
       ],
       [
        "Đọc dữ liệu",
        "WHERE, ORDER BY, LIMIT, CASE, COALESCE",
        "Ngày 4"
       ],
       [
        "Thống kê",
        "GROUP BY, HAVING, FILTER, date_trunc",
        "Ngày 5"
       ],
       [
        "Nhiều bảng",
        "JOIN, LEFT JOIN, anti-join",
        "Ngày 6"
       ],
       [
        "Lồng nhau",
        "subquery, EXISTS, UNION/INTERSECT/EXCEPT",
        "Ngày 7"
       ]
      ]
     },
     "Làm bộ bài tập dưới đây không nhìn tài liệu; chỉ xem lại bài học nếu quá 15 phút chưa ra."
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 7)",
    "body": [
     "Bảy bài tổng hợp tuần 1:",
     {
      "ul": [
       "Liệt kê học sinh có tổng tiền đã đóng cao hơn mức trung bình trên mỗi học sinh đã đóng tiền (kèm tổng tiền).",
       "Liệt kê học sinh học ít nhất 2 lớp, kèm số lớp.",
       "Liệt kê lớp có học phí/buổi cao hơn học phí trung bình của tất cả lớp.",
       "Liệt kê học sinh vừa đang đăng ký lớp, vừa chưa từng nộp học phí (dùng EXCEPT hoặc NOT EXISTS).",
       "Với mỗi học sinh có đóng tiền, hiện số tiền đóng lần gần nhất (subquery tương quan).",
       "Liệt kê buổi học sắp tới (scheduled) cùng tên lớp, tên gia sư và học phí một buổi.",
       "Tạo bảng thống kê: mỗi lớp một dòng gồm tên lớp, số học sinh, số buổi done."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Phân biệt scalar subquery, subquery trả một cột và subquery ở FROM.",
       "Biết vì sao NOT EXISTS an toàn hơn NOT IN.",
       "Phân biệt UNION và UNION ALL.",
       "Làm xong 7 bài tuần 1 mà ít tra cứu; lưu các file .sql của tuần 1."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Subquery đặt ở mệnh đề FROM bắt buộc phải có gì?",
    "Một alias, ví dụ AS t",
    [
     "Mệnh đề LIMIT",
     "Mệnh đề GROUP BY",
     "Từ khóa DISTINCT"
    ],
    "Thiếu alias sẽ gặp lỗi subquery in FROM must have an alias."
   ],
   [
    "Lỗi \"more than one row returned by a subquery used as an expression\" nghĩa là gì?",
    "Subquery được dùng như một giá trị nhưng lại trả nhiều dòng",
    [
     "Subquery không trả dòng nào",
     "Thiếu dấu ngoặc tròn",
     "Hai vế UNION khác số cột"
    ],
    "Dùng IN, thêm LIMIT 1 hoặc dùng hàm tổng hợp."
   ],
   [
    "Vì sao NOT IN (SELECT ...) có thể trả về 0 dòng dù có dòng thỏa điều kiện?",
    "Nếu subquery chứa NULL thì NOT IN cho kết quả không xác định với mọi dòng",
    [
     "NOT IN không hỗ trợ subquery",
     "NOT IN luôn loại bỏ toàn bộ dòng",
     "Vì khóa chính không được trùng"
    ],
    "NOT EXISTS không có bẫy này."
   ],
   [
    "SELECT id FROM students EXCEPT SELECT student_id FROM payments trả về gì?",
    "Các học sinh chưa từng có phiếu thu (id 5 và 9)",
    [
     "Các học sinh đã đóng tiền",
     "Mọi học sinh",
     "Các phiếu thu không có học sinh"
    ],
    "EXCEPT lấy dòng ở kết quả thứ nhất mà không có ở kết quả thứ hai."
   ],
   [
    "UNION ALL ra 17 dòng còn UNION ra 8 dòng. Vì sao?",
    "UNION loại các dòng trùng, UNION ALL giữ mọi dòng (8 + 9)",
    [
     "UNION chỉ lấy dòng đầu mỗi vế",
     "UNION ALL nhân đôi mọi dòng",
     "Hai phép giống nhau, khác nhau do thứ tự dòng"
    ],
    "Dùng UNION ALL khi chắc không trùng hoặc muốn giữ trùng."
   ],
   [
    "Điều kiện bắt buộc của hai vế UNION là gì?",
    "Cùng số cột và các cột tương ứng cùng kiểu",
    [
     "Cùng tên cột",
     "Cùng số dòng",
     "Cùng bảng nguồn"
    ],
    "Khác số cột sẽ báo each UNION query must have the same number of columns."
   ]
  ]
 },
 {
  "day": 8,
  "short": "Ngày 8: Ràng buộc",
  "title": "PostgreSQL ngày 8: NOT NULL, UNIQUE, CHECK, DEFAULT",
  "dek": "Vì sao ràng buộc đặt ở tầng database, kiểm tra dữ liệu cũ trước khi thêm, ALTER TABLE, đọc lỗi khi vi phạm.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Database là tuyến phòng thủ cuối cùng",
    "body": [
     "Bảng ở Ngày 2 chưa có ràng buộc nên chấp nhận mọi thứ: trùng mã học sinh, tên NULL, khối 99, trạng thái \"abc\". Code ứng dụng (Zod) chặn được phần lớn, nhưng chỉ cần một script nhập tay, một dịch vụ khác hoặc một lỗi logic là dữ liệu bẩn xuất hiện.",
     "Thêm ràng buộc vào bảng đã có dữ liệu sẽ thất bại nếu dữ liệu cũ vi phạm, nên luôn chạy truy vấn kiểm tra trước.",
     {
      "pre": [
       "SELECT student_code, count(*) FROM students GROUP BY student_code HAVING count(*) > 1;",
       "SELECT id, grade FROM students WHERE grade NOT BETWEEN 1 AND 12;",
       "-- cả hai (0 rows) thì an toàn để thêm ràng buộc"
      ],
      "cap": "Tìm dòng sẽ vi phạm trước khi ADD CONSTRAINT"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Thêm ràng buộc bằng ALTER TABLE",
    "body": [
     {
      "tbl": [
       [
        "Ràng buộc",
        "Ý nghĩa",
        "Cú pháp trong ALTER"
       ],
       [
        "NOT NULL",
        "Cột bắt buộc có giá trị",
        "ALTER COLUMN c SET NOT NULL"
       ],
       [
        "UNIQUE",
        "Không trùng giá trị (NULL được phép lặp)",
        "ADD CONSTRAINT tên UNIQUE (c)"
       ],
       [
        "CHECK",
        "Thỏa một biểu thức logic",
        "ADD CONSTRAINT tên CHECK (biểu_thức)"
       ],
       [
        "DEFAULT",
        "Giá trị mặc định khi INSERT bỏ qua cột",
        "ALTER COLUMN c SET DEFAULT v"
       ]
      ]
     },
     {
      "pre": [
       "ALTER TABLE students",
       "  ALTER COLUMN student_code SET NOT NULL,",
       "  ALTER COLUMN full_name SET NOT NULL,",
       "  ALTER COLUMN status SET DEFAULT 'active',",
       "  ALTER COLUMN status SET NOT NULL,",
       "  ADD CONSTRAINT students_student_code_key UNIQUE (student_code),",
       "  ADD CONSTRAINT students_grade_check CHECK (grade BETWEEN 1 AND 12),",
       "  ADD CONSTRAINT students_status_check CHECK (status IN ('active', 'paused', 'stopped'));"
      ],
      "cap": "Nhiều thay đổi gộp một lệnh: hoặc tất cả thành công, hoặc không cái nào"
     },
     "Đặt tên ràng buộc theo quy ước <bảng>_<cột>_<loại> (students_grade_check) để thông báo lỗi dễ đọc và dễ DROP CONSTRAINT sau này. status IN (...) là cách đơn giản thay cho ENUM: dễ sửa hơn mà vẫn an toàn."
    ]
   },
   {
    "tag": "Thực hành",
    "title": "Thử vi phạm từng ràng buộc",
    "body": [
     {
      "tbl": [
       [
        "Ràng buộc",
        "Thông báo lỗi"
       ],
       [
        "NOT NULL",
        "null value in column \"full_name\" of relation \"tutors\" violates not-null constraint"
       ],
       [
        "UNIQUE",
        "duplicate key value violates unique constraint \"tutors_email_key\""
       ],
       [
        "CHECK",
        "new row for relation \"students\" violates check constraint \"students_grade_check\""
       ]
      ]
     },
     "Đọc đủ ba phần ERROR, DETAIL, HINT của PostgreSQL. Mỗi lần INSERT thất bại, bộ đếm identity vẫn đã tăng nên id có thể nhảy cách; điều đó bình thường.",
     {
      "pre": [
       "SELECT conname, contype FROM pg_constraint WHERE conrelid = 'students'::regclass ORDER BY conname;",
       "-- contype: p = primary key, u = unique, c = check, f = foreign key",
       "ALTER TABLE students DROP CONSTRAINT students_grade_check;"
      ],
      "cap": "Xem và gỡ ràng buộc"
     }
    ]
   },
   {
    "tag": "Xử lý lỗi",
    "title": "Các lỗi thường gặp khi thêm ràng buộc",
    "body": [
     {
      "tbl": [
       [
        "Thông báo",
        "Cách xử lý"
       ],
       [
        "column \"x\" of relation \"t\" contains null values",
        "UPDATE các dòng NULL trước rồi mới SET NOT NULL"
       ],
       [
        "could not create unique index ... is duplicated",
        "Tìm trùng bằng GROUP BY ... HAVING count(*) > 1, sửa rồi thêm lại"
       ],
       [
        "check constraint \"...\" is violated by some row",
        "SELECT điều kiện phủ định để tìm dòng sai"
       ],
       [
        "constraint \"...\" already exists",
        "Đặt tên khác hoặc DROP CONSTRAINT cái cũ"
       ]
      ]
     },
     {
      "note": "CHECK chỉ từ chối khi biểu thức là false, còn NULL thì được qua. Kết hợp thêm NOT NULL cho cột đó. CHECK cũng phân biệt hoa thường: 'Active' bị từ chối.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 8)",
    "body": [
     "Làm trong psql:",
     {
      "ul": [
       "Thêm CHECK cho students.parent_phone: khi khác NULL thì phải đúng 10 chữ số và bắt đầu bằng 0 (gợi ý: toán tử regex ~). Thử trong BEGIN/ROLLBACK và kiểm tra bằng \\d.",
       "Thử INSERT một payment với amount = -5000 và đọc thông báo lỗi.",
       "Viết truy vấn tìm học sinh status = 'active' có parent_phone NULL (kiểm tra chất lượng dữ liệu)."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Giải thích được 4 loại ràng buộc và thông báo lỗi tương ứng.",
       "Biết luôn kiểm tra dữ liệu cũ trước khi ADD CONSTRAINT.",
       "Đặt tên ràng buộc theo quy ước <bảng>_<cột>_<loại>.",
       "Đã lưu sql/day08_constraints.sql."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao ràng buộc cần đặt ở database dù ứng dụng đã validate?",
    "Database là tuyến phòng thủ cuối: script nhập tay, dịch vụ khác hay lỗi logic đều bị chặn",
    [
     "Vì ứng dụng không validate được",
     "Vì ràng buộc làm truy vấn nhanh hơn",
     "Vì PostgreSQL bắt buộc phải có"
    ],
    "Ràng buộc trong database áp dụng cho mọi client."
   ],
   [
    "Một cột có CHECK (grade BETWEEN 1 AND 12), chèn grade là NULL thì sao?",
    "Được chấp nhận, vì CHECK chỉ từ chối khi biểu thức là false",
    [
     "Bị từ chối",
     "Bị đổi thành 0",
     "Báo lỗi cú pháp"
    ],
    "Muốn cấm NULL phải thêm NOT NULL."
   ],
   [
    "Ràng buộc UNIQUE có cho phép nhiều giá trị NULL không?",
    "Có, NULL được phép lặp",
    [
     "Không, chỉ cho một NULL",
     "Không cho phép NULL",
     "Chỉ khi kiểu cột là text"
    ],
    "Đó là lý do email UNIQUE vẫn có thể để trống."
   ],
   [
    "Quy ước đặt tên ràng buộc trong tài liệu là gì?",
    "<bảng>_<cột>_<loại>, ví dụ students_grade_check",
    [
     "Chữ hoa và có dấu",
     "Số thứ tự tăng dần",
     "Không cần đặt tên"
    ],
    "Tên rõ ràng giúp thông báo lỗi dễ đọc và dễ DROP CONSTRAINT."
   ],
   [
    "Cột contype = 'f' trong pg_constraint là loại ràng buộc nào?",
    "Khóa ngoại (foreign key)",
    [
     "Khóa chính",
     "UNIQUE",
     "CHECK"
    ],
    "p = primary key, u = unique, c = check, f = foreign key."
   ],
   [
    "SET NOT NULL báo \"contains null values\". Xử lý thế nào?",
    "UPDATE các dòng NULL thành giá trị hợp lệ rồi mới SET NOT NULL",
    [
     "Xóa bảng và tạo lại",
     "Bỏ qua lỗi và chạy lại",
     "Đổi sang kiểu text"
    ],
    "Luôn kiểm tra dữ liệu cũ trước khi thêm ràng buộc."
   ]
  ]
 },
 {
  "day": 9,
  "short": "Ngày 9: Khóa ngoại",
  "title": "PostgreSQL ngày 9: khóa ngoại, quan hệ giữa các bảng và ON DELETE",
  "dek": "Dữ liệu mồ côi, ba loại quan hệ, thêm FOREIGN KEY, các hành động ON DELETE và index cho cột khóa ngoại.",
  "theory": [
   {
    "tag": "Khái niệm",
    "title": "Dữ liệu mồ côi và ba loại quan hệ",
    "body": [
     "Chưa có khóa ngoại thì không gì ngăn tạo lớp thuộc về gia sư số 99 không tồn tại: báo cáo sai, JOIN mất dòng. Khóa ngoại bắt buộc giá trị ở cột con phải tồn tại ở bảng cha.",
     {
      "tbl": [
       [
        "Quan hệ",
        "Ý nghĩa",
        "Cách cài đặt",
        "Ví dụ"
       ],
       [
        "1-nhiều",
        "Một dòng cha, nhiều dòng con",
        "Khóa ngoại nằm ở bảng con",
        "tutors 1-n classes"
       ],
       [
        "nhiều-nhiều",
        "Hai phía đều có nhiều",
        "Bảng trung gian chứa 2 khóa ngoại + khóa chính tổng hợp",
        "students n-n classes qua enrollments"
       ],
       [
        "1-1",
        "Mỗi dòng cha đúng một dòng con",
        "Khóa ngoại cộng thêm UNIQUE",
        "Hồ sơ mở rộng của học sinh"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Thêm khóa ngoại và ON DELETE",
    "body": [
     "Giống Ngày 8, kiểm tra dòng mồ côi bằng anti-join (NOT EXISTS) trước khi ADD FOREIGN KEY; kỳ vọng ra 0 dòng.",
     {
      "pre": [
       "ALTER TABLE classes ADD CONSTRAINT classes_tutor_id_fkey FOREIGN KEY (tutor_id)",
       "  REFERENCES tutors (id) ON DELETE RESTRICT;",
       "",
       "ALTER TABLE enrollments",
       "  ADD CONSTRAINT enrollments_student_id_fkey FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,",
       "  ADD CONSTRAINT enrollments_class_id_fkey FOREIGN KEY (class_id) REFERENCES classes (id) ON DELETE CASCADE;"
      ],
      "cap": "Cú pháp: ALTER TABLE bảng_con ADD CONSTRAINT tên FOREIGN KEY (cột_con) REFERENCES bảng_cha (cột_cha) ON DELETE hành_động"
     },
     {
      "tbl": [
       [
        "Hành động",
        "Khi xóa dòng cha thì...",
        "Dùng khi"
       ],
       [
        "RESTRICT / NO ACTION (mặc định)",
        "Từ chối nếu còn dòng con",
        "Dữ liệu quan trọng: lớp, học phí, buổi học"
       ],
       [
        "CASCADE",
        "Tự xóa luôn các dòng con",
        "Dữ liệu phụ thuộc hoàn toàn: đăng ký lớp, điểm danh"
       ],
       [
        "SET NULL",
        "Đặt cột khóa ngoại của con thành NULL",
        "Quan hệ tùy chọn (cột phải cho phép NULL)"
       ],
       [
        "SET DEFAULT",
        "Đặt về giá trị mặc định",
        "Hiếm dùng"
       ]
      ]
     },
     "Lựa chọn trong EduTrack: xóa học sinh thì tự xóa đăng ký lớp (CASCADE) nhưng không cho xóa nếu học sinh còn lịch sử học phí (RESTRICT), vì dữ liệu tiền bạc không được mất lặng lẽ."
    ]
   },
   {
    "tag": "Thực hành",
    "title": "Thử vi phạm khóa ngoại",
    "body": [
     {
      "tbl": [
       [
        "Hành động",
        "Thông báo"
       ],
       [
        "INSERT classes với tutor_id = 99",
        "violates foreign key constraint \"classes_tutor_id_fkey\": Key (tutor_id)=(99) is not present in table \"tutors\""
       ],
       [
        "DELETE FROM tutors WHERE id = 1",
        "violates foreign key constraint ... Key (id)=(1) is still referenced from table \"classes\""
       ],
       [
        "DELETE FROM students WHERE id = 1",
        "violates foreign key constraint \"payments_student_id_fkey\" (RESTRICT)"
       ]
      ]
     },
     "Với CASCADE, xóa học sinh số 9 kéo theo việc xóa dòng đăng ký của em ấy. Dùng BEGIN ... ROLLBACK để thử mà không mất dữ liệu thật."
    ]
   },
   {
    "tag": "Hiệu năng",
    "title": "Index cho cột khóa ngoại",
    "body": [
     "PostgreSQL tự tạo index cho PRIMARY KEY và UNIQUE, nhưng không tự tạo cho cột khóa ngoại phía bảng con. Thiếu index thì mỗi lần JOIN hoặc xóa dòng cha, PostgreSQL phải quét toàn bộ bảng con.",
     {
      "pre": [
       "CREATE INDEX classes_tutor_id_idx ON classes (tutor_id);",
       "CREATE INDEX sessions_class_id_idx ON sessions (class_id);",
       "CREATE INDEX payments_student_id_idx ON payments (student_id);",
       "CREATE INDEX enrollments_class_id_idx ON enrollments (class_id);",
       "",
       "SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'public' ORDER BY 1, 2;"
      ],
      "cap": "enrollments đã có index từ khóa chính cho student_id nên chỉ cần thêm class_id"
     },
     {
      "tbl": [
       [
        "Triệu chứng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "there is no unique constraint matching given keys",
        "Cột được tham chiếu không phải PK/UNIQUE",
        "Tham chiếu khóa chính hoặc thêm UNIQUE"
       ],
       [
        "Xóa một dòng cha rất lâu",
        "Cột khóa ngoại phía con chưa có index",
        "Tạo index cho cột đó"
       ],
       [
        "Dữ liệu con biến mất bất ngờ",
        "Dùng CASCADE ở chỗ không nên",
        "Cân nhắc RESTRICT cho dữ liệu quan trọng"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 9)",
    "body": [
     "Làm trong psql:",
     {
      "ul": [
       "Viết truy vấn liệt kê tất cả khóa ngoại trong database: bảng con, tên ràng buộc, bảng cha (dùng pg_constraint, contype = 'f').",
       "Thử chèn một payment cho student_id = 999 và đọc lỗi.",
       "Thử xóa lớp 1 (đang có buổi học) và giải thích lỗi. Vì sao xóa lớp 5 (chưa có buổi học nào) thì được?",
       "Vẽ ra giấy sơ đồ ERD 6 bảng với các mũi tên 1-n, rồi đối chiếu với sơ đồ ở Ngày 11."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Giải thích được 3 loại quan hệ và cách cài đặt mỗi loại.",
       "Phân biệt RESTRICT và CASCADE, chọn đúng cho từng bảng.",
       "Đã tạo 4 index cho cột khóa ngoại.",
       "Đã lưu sql/day09_foreign_keys.sql."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Quan hệ nhiều-nhiều được cài đặt thế nào?",
    "Bảng trung gian chứa hai khóa ngoại và khóa chính tổng hợp",
    [
     "Một khóa ngoại ở bảng cha",
     "Một cột chứa danh sách ngăn bằng dấu phẩy",
     "Hai khóa chính ở hai bảng"
    ],
    "Trong EduTrack, enrollments nối students và classes."
   ],
   [
    "Quan hệ 1-1 cài đặt bằng cách nào?",
    "Khóa ngoại cộng thêm ràng buộc UNIQUE",
    [
     "Hai khóa ngoại",
     "Chỉ cần khóa chính tổng hợp",
     "Dùng CASCADE"
    ],
    "UNIQUE bảo đảm mỗi dòng cha có tối đa một dòng con."
   ],
   [
    "Vì sao payments dùng RESTRICT còn enrollments dùng CASCADE?",
    "Dữ liệu tiền bạc không được mất lặng lẽ; đăng ký lớp phụ thuộc hoàn toàn vào học sinh/lớp",
    [
     "CASCADE chạy nhanh hơn RESTRICT",
     "payments không có khóa chính",
     "PostgreSQL bắt buộc mỗi bảng một kiểu"
    ],
    "Chọn hành động ON DELETE theo ý nghĩa nghiệp vụ."
   ],
   [
    "Trước khi ADD FOREIGN KEY trên bảng đã có dữ liệu, nên làm gì?",
    "Dùng anti-join (NOT EXISTS) kiểm tra dòng mồ côi",
    [
     "Chạy TRUNCATE bảng con",
     "Tắt ràng buộc bằng DISABLE",
     "Đổi cột sang kiểu text"
    ],
    "Có dòng mồ côi thì ALTER TABLE sẽ lỗi."
   ],
   [
    "Xóa một dòng cha rất chậm. Nguyên nhân thường gặp là gì?",
    "Cột khóa ngoại phía bảng con chưa có index",
    [
     "Khóa chính bị trùng",
     "Bảng cha có quá nhiều cột",
     "Dùng RESTRICT"
    ],
    "PostgreSQL không tự tạo index cho cột khóa ngoại."
   ],
   [
    "ON DELETE SET NULL yêu cầu điều gì ở cột khóa ngoại phía con?",
    "Cột đó phải cho phép NULL",
    [
     "Cột phải là khóa chính",
     "Cột phải có UNIQUE",
     "Cột phải kiểu text"
    ],
    "SET NULL đặt cột khóa ngoại của dòng con thành NULL khi cha bị xóa."
   ]
  ]
 },
 {
  "day": 10,
  "short": "Ngày 10: Chuẩn hóa",
  "title": "PostgreSQL ngày 10: chuẩn hóa dữ liệu (1NF, 2NF, 3NF)",
  "dek": "Ba dị thường của bảng phẳng, 1NF-2NF-3NF từng bước, khi nào phi chuẩn hóa, khóa tự nhiên và khóa thay thế.",
  "theory": [
   {
    "tag": "Bẫy",
    "title": "Bảng \"phẳng\" và ba dị thường",
    "body": [
     "Người mới thường gom hết vào một bảng giống bảng tính Excel, ví dụ session_flat(session_date, class_name, tutor_name, tutor_phone, students, fee).",
     {
      "ul": [
       "**Cột chứa nhiều giá trị**: students là danh sách ngăn bằng dấu phẩy. Muốn đếm học sinh phải xử lý chuỗi, không dùng được index, không đặt được khóa ngoại.",
       "**Dị thường cập nhật**: số điện thoại gia sư lặp ở mọi dòng. Đổi số mà chỉ sửa một dòng thì dữ liệu mâu thuẫn.",
       "**Dị thường thêm / xóa**: muốn thêm lớp \"Hóa 10\" nhưng chưa có buổi học thì không có dòng nào để lưu; xóa buổi học duy nhất của một lớp thì mất luôn thông tin lớp và gia sư."
      ]
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Các dạng chuẩn",
    "body": [
     {
      "tbl": [
       [
        "Dạng chuẩn",
        "Yêu cầu",
        "Sửa lỗi gì"
       ],
       [
        "1NF",
        "Mỗi ô chỉ một giá trị (nguyên tử), không có nhóm cột lặp",
        "Cột students chứa danh sách"
       ],
       [
        "2NF",
        "Đạt 1NF và mọi cột không khóa phụ thuộc vào toàn bộ khóa chính",
        "Tên lớp, học phí chỉ phụ thuộc vào lớp, không phụ thuộc cả (ngày, học sinh)"
       ],
       [
        "3NF",
        "Đạt 2NF và cột không khóa không phụ thuộc vào cột không khóa khác (không bắc cầu)",
        "tutor_phone phụ thuộc tutor_name, mà tutor_name phụ thuộc lớp"
       ]
      ]
     },
     {
      "note": "Câu thần chú: mỗi cột không khóa phải phụ thuộc vào \"khóa, toàn bộ khóa, và chỉ khóa mà thôi\".",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Chuẩn hóa từng bước",
    "body": [
     {
      "ul": [
       "**Bước 1 (1NF)**: tách mỗi học sinh một dòng. Khóa tạm thời là (ngày học, lớp, học sinh).",
       "**Bước 2 (2NF)**: tách các cột chỉ phụ thuộc một phần của khóa: classes(id, name, tutor_name, tutor_phone, fee), sessions(id, class_id, session_date), enrollments(student_id, class_id).",
       "**Bước 3 (3NF)**: loại phụ thuộc bắc cầu lớp -> tutor_name -> tutor_phone: tách tutors(id, full_name, phone) và classes(id, tutor_id, name, fee_per_session)."
      ]
     },
     "Kết quả chính là schema EduTrack. Giờ đổi số điện thoại gia sư chỉ cần sửa đúng một dòng, thêm lớp không cần buổi học, xóa buổi học không mất lớp."
    ]
   },
   {
    "tag": "Thiết kế",
    "title": "Phi chuẩn hóa và loại khóa",
    "body": [
     "Chuẩn hóa trước, phi chuẩn hóa khi đo được vấn đề hiệu năng thật sự.",
     {
      "tbl": [
       [
        "Trường hợp",
        "Ví dụ",
        "Lưu ý"
       ],
       [
        "Lưu \"ảnh chụp\" tại thời điểm giao dịch",
        "Lưu fee vào mỗi buổi học để đổi học phí lớp sau này không làm sai lịch sử",
        "Dữ liệu khác nhau về bản chất, không phải lặp"
       ],
       [
        "Cột tính sẵn để báo cáo nhanh",
        "Bảng tổng hợp doanh thu theo tháng",
        "Phải có cơ chế cập nhật (materialized view, Giai đoạn 2)"
       ],
       [
        "Dữ liệu ít đổi, đọc rất nhiều",
        "Lưu tutor_name trong log",
        "Chấp nhận có thể cũ"
       ]
      ]
     },
     "student_code là khóa tự nhiên (có ý nghĩa nghiệp vụ nhưng có thể phải đổi định dạng). id là khóa thay thế (surrogate): không mang ý nghĩa, không đổi, nên là đích tham chiếu của khóa ngoại. Ta dùng id làm khóa chính và thêm UNIQUE cho student_code."
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 10)",
    "body": [
     "Làm trên giấy hoặc trong psql:",
     {
      "ul": [
       "Cho bảng don_hang (ma_don, ngay, ma_kh, ten_kh, sdt_kh, ma_sp, ten_sp, don_gia, so_luong) với khóa (ma_don, ma_sp). Chỉ ra các phụ thuộc vi phạm 2NF và 3NF.",
       "Từ bài trên, viết danh sách các bảng sau chuẩn hóa 3NF (tên bảng và cột).",
       "Vì sao nên lưu fee_snapshot trong từng buổi học thay vì chỉ tra classes.fee_per_session?"
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Kể được 3 loại dị thường và ví dụ mỗi loại.",
       "Phát biểu được 1NF, 2NF, 3NF bằng lời của mình.",
       "Giải thích được vì sao tách tutors ra khỏi classes.",
       "Phân biệt được phi chuẩn hóa có chủ đích với thiết kế tệ."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Dị thường cập nhật là gì?",
    "Dữ liệu lặp ở nhiều dòng, sửa một nơi làm dữ liệu mâu thuẫn",
    [
     "Không thể UPDATE bảng",
     "UPDATE chạy rất chậm",
     "UPDATE làm mất khóa chính"
    ],
    "Ví dụ: cùng một gia sư nhưng có hai số điện thoại khác nhau."
   ],
   [
    "Cột students chứa \"Nguyễn Minh Anh, Hoàng Khánh Linh\" vi phạm dạng chuẩn nào?",
    "1NF, vì ô chứa nhiều giá trị",
    [
     "2NF",
     "3NF",
     "Không vi phạm dạng chuẩn nào"
    ],
    "1NF yêu cầu mỗi ô chỉ một giá trị nguyên tử."
   ],
   [
    "Tên lớp và học phí chỉ phụ thuộc vào lớp, không phụ thuộc cả (ngày, học sinh). Đây là vi phạm gì?",
    "2NF: phụ thuộc một phần vào khóa",
    [
     "1NF",
     "3NF",
     "Không vi phạm"
    ],
    "Giải pháp: tách thành bảng classes riêng."
   ],
   [
    "lớp -> tutor_name -> tutor_phone là phụ thuộc kiểu gì và vi phạm dạng chuẩn nào?",
    "Phụ thuộc bắc cầu, vi phạm 3NF",
    [
     "Phụ thuộc một phần, vi phạm 2NF",
     "Phụ thuộc vòng, vi phạm 1NF",
     "Không phải phụ thuộc"
    ],
    "Giải pháp: tách bảng tutors riêng và classes giữ tutor_id."
   ],
   [
    "Khi nào phi chuẩn hóa là hợp lý?",
    "Lưu ảnh chụp tại thời điểm giao dịch, hoặc bảng tổng hợp báo cáo, có chủ đích và đo được vấn đề hiệu năng",
    [
     "Luôn luôn, để bớt JOIN",
     "Khi chưa biết thiết kế bảng",
     "Khi bảng có ít hơn 3 cột"
    ],
    "Nguyên tắc: chuẩn hóa trước, phi chuẩn hóa khi đo được vấn đề."
   ],
   [
    "student_code và id khác nhau thế nào về loại khóa?",
    "student_code là khóa tự nhiên; id là khóa thay thế (surrogate) nên làm đích tham chiếu của khóa ngoại",
    [
     "Cả hai đều là khóa thay thế",
     "student_code không thể UNIQUE",
     "id là khóa tự nhiên"
    ],
    "Khóa thay thế không mang ý nghĩa nghiệp vụ nên không bao giờ phải đổi."
   ]
  ]
 },
 {
  "day": 11,
  "short": "Ngày 11: Schema hoàn chỉnh, ERD",
  "title": "PostgreSQL ngày 11: hoàn thiện schema, bảng attendance và ERD",
  "dek": "Bảng attendance với khóa chính tổng hợp, INSERT ... SELECT, đọc ERD, kiểm tra ràng buộc và xuất schema bằng pg_dump.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "Tạo bảng attendance",
    "body": [
     "Mỗi buổi học, mỗi học sinh có đúng một bản ghi điểm danh. Khóa ngoại khai báo ngay trong CREATE TABLE (REFERENCES); tên ràng buộc do PostgreSQL tự đặt theo quy ước <bảng>_<cột>_fkey.",
     {
      "pre": [
       "CREATE TABLE attendance (",
       "  session_id integer NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,",
       "  student_id integer NOT NULL REFERENCES students (id) ON DELETE CASCADE,",
       "  present boolean NOT NULL DEFAULT true,",
       "  note text,",
       "  PRIMARY KEY (session_id, student_id)",
       ");",
       "CREATE INDEX attendance_student_id_idx ON attendance (student_id);"
      ],
      "cap": "Mặc định có mặt; chỉ cần ghi nhận khi vắng"
     }
    ]
   },
   {
    "tag": "Cú pháp",
    "title": "Nạp dữ liệu bằng INSERT ... SELECT",
    "body": [
     {
      "pre": [
       "INSERT INTO attendance (session_id, student_id)",
       "SELECT s.id, e.student_id",
       "FROM sessions s JOIN enrollments e ON e.class_id = s.class_id",
       "WHERE s.status = 'done';      -- INSERT 0 20",
       "",
       "UPDATE attendance SET present = false, note = 'Ốm' WHERE session_id = 2 AND student_id = 5;"
      ],
      "cap": "Mỗi buổi done, mọi học sinh của lớp đó được điểm danh mặc định \"có mặt\""
     },
     "INSERT 0 20 nghĩa là chèn 20 dòng (số 0 là OID cũ, luôn bằng 0). Sau khi ghi 4 buổi vắng, attendance có 20 dòng: 16 có mặt, 4 vắng.",
     {
      "note": "Chạy INSERT ... SELECT lần hai sẽ lỗi duplicate key ... attendance_pkey. Chỉ chạy một lần, hoặc TRUNCATE attendance trước.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Khái niệm",
    "title": "Đọc sơ đồ ERD của EduTrack",
    "body": [
     "ERD cho thấy các bảng và quan hệ. PK là khóa chính, FK là khóa ngoại, UQ là unique; nhãn 1 và n ở hai đầu đường nối cho biết quan hệ 1-nhiều. Trong DBeaver: chuột phải vào database, chọn View Diagram.",
     {
      "ul": [
       "tutors 1-n classes (classes.tutor_id).",
       "classes 1-n sessions (sessions.class_id).",
       "students n-n classes qua enrollments (khóa chính tổng hợp student_id, class_id).",
       "students 1-n payments (payments.student_id).",
       "sessions n-n students qua attendance (khóa chính tổng hợp session_id, student_id)."
      ]
     },
     {
      "pre": [
       "SELECT conrelid::regclass AS bang, conname, contype FROM pg_constraint",
       "WHERE conrelid IN ('sessions'::regclass, 'attendance'::regclass) ORDER BY conrelid::regclass::text, conname;",
       "\\d sessions"
      ],
      "cap": "Kiểm tra toàn bộ ràng buộc của schema"
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Xuất schema và dựng lại",
    "body": [
     "pg_dump --schema-only xuất toàn bộ câu lệnh CREATE thành file SQL: \"bản vẽ\" của database, nên commit lên git cùng code.",
     {
      "pre": [
       "docker exec pg-edutrack pg_dump -U duongpd -d edutrack --schema-only --no-owner > ~/postgres-learning/sql/schema.sql",
       "",
       "docker exec pg-edutrack createdb -U duongpd edutrack_test",
       "docker exec -i pg-edutrack psql -U duongpd -d edutrack_test < sql/schema.sql",
       "docker exec pg-edutrack psql -U duongpd -d edutrack_test -c \"\\dt\"",
       "docker exec pg-edutrack dropdb -U duongpd edutrack_test"
      ],
      "cap": "Kiểm chứng file dựng lại được trên database trống"
     },
     {
      "tbl": [
       [
        "Triệu chứng",
        "Cách xử lý"
       ],
       [
        "relation \"sessions\" does not exist khi tạo attendance",
        "Tạo bảng cha trước (sessions, students)"
       ],
       [
        "database \"edutrack_test\" already exists",
        "dropdb rồi tạo lại"
       ],
       [
        "schema.sql rỗng (0 byte)",
        "Chạy lại không có > để xem thông báo lỗi"
       ],
       [
        "pg_dump: server version mismatch",
        "Chạy qua docker exec để cùng phiên bản"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 11)",
    "body": [
     "Làm trong psql:",
     {
      "ul": [
       "Liệt kê tất cả khóa ngoại của database (bảng con, tên ràng buộc, bảng cha) và đếm xem có bao nhiêu khóa ngoại.",
       "Thêm cột is_active boolean NOT NULL DEFAULT true vào bảng tutors (thử trong BEGIN/ROLLBACK) và kiểm tra các dòng cũ nhận giá trị gì.",
       "Với mỗi buổi học done, hiển thị số học sinh có mặt và vắng.",
       "Chạy \\d attendance và chỉ ra 1 khóa chính, 2 khóa ngoại, 1 index."
      ]
     },
     "Checklist cuối ngày:",
     {
      "ul": [
       "Có đủ 7 bảng: tutors, students, classes, enrollments, sessions, payments, attendance.",
       "attendance có 20 dòng, trong đó 4 vắng.",
       "Có sql/schema.sql và đã thử dựng lại trên database trống.",
       "Đọc được sơ đồ ERD và giải thích từng đường nối."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "PRIMARY KEY (session_id, student_id) của attendance bảo đảm điều gì?",
    "Mỗi học sinh chỉ có một bản ghi điểm danh trong mỗi buổi",
    [
     "Mỗi buổi chỉ có một học sinh",
     "Mỗi học sinh chỉ học một buổi",
     "Hai cột luôn bằng nhau"
    ],
    "Khóa chính tổng hợp: cặp giá trị phải là duy nhất."
   ],
   [
    "INSERT 0 20 nghĩa là gì?",
    "Đã chèn 20 dòng (số 0 là OID cũ, luôn bằng 0)",
    [
     "Chèn 0 dòng",
     "Chèn 20 dòng vào 0 bảng",
     "Có 20 lỗi"
    ],
    "INSERT 0 n: n là số dòng được chèn."
   ],
   [
    "INSERT ... SELECT dùng để làm gì?",
    "Nạp dữ liệu từ kết quả của một truy vấn thay vì gõ tay từng dòng",
    [
     "Sao lưu database",
     "Xóa dữ liệu trùng",
     "Tạo index"
    ],
    "Ở đây sinh điểm danh từ sessions và enrollments."
   ],
   [
    "pg_dump --schema-only --no-owner xuất ra gì?",
    "Chỉ cấu trúc (các lệnh CREATE), không có dữ liệu, và bỏ các dòng OWNER TO",
    [
     "Cả dữ liệu và cấu trúc",
     "Chỉ dữ liệu",
     "Chỉ danh sách role"
    ],
    "File schema.sql chạy được với user khác nhờ --no-owner."
   ],
   [
    "Tạo bảng attendance báo relation \"sessions\" does not exist. Nguyên nhân?",
    "Tạo bảng con trước bảng cha; phải tạo sessions và students trước",
    [
     "Thiếu quyền superuser",
     "attendance là từ khóa",
     "Thiếu dấu phẩy"
    ],
    "Khóa ngoại chỉ tham chiếu được bảng đã tồn tại."
   ],
   [
    "Chạy INSERT ... SELECT nạp attendance lần thứ hai gây lỗi gì?",
    "duplicate key ... attendance_pkey, vì cặp (session_id, student_id) đã tồn tại",
    [
     "Không lỗi, nạp thêm 20 dòng",
     "syntax error",
     "permission denied"
    ],
    "Chỉ chạy một lần hoặc TRUNCATE trước."
   ]
  ]
 },
 {
  "day": 12,
  "short": "Ngày 12: 15 truy vấn (1)",
  "title": "PostgreSQL ngày 12: thực hành 15 truy vấn (phần 1)",
  "dek": "Q1-Q15: truy vấn đơn bảng, thống kê và JOIN cơ bản trên schema EduTrack, kèm quy trình năm bước làm bài SQL.",
  "theory": [
   {
    "tag": "Quy trình",
    "title": "Cách làm và bí quyết viết SQL",
    "body": [
     {
      "ul": [
       "Đọc đề, tự viết câu SQL trong DBeaver hoặc psql, lưu vào sql/day12_queries.sql.",
       "So số dòng kết quả với \"Kết quả mong đợi\" ở cuối mỗi đề.",
       "Chỉ mở đáp án sau khi đã tự làm, hoặc khi quá 15 phút chưa ra.",
       "Dòng nào sai, thử \\x hoặc thêm cột phụ để xem dữ liệu trung gian."
      ]
     },
     {
      "note": "Bí quyết: (1) xác định bảng gốc (một dòng kết quả tương ứng một dòng của bảng nào); (2) nối thêm các bảng cần cột; (3) lọc WHERE; (4) gom nhóm nếu cần; (5) sắp xếp và cắt.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Mẫu",
    "title": "Q1-Q7: lọc, nhóm, thống kê",
    "body": [
     {
      "ul": [
       "**Q1** Học sinh active khối 11 trở lên: id, full_name, grade; khối giảm dần rồi id. (3 dòng)",
       "**Q2** Học sinh sinh năm 2008 hoặc 2009: full_name, birth_date; sắp theo ngày sinh. (4 dòng)",
       "**Q3** Học sinh học ở trường có chữ \"chu văn an\" (không phân biệt hoa thường). (3 dòng)",
       "**Q4** Số học sinh theo từng khối, sắp theo khối. (4 dòng)",
       "**Q5** Số học sinh theo từng trạng thái. (3 dòng)",
       "**Q6** Tổng tiền và số phiếu thu theo từng phương thức thanh toán. (3 dòng)",
       "**Q7** Tổng thu theo tháng, định dạng YYYY-MM. (2 dòng)"
      ]
     }
    ]
   },
   {
    "tag": "Mẫu",
    "title": "Q8-Q15: JOIN và khoảng thời gian",
    "body": [
     {
      "ul": [
       "**Q8** Danh sách lớp kèm tên gia sư và học phí một buổi. (5 dòng)",
       "**Q9** Số học sinh của từng lớp, lớp chưa có học sinh hiện 0. (5 dòng)",
       "**Q10** Học sinh học từ 2 lớp trở lên, kèm số lớp. (1 dòng)",
       "**Q11** Học sinh chưa đóng học phí lần nào. (2 dòng)",
       "**Q12** Lớp chưa có học sinh nào. (1 dòng)",
       "**Q13** Với mỗi lớp: số buổi đã dạy (done) và tổng số giờ, làm tròn 1 chữ số. (5 dòng)",
       "**Q14** Các buổi sắp tới (scheduled) chưa có chủ đề, kèm tên lớp và ngày. (2 dòng)",
       "**Q15** Các buổi học trong tuần từ 2026-11-09 đến hết 2026-11-15 (dùng khoảng nửa mở >= và <), kèm tên lớp. (4 dòng)"
      ]
     },
     {
      "note": "Với cột date/timestamptz, lọc theo khoảng nên viết >= đầu_kỳ AND < đầu_kỳ_sau thay vì BETWEEN ... AND cuối_kỳ, để không bỏ sót dữ liệu của ngày cuối khi cột có phần giờ.",
      "kind": "warn"
     }
    ]
   },
   {
    "tag": "Gợi ý",
    "title": "Dạng bài nào dùng công cụ nào",
    "body": [
     {
      "tbl": [
       [
        "Câu",
        "Công cụ chính"
       ],
       [
        "Q3",
        "ILIKE '%chu văn an%'"
       ],
       [
        "Q4, Q5, Q6",
        "GROUP BY + count/sum"
       ],
       [
        "Q7",
        "to_char(paid_at, 'YYYY-MM') hoặc date_trunc"
       ],
       [
        "Q9",
        "LEFT JOIN từ classes + count(cột bảng phải)"
       ],
       [
        "Q11, Q12",
        "LEFT JOIN ... IS NULL hoặc NOT EXISTS"
       ],
       [
        "Q13",
        "round(sum(duration_minutes) / 60.0, 1), chia cho 60.0 để tránh chia nguyên"
       ],
       [
        "Q15",
        "session_date >= '2026-11-09' AND session_date < '2026-11-16'"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 12)",
    "body": [
     "Làm đủ Q1-Q15 trong DBeaver hoặc psql, so số dòng mong đợi, lưu vào sql/day12_queries.sql.",
     {
      "ul": [
       "Làm xong ít nhất 12/15 câu mà không mở đáp án.",
       "Với mỗi câu sai, dùng \\x hoặc cột phụ để tìm dòng sai.",
       "Ghi chú những câu phải tra cứu để ôn lại ở Ngày 14."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Q9 (số học sinh từng lớp, lớp trống hiện 0) cần kỹ thuật nào?",
    "LEFT JOIN từ classes và count(e.student_id)",
    [
     "INNER JOIN và count(*)",
     "UNION ALL hai bảng",
     "DISTINCT trên classes"
    ],
    "count(*) sẽ ra 1 cho lớp trống vì dòng NULL vẫn được đếm."
   ],
   [
    "Q11 (học sinh chưa đóng học phí lần nào) viết an toàn bằng cách nào?",
    "NOT EXISTS, hoặc LEFT JOIN payments ... WHERE p.id IS NULL",
    [
     "NOT IN với subquery có thể có NULL",
     "INNER JOIN payments",
     "GROUP BY rồi count(*) = 0"
    ],
    "NOT IN có bẫy NULL."
   ],
   [
    "Q7 (tổng thu theo tháng định dạng YYYY-MM) dùng gì?",
    "to_char(paid_at, 'YYYY-MM') rồi GROUP BY",
    [
     "EXTRACT(year FROM paid_at)",
     "LIMIT 2",
     "DISTINCT paid_at"
    ],
    "Có thể dùng date_trunc nếu chấp nhận định dạng timestamp."
   ],
   [
    "Q13 cần tổng số giờ làm tròn 1 chữ số từ duration_minutes. Biểu thức nào đúng?",
    "round(sum(duration_minutes) / 60.0, 1)",
    [
     "sum(duration_minutes) / 60",
     "count(duration_minutes) / 60",
     "round(sum(duration_minutes), 60)"
    ],
    "Chia cho 60.0 (numeric) để tránh chia số nguyên."
   ],
   [
    "Q15 (các buổi trong tuần 09-15/11/2026) nên viết điều kiện thế nào?",
    "session_date >= '2026-11-09' AND session_date < '2026-11-16'",
    [
     "session_date BETWEEN '2026-11-09' AND '2026-11-15 23:59'",
     "session_date = '2026-11-09'",
     "session_date > '2026-11-09'"
    ],
    "Khoảng nửa mở không bỏ sót dữ liệu ở ngày cuối."
   ],
   [
    "Q3 tìm học sinh học ở trường có chữ \"chu văn an\" không phân biệt hoa thường. Dùng gì?",
    "school ILIKE '%chu văn an%'",
    [
     "school = 'chu văn an'",
     "school LIKE 'chu văn an'",
     "school IS NULL"
    ],
    "ILIKE bỏ phân biệt hoa thường; % khớp chuỗi con."
   ]
  ]
 },
 {
  "day": 13,
  "short": "Ngày 13: generate_series, 15 truy vấn (2)",
  "title": "PostgreSQL ngày 13: generate_series và 15 truy vấn (phần 2)",
  "dek": "Sinh dữ liệu giả bằng generate_series, bảng payments_big 100.000 dòng, và Q16-Q30: công nợ, chuyên cần, xếp hạng.",
  "theory": [
   {
    "tag": "Cú pháp",
    "title": "generate_series và bảng luyện tập 100.000 dòng",
    "body": [
     {
      "pre": [
       "SELECT generate_series(1, 5) AS n;",
       "SELECT d::date AS ngay FROM generate_series('2026-12-01'::date, '2026-12-05'::date, interval '1 day') AS d;",
       "",
       "CREATE TABLE payments_big AS",
       "SELECT i AS id,",
       "       (i % 9) + 1 AS student_id,",
       "       ((i % 10) + 1) * 100000 AS amount,",
       "       (ARRAY['cash', 'transfer', 'momo'])[(i % 3) + 1] AS method,",
       "       timestamptz '2026-01-01 08:00+07' + (i % 330) * interval '1 day' AS paid_at",
       "FROM generate_series(1, 100000) AS i;"
      ],
      "cap": "generate_series(bắt_đầu, kết_thúc [, bước]) sinh ra một dãy giá trị"
     },
     {
      "ul": [
       "CREATE TABLE ... AS SELECT tạo bảng từ kết quả truy vấn, không có khóa chính hay ràng buộc.",
       "i % 9 + 1 là phép chia dư, ra 1..9 tương ứng 9 học sinh.",
       "Chỉ số mảng trong SQL bắt đầu từ 1, nên (i % 3) + 1.",
       "Kiểm tra: count(*) = 100000, sum(amount) = 55000000000. Bật \\timing để thấy 100.000 dòng quét trong vài chục ms."
      ]
     }
    ]
   },
   {
    "tag": "Mẫu",
    "title": "Q16-Q27: truy vấn nghiệp vụ trên dữ liệu EduTrack",
    "body": [
     {
      "ul": [
       "**Q16** Học phí phải thu của từng học sinh = tổng học phí/buổi của những buổi có mặt. (8 dòng)",
       "**Q17** Công nợ từng học sinh: phải thu, đã đóng, còn nợ (số âm = đã đóng trước); học sinh không có số liệu hiện 0. (9 dòng)",
       "**Q18** Tỷ lệ chuyên cần (%) của từng lớp, làm tròn 1 chữ số. (4 dòng)",
       "**Q19** Danh sách lượt vắng mặt: tên học sinh, lớp, ngày học, ghi chú. (4 dòng)",
       "**Q20** Số học sinh khác nhau mà mỗi gia sư phụ trách qua các lớp. (2 dòng)",
       "**Q21** Top 3 học sinh đóng học phí nhiều nhất. (3 dòng)",
       "**Q22** Với mỗi môn, lớp có học phí/buổi cao nhất. (3 dòng)",
       "**Q23** Với mỗi học sinh có điểm danh, ngày có mặt gần nhất. (8 dòng)",
       "**Q24** Những tháng có tổng thu lớn hơn 1.000.000đ. (1 dòng)",
       "**Q25** Với mỗi học sinh đang học: danh sách tên các lớp nối bằng dấu |. (8 dòng)",
       "**Q26** Phân loại học sinh theo tổng đã đóng: 'chua dong', 'duoi 1 trieu', 'tu 1 trieu'. (9 dòng)",
       "**Q27** Danh bạ liên hệ gồm gia sư và phụ huynh học sinh active (loai, id, ten, sdt), gia sư đứng trước, bằng UNION ALL. (9 dòng)"
      ]
     }
    ]
   },
   {
    "tag": "Mẫu",
    "title": "Q28-Q30 trên payments_big và các bẫy",
    "body": [
     {
      "ul": [
       "**Q28** Tổng tiền theo phương thức, từ lớn đến nhỏ. (3 dòng)",
       "**Q29** Tổng tiền và số phiếu theo từng tháng của năm 2026. (11 dòng)",
       "**Q30** 3 học sinh có tổng tiền lớn nhất; dùng id nhỏ hơn để phá thế hòa. (3 dòng)"
      ]
     },
     {
      "tbl": [
       [
        "Hiện tượng",
        "Nguyên nhân",
        "Cách xử lý"
       ],
       [
        "Q17 ra tổng sai, lớn gấp nhiều lần",
        "JOIN nhiều bảng trước rồi mới SUM",
        "Gom nhóm payments và attendance riêng (subquery) rồi mới LEFT JOIN"
       ],
       [
        "Q18 ra 0 hoặc 100 tròn trịa",
        "Chia hai số nguyên",
        "Nhân 100.0 (numeric) trước khi chia"
       ],
       [
        "Q21, Q30 lệch đáp án",
        "Hòa điểm nhưng khác thứ tự",
        "Thêm khóa phá thế hòa vào ORDER BY"
       ],
       [
        "payments_big already exists",
        "Đã chạy một lần",
        "DROP TABLE payments_big; rồi chạy lại"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 13)",
    "body": [
     "Làm Q16-Q30, lưu sql/day13_practice_big.sql và sql/day13_queries.sql.",
     {
      "ul": [
       "Hoàn thành ít nhất 12/15 câu Q16-Q30.",
       "Giải thích được vì sao Q17 phải gom nhóm từng bảng trước khi JOIN.",
       "Biết dùng generate_series để sinh dữ liệu thử.",
       "Đo thời gian truy vấn trên payments_big bằng \\timing để so sánh với khi có index ở Giai đoạn 3."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "SELECT generate_series(1, 5) trả về gì?",
    "5 dòng với các giá trị 1, 2, 3, 4, 5",
    [
     "Một dòng chứa mảng",
     "Giá trị 5",
     "Lỗi vì thiếu FROM"
    ],
    "Hàm sinh một dãy giá trị, mỗi giá trị một dòng."
   ],
   [
    "Vì sao Q17 (công nợ) phải gom nhóm payments và attendance riêng trước khi LEFT JOIN?",
    "JOIN nhiều bảng 1-n rồi SUM sẽ nhân dòng và tính sai tổng",
    [
     "Để dùng được index",
     "Vì LEFT JOIN không dùng được với SUM",
     "Để tránh lỗi cú pháp"
    ],
    "Gom nhóm từng bảng xuống một dòng cho mỗi học sinh rồi mới JOIN."
   ],
   [
    "Q18 (tỷ lệ chuyên cần) ra toàn 0 hoặc 100 tròn trịa. Sửa thế nào?",
    "Nhân 100.0 (numeric) trước khi chia để tránh chia số nguyên",
    [
     "Đổi sang ORDER BY",
     "Dùng DISTINCT",
     "Dùng LIMIT 1"
    ],
    "Chia hai số nguyên cho kết quả nguyên."
   ],
   [
    "Bảng tạo bằng CREATE TABLE payments_big AS SELECT ... có ràng buộc không?",
    "Không: không có khóa chính hay ràng buộc nào, chỉ để luyện tập",
    [
     "Có khóa chính tự động",
     "Có khóa ngoại tới students",
     "Có CHECK cho amount"
    ],
    "Bảng luyện tập tách riêng, không đụng vào dữ liệu thật."
   ],
   [
    "Vì sao có +1 trong (ARRAY['cash', 'transfer', 'momo'])[(i % 3) + 1]?",
    "Chỉ số mảng trong SQL bắt đầu từ 1, còn i % 3 cho 0..2",
    [
     "Để tránh chia cho 0",
     "Để mảng có 4 phần tử",
     "Vì i bắt đầu từ 0"
    ],
    "Thiếu +1 sẽ cho giá trị NULL ở chỉ số 0."
   ],
   [
    "Khi hai học sinh hòa tổng tiền (Q21, Q30), để kết quả ổn định cần làm gì?",
    "Thêm khóa phá thế hòa (ví dụ id nhỏ hơn) vào ORDER BY",
    [
     "Dùng DISTINCT",
     "Tăng LIMIT",
     "Không cần làm gì"
    ],
    "Hòa điểm nhưng khác thứ tự sẽ làm kết quả lệch đáp án."
   ]
  ]
 },
 {
  "day": 14,
  "short": "Ngày 14: Ôn tập và kiểm tra",
  "title": "PostgreSQL ngày 14: ôn tập, bài kiểm tra và chuẩn bị Giai đoạn 2",
  "dek": "Bản đồ kiến thức Giai đoạn 1, bài kiểm tra lý thuyết 10 câu, bài thực hành T1-T5 trong 60 phút, sao lưu bài làm.",
  "theory": [
   {
    "tag": "Tổng kết",
    "title": "Bản đồ kiến thức Giai đoạn 1",
    "body": [
     {
      "tbl": [
       [
        "Nhóm",
        "Nội dung cốt lõi",
        "Dấu hiệu bạn đã nắm"
       ],
       [
        "Môi trường",
        "Docker, psql, DBeaver, múi giờ",
        "Dựng lại DB từ đầu trong 10 phút"
       ],
       [
        "Kiểu dữ liệu",
        "numeric cho tiền, timestamptz, text/varchar, boolean",
        "Giải thích được chọn kiểu cho từng cột"
       ],
       [
        "DML",
        "INSERT/UPDATE/DELETE/RETURNING, transaction cơ bản",
        "Không bao giờ quên WHERE"
       ],
       [
        "SELECT",
        "WHERE, ORDER BY, LIMIT, CASE, COALESCE, NULL",
        "Nói được logic ba giá trị"
       ],
       [
        "Tổng hợp",
        "GROUP BY, HAVING, FILTER, date_trunc",
        "Viết báo cáo theo tháng"
       ],
       [
        "JOIN",
        "INNER, LEFT, anti-join, nhân dòng",
        "Phát hiện SUM bị nhân"
       ],
       [
        "Subquery",
        "scalar, IN, EXISTS, derived table, UNION/EXCEPT",
        "Chọn EXISTS thay NOT IN"
       ],
       [
        "Ràng buộc",
        "NOT NULL, UNIQUE, CHECK, DEFAULT, FK, ON DELETE",
        "Chọn RESTRICT hay CASCADE có lý do"
       ],
       [
        "Thiết kế",
        "1NF-3NF, ERD, schema.sql",
        "Chuẩn hóa được bảng phẳng"
       ]
      ]
     }
    ]
   },
   {
    "tag": "Kiểm tra",
    "title": "Bài kiểm tra lý thuyết (10 câu)",
    "body": [
     "Tự trả lời bằng lời trước, rồi mới so với đáp án.",
     {
      "ul": [
       "Vì sao không dùng float cho tiền? Nên dùng kiểu gì?",
       "count(*) khác count(cột) thế nào?",
       "Vì sao WHERE cột = NULL không trả dòng nào? Viết đúng thế nào?",
       "WHERE và HAVING khác nhau ở đâu?",
       "LEFT JOIN khác INNER JOIN thế nào? Khi nào dùng LEFT?",
       "Vì sao NOT IN (subquery) nguy hiểm khi subquery có NULL?",
       "Nêu 4 loại ràng buộc và một ví dụ cho mỗi loại trong EduTrack.",
       "ON DELETE RESTRICT và ON DELETE CASCADE khác nhau thế nào? Khi nào dùng?",
       "PostgreSQL có tự tạo index cho cột khóa ngoại không? Hệ quả?",
       "Một bảng đạt 3NF nghĩa là gì?"
      ]
     },
     {
      "note": "Cách chấm: 9-10 câu đúng là xuất sắc; 7-8 là đạt; dưới 7 hãy đọc lại các ngày liên quan trước khi sang Giai đoạn 2.",
      "kind": "tip"
     }
    ]
   },
   {
    "tag": "Kiểm tra",
    "title": "Bài kiểm tra thực hành (5 bài, 60 phút)",
    "body": [
     "Đóng tài liệu, tự làm trong 60 phút. Mỗi bài trả lời bằng đúng một câu hoặc một khối lệnh SQL.",
     {
      "ul": [
       "**T1** Tạo bảng homework: id identity khóa chính; session_id khóa ngoại tới sessions (CASCADE); student_id khóa ngoại tới students (CASCADE); score numeric(3,1) có CHECK từ 0 đến 10; submitted_on date mặc định hôm nay; cặp (session_id, student_id) không được trùng. Thử trong BEGIN/ROLLBACK.",
       "**T2** Liệt kê học sinh có đúng một lớp và chưa vắng buổi nào (dùng EXISTS hoặc NOT EXISTS).",
       "**T3** Với mỗi gia sư, tính doanh thu lý thuyết = tổng học phí/buổi của các lượt có mặt ở các lớp gia sư đó.",
       "**T4** Tìm học sinh có tổng đã đóng lớn hơn tổng phải thu (đã đóng trước), dùng subquery trong FROM cho cả hai vế.",
       "**T5** Viết ALTER TABLE thêm cột email varchar(120) cho students kèm ràng buộc UNIQUE (cho phép NULL) và kiểm tra bằng \\d. Thử trong BEGIN/ROLLBACK."
      ]
     }
    ]
   },
   {
    "tag": "Quy trình",
    "title": "Sao lưu bài làm và chuẩn bị Giai đoạn 2",
    "body": [
     {
      "pre": [
       "cd ~/postgres-learning",
       "docker exec pg-edutrack pg_dump -U duongpd -Fc edutrack > edutrack_giai_doan1.dump",
       "git init",
       "git add sql/ compose.yaml",
       "git commit -m \"Giai doan 1: schema va bai tap PostgreSQL\""
      ],
      "cap": "-Fc là định dạng custom (nén, gồm cả dữ liệu), khôi phục bằng pg_restore"
     },
     "Các chủ đề được nhắc là sẽ học sau: transaction và materialized view, jsonb và array (Giai đoạn 2); index, EXPLAIN, keyset pagination và extension unaccent (Giai đoạn 3)."
    ]
   },
   {
    "tag": "Bài tập",
    "title": "Bài tập tự làm (Ngày 14)",
    "body": [
     {
      "ul": [
       "Trả lời 10 câu lý thuyết bằng lời của mình, rồi tự chấm.",
       "Làm T1-T5 trong 60 phút, không mở tài liệu.",
       "Sao lưu database và commit thư mục sql/ lên git.",
       "Dựng lại toàn bộ database từ các file sql/ trên một database trống để chắc chắn bộ script đầy đủ."
      ]
     }
    ]
   }
  ],
  "quiz": [
   [
    "Vì sao không dùng float cho tiền, nên dùng kiểu gì?",
    "Float có sai số nhị phân (0.1 + 0.2 ≠ 0.3); dùng numeric(12,2)",
    [
     "Float chiếm nhiều bộ nhớ; dùng text",
     "Float không có số thập phân; dùng integer luôn",
     "PostgreSQL không hỗ trợ float"
    ],
    "Sai số nhỏ cộng dồn làm tổng tiền lệch."
   ],
   [
    "count(*) khác count(cột) ở điểm nào?",
    "count(*) đếm mọi dòng; count(cột) bỏ qua dòng mà cột là NULL",
    [
     "count(cột) đếm mọi dòng",
     "Giống hệt nhau",
     "count(*) bỏ qua NULL"
    ],
    "Đây là nguồn sai số phổ biến trong báo cáo."
   ],
   [
    "WHERE và HAVING khác nhau thế nào?",
    "WHERE lọc dòng trước khi gom nhóm; HAVING lọc nhóm sau khi gom và dùng được hàm tổng hợp",
    [
     "HAVING lọc dòng, WHERE lọc nhóm",
     "Hai mệnh đề giống nhau",
     "WHERE dùng cho số, HAVING dùng cho chuỗi"
    ],
    "Điều kiện lọc được bằng WHERE nên để ở WHERE."
   ],
   [
    "LEFT JOIN khác INNER JOIN thế nào, khi nào dùng LEFT?",
    "LEFT giữ mọi dòng bảng trái (bên phải không khớp là NULL); dùng khi cần giữ dòng thiếu dữ liệu, như lớp chưa có học sinh",
    [
     "LEFT chỉ lấy dòng khớp ở cả hai bảng",
     "LEFT nhanh hơn INNER trong mọi trường hợp",
     "Hai loại giống nhau"
    ],
    "INNER JOIN chỉ giữ dòng có cặp khớp."
   ],
   [
    "Vì sao NOT IN (subquery) nguy hiểm khi subquery có NULL?",
    "Kết quả không xác định với mọi dòng nên thường trả về rỗng; dùng NOT EXISTS",
    [
     "NOT IN chạy rất chậm",
     "NOT IN không dùng được với số",
     "NOT IN luôn trả về mọi dòng"
    ],
    "NOT EXISTS không có bẫy này."
   ],
   [
    "ON DELETE RESTRICT và CASCADE khác nhau thế nào?",
    "RESTRICT chặn xóa cha khi còn con; CASCADE xóa luôn các dòng con",
    [
     "RESTRICT xóa cha và con; CASCADE chặn",
     "Giống nhau",
     "CASCADE chỉ dùng cho khóa chính"
    ],
    "RESTRICT cho dữ liệu quan trọng như học phí; CASCADE cho dữ liệu phụ thuộc như điểm danh."
   ],
   [
    "PostgreSQL có tự tạo index cho cột khóa ngoại không, hệ quả là gì?",
    "Không; phải tự tạo index, nếu không JOIN và xóa dòng cha phải quét cả bảng con",
    [
     "Có, luôn tự tạo",
     "Có, nhưng chỉ khi dùng CASCADE",
     "Không bao giờ cần index"
    ],
    "PRIMARY KEY và UNIQUE mới tự có index."
   ],
   [
    "Bảng đạt 3NF nghĩa là gì?",
    "Đạt 2NF và không có cột không khóa phụ thuộc bắc cầu qua cột không khóa khác",
    [
     "Bảng có đúng ba cột",
     "Mọi cột đều là khóa ngoại",
     "Không có cột nào cho phép NULL"
    ],
    "Mỗi cột không khóa phụ thuộc vào khóa, toàn bộ khóa và chỉ khóa."
   ]
  ]
 }
];
DATA.forEach(function (d) {
  C.lessons.push({
    id: 'pgx' + d.day, group: GROUP, short: d.short, title: d.title, dek: d.dek,
    theory: d.theory, quiz: C.QZ(200 + d.day, d.quiz),
    lab: { host: 'vps', user: 'haidangphan', items: [] }, debugs: []
  });
});
})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
