(function (G) {
'use strict';
/* Nhóm "Cơ sở dữ liệu": helper dùng chung cho ba bài PostgreSQL (pg1–pg3). Postgres chạy trong container tutor-postgres của dự án. */
var V = G.VPS, C = G.COURSE, M = C.M;
var PG = C.PG = {};
PG.GROUP = 'Cơ sở dữ liệu';
PG.PASS_APP = 'Ab12cd34ef56';
PG.HBA = ['# TYPE  DATABASE  USER  ADDRESS        METHOD', 'local   all       all                    trust', 'host    all       all   0.0.0.0/0        scram-sha-256', ''].join('\n');
PG.roles = function () {
  return { postgres: { super: true, login: true, pw: 'Pg-Super-9xK2' }, app: { super: true, login: true, pw: PG.PASS_APP } };
};
/* Dựng VPS + ~/tutor/gateway (compose chuẩn của dự án) rồi nạp mô hình Postgres: database tutor_db, role postgres và app. */
PG.setup = function (s, o) {
  o = o || {};
  C.vpsBase(s);
  C.gateway(s, { up: true, env: o.env, db: { initialized: true, password: PG.PASS_APP, user: 'app', hasData: true } });
  var d = s.home + '/tutor/gateway/pg';
  s.fs.mkdirp(d, s.user);
  V.pgInit(s, { owner: s.user, hbaPath: d + '/pg_hba.conf', hba: o.hba || PG.HBA, roles: o.roles || PG.roles() });
  s.W.pg.dbs = ['postgres', 'tutor_db'];
  if (o.extra) o.extra(s);
};
/* Thêm mục bài học vào đúng vị trí: sau bài `after` (nếu có), mặc định sau c7 (nhóm Vận hành) */
PG.insert = function (D, after) {
  var idx = -1;
  C.lessons.forEach(function (l, i) { if (l.id === after) idx = i; });
  C.lessons.splice(idx + 1, 0, D);
};
PG.has = function (s, role) { return !!(s.W.pg && s.W.pg.roles[role]); };
PG.grant = function (s, role, re) { return !!(s.W.pg && s.W.pg.grants[role] && s.W.pg.grants[role].some(function (g) { return re.test(g); })); };
/* Lệnh được lưu trong lịch sử đã bỏ dấu nháy, nên so khớp với regex không có dấu nháy */
PG.OKQ = function (re) { return function (s) { return s.hist.some(function (h) { return h.code === 0 && re.test(String(h.cmd).replace(/["']/g, '')); }); }; };
PG.ran = function (s, re) { return s.hist.some(function (h) { return h.code === 0 && re.test(h.cmd); }); };
})(typeof globalThis !== 'undefined' ? globalThis : this);
export {};
