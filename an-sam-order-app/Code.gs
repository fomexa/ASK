/**
 * AN SÂM KOREA — Sổ đơn hàng
 * Google Apps Script Web App ghi đơn hàng thẳng vào Google Sheet hiện tại.
 *
 * Cách cài: xem file HUONG-DAN.md
 *
 * Dòng dưới giới hạn quyền: app chỉ được đọc/ghi đúng file Google Sheet này. Không xoá.
 * @OnlyCurrentDoc
 */

const CONFIG = {
  SHEET_NAME: 'Khách hàng | Tổng hợp chi tiết', // tên tab chứa chi tiết đơn hàng
  PIN: '1234',        // ĐỔI mã này. Để '' nếu không muốn hỏi mã khi mở app.
  DONE_MARK: 'Xong',  // giá trị ghi vào cột A cho mỗi dòng mới
  IMAGE_SHEET: 'Ảnh sản phẩm', // (tuỳ chọn) tab đổi/thêm ảnh: cột A = Tên hàng, cột B = link ảnh https://
  TITLE: 'An Sâm · Sổ đơn hàng'
};

// Tên tiêu đề cột có thể có trong sheet (không phân biệt hoa thường, xuống dòng).
const FIELDS = {
  status:   ['ctrl shift v', 'trạng thái'],
  stt:      ['stt'],
  year:     ['yeah', 'year', 'năm'],
  month:    ['month', 'tháng'],
  day:      ['day', 'ngày'],
  name:     ['tên', 'tên khách', 'khách hàng'],
  visits:   ['số ngày mua'],
  address:  ['địa chỉ'],
  relation: ['quan hệ'],
  phone:    ['sđt', 'số điện thoại'],
  product:  ['tên hàng', 'sản phẩm'],
  list:     ['giá niêm yết'],
  qty:      ['sl', 'số lượng'],
  unit:     ['đơn vị'],
  total:    ['thành tiền'],
  paid:     ['thanh toán'],
  method:   ['loại'],
  unitCost: ['giá nhập 1 đơn vị', 'giá nhập'],
  cost:     ['tổng giá nhập'],
  profit:   ['lợi nhuận'],
  note:     ['ghi chú'],
  info:     ['ttin khách hàng', 'thông tin khách hàng'],
  purpose:  ['mục đích'],
  forWhom:  ['mua cho ai'],
  health:   ['vấn đề sức khoẻ đang gặp phải', 'vấn đề sức khỏe đang gặp phải', 'vấn đề sức khoẻ', 'vấn đề sức khỏe']
};
// Vị trí mặc định (A=1) nếu không tìm thấy dòng tiêu đề.
const FALLBACK = { status: 1, stt: 2, year: 3, month: 4, day: 5, name: 6, visits: 7, address: 8, relation: 9, phone: 10,
  product: 11, list: 12, qty: 13, unit: 14, total: 15, paid: 16, method: 17, unitCost: 18, cost: 19, profit: 20,
  note: 21, info: 22, purpose: 23, forWhom: 24, health: 25 };
const REQUIRED = ['year', 'month', 'day', 'name', 'product', 'qty', 'total'];
// Cột tính toán: nếu ô đích đã có công thức thì giữ công thức, không ghi đè.
// Giá nhập/lợi nhuận ghi bằng số, không giữ công thức: sau này sửa BẢNG GIÁ SẢN PHẨM thì lãi của đơn cũ không bị đổi theo.
const KEEP_FORMULA = ['stt', 'visits'];

/* ---------------- Web app ---------------- */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(CONFIG.TITLE)
    .setFaviconUrl('https://ansamkorea.com/wp-content/uploads/2026/04/An-Sam-Korea-logo-300x300.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
}

function getData(pin) {
  checkPin_(pin);
  const sh = sheet_();
  return payload_(sh, layout_(sh));
}

function addOrder(pin, order) {
  checkPin_(pin);
  const o = validate_(order);
  return withLock_(function () {
    const sh = sheet_();
    const L = layout_(sh);
    const rows = readRows_(sh, L);

    // Ghi ngay dưới đơn hợp lệ cuối cùng. Các dòng kéo sẵn công thức và dòng ghi chú khách hỏi mua ở cuối sheet không tính là đơn.
    const start = rows.reduce(function (m, r) { return Math.max(m, r.r); }, L.headerRow) + 1;
    const count = o.items.length;
    // Nếu các dòng sắp ghi đã có tên hoặc sản phẩm (ví dụ dòng ghi chú) thì chèn dòng mới, không ghi đè.
    const free = Math.max(0, Math.min(count, sh.getMaxRows() - start + 1));
    let blank = 0;
    if (free) {
      const names = sh.getRange(start, L.col.name, free, 1).getValues();
      const prods = sh.getRange(start, L.col.product, free, 1).getValues();
      while (blank < free && !String(names[blank][0]).trim() && !String(prods[blank][0]).trim()) blank++;
    }
    if (blank < count) sh.insertRowsAfter(start + blank - 1, count - blank);

    let stt = 0;
    rows.forEach(function (r) { if (r.stt > stt) stt = r.stt; });
    const key = norm_(o.customer.name);
    const dates = {};
    rows.forEach(function (r) { if (norm_(r.name) === key) dates[r.date] = true; });
    dates[o.date] = true;
    const visits = Object.keys(dates).length;

    const range = sh.getRange(start, 1, count, L.lastCol);
    const values = range.getValues();
    const formulas = range.getFormulas();
    const out = values.map(function (row, i) {
      return row.map(function (v, j) { return formulas[i][j] || v; });
    });

    const ymd = o.date.split('-').map(Number);
    const paid = o.pay === 'gift' ? 'Biếu tặng' : (o.pay === 'debt' ? 'No' : 'Yes');
    const method = o.pay === 'bank' ? 'Bank' : (o.pay === 'cash' ? 'Cash' : '');

    o.items.forEach(function (it, i) {
      const cost = it.unitCost * it.qty;
      const first = i === 0;
      const put = function (field, value) {
        const c = L.col[field];
        if (!c) return;
        if (KEEP_FORMULA.indexOf(field) >= 0 && formulas[i][c - 1]) return;
        out[i][c - 1] = value;
      };
      put('status', CONFIG.DONE_MARK);
      put('stt', stt + 1 + i);
      put('year', ymd[0]);
      put('month', ymd[1]);
      put('day', serial_(ymd));
      put('name', text_(o.customer.name));
      put('visits', visits);
      put('address', text_(o.customer.address));
      put('relation', text_(o.customer.relation));
      put('phone', text_(o.customer.phone));
      put('product', text_(it.product));
      put('list', it.list);
      put('qty', it.qty);
      put('unit', text_(it.unit));
      put('total', it.total);
      put('paid', paid);
      put('method', method);
      put('unitCost', it.unitCost);
      put('cost', cost);
      put('profit', it.total - cost);
      if (first) {
        put('note', text_(o.note));
        put('purpose', text_(o.purpose));
        put('forWhom', text_(o.forWhom));
        put('health', text_(o.health));
      }
    });
    range.setValues(out);
    // Cột Day lưu ngày đầy đủ, chỉ hiện số ngày — giống các dòng cũ và để công thức "Số ngày mua" đếm đúng.
    sh.getRange(start, L.col.day, count, 1).setNumberFormat('dd');
    SpreadsheetApp.flush();
    return payload_(sh, L);
  });
}

/** Đánh dấu các dòng của một đơn là đã thu tiền. refs: [{r, name, product, total}] */
function setPaid(pin, refs, method) {
  checkPin_(pin);
  return withLock_(function () {
    const sh = sheet_();
    const L = layout_(sh);
    verifyRefs_(sh, L, refs);
    refs.forEach(function (ref) {
      if (L.col.paid) sh.getRange(ref.r, L.col.paid).setValue('Yes');
      if (L.col.method) sh.getRange(ref.r, L.col.method).setValue(method === 'cash' ? 'Cash' : 'Bank');
    });
    SpreadsheetApp.flush();
    return payload_(sh, L);
  });
}

/** Xoá các dòng của một đơn. Kiểm tra lại nội dung trước khi xoá để không xoá nhầm. */
function deleteOrder(pin, refs) {
  checkPin_(pin);
  return withLock_(function () {
    const sh = sheet_();
    const L = layout_(sh);
    verifyRefs_(sh, L, refs);
    refs.map(function (x) { return x.r; })
      .sort(function (a, b) { return b - a; })
      .forEach(function (r) { sh.deleteRow(r); });
    SpreadsheetApp.flush();
    return payload_(sh, L);
  });
}

/** Chạy hàm này trong trình soạn thảo để kiểm tra app đã nhận đúng sheet và cột chưa. */
function kiemTra() {
  const sh = sheet_();
  const L = layout_(sh);
  const rows = readRows_(sh, L);
  Logger.log('Tab: ' + sh.getName() + ' | Dòng tiêu đề: ' + L.headerRow + ' | Số dòng đơn: ' + rows.length);
  Object.keys(FIELDS).forEach(function (f) {
    Logger.log((L.col[f] ? colName_(L.col[f]) : '—') + '  ←  ' + f);
  });
  if (rows.length) Logger.log('Dòng cuối: ' + JSON.stringify(rows[rows.length - 1]));

  // Các dòng app không tính được: cần sửa tay trong sheet.
  const last = sh.getLastRow();
  if (last <= L.headerRow) return;
  const vals = sh.getRange(L.headerRow + 1, 1, last - L.headerRow, L.lastCol).getValues();
  const ok = {};
  rows.forEach(function (r) { ok[r.r] = true; });
  vals.forEach(function (row, i) {
    const r = L.headerRow + 1 + i;
    const name = String(row[L.col.name - 1]).trim(), product = String(row[L.col.product - 1]).trim();
    if (!name && !product) return;
    if (!ok[r]) Logger.log('⚠ Dòng ' + r + ' bị bỏ qua (thiếu hoặc sai ngày/tên/sản phẩm): ' + name + ' – ' + product);
    else if (['total', 'cost', 'profit'].some(function (f) { return L.col[f] && /^#/.test(String(row[L.col[f] - 1])); })) {
      Logger.log('⚠ Dòng ' + r + ' có ô lỗi (#REF!…), lãi đang tính là 0: ' + name + ' – ' + product);
    }
  });
}

/* ---------------- Helpers ---------------- */

function sheet_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) throw new Error('Không tìm thấy tab "' + CONFIG.SHEET_NAME + '". Kiểm tra CONFIG.SHEET_NAME trong Code.gs.');
  return sh;
}

function checkPin_(pin) {
  if (CONFIG.PIN && String(pin || '') !== String(CONFIG.PIN)) throw new Error('PIN_SAI');
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Có người khác đang lưu đơn. Thử lại sau vài giây.');
  try { return fn(); } finally { lock.releaseLock(); }
}

function layout_(sh) {
  const lastCol = Math.max(sh.getLastColumn(), 25);
  const scan = Math.min(10, Math.max(1, sh.getLastRow()));
  const top = sh.getRange(1, 1, scan, lastCol).getValues();
  let headerRow = 0;
  for (let i = 0; i < top.length && !headerRow; i++) {
    if (top[i].some(function (v) { return headerKey_(v) === 'tên hàng'; })) headerRow = i + 1;
  }
  const col = {};
  if (headerRow) {
    const head = top[headerRow - 1].map(headerKey_);
    Object.keys(FIELDS).forEach(function (f) {
      const idx = head.findIndex(function (h) { return FIELDS[f].indexOf(h) >= 0; });
      if (idx >= 0) col[f] = idx + 1;
    });
  } else {
    headerRow = 2;
    Object.keys(FALLBACK).forEach(function (f) { col[f] = FALLBACK[f]; });
  }
  const missing = REQUIRED.filter(function (f) { return !col[f]; });
  if (missing.length) throw new Error('Thiếu cột bắt buộc trong sheet: ' + missing.join(', '));
  return { headerRow: headerRow, col: col, lastCol: lastCol };
}

function readRows_(sh, L) {
  const last = sh.getLastRow();
  if (last <= L.headerRow) return [];
  const vals = sh.getRange(L.headerRow + 1, 1, last - L.headerRow, L.lastCol).getValues();
  const get = function (row, f) { return L.col[f] ? row[L.col[f] - 1] : ''; };
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  const out = [];
  vals.forEach(function (row, i) {
    const name = String(get(row, 'name')).trim();
    const product = String(get(row, 'product')).trim();
    let y = get(row, 'year'), m = get(row, 'month'), d = get(row, 'day');
    if (y instanceof Date) y = y.getFullYear();
    if (m instanceof Date) m = m.getMonth() + 1;
    if (d instanceof Date) d = Utilities.formatDate(d, tz, 'd'); // theo múi giờ của sheet, tránh lệch 1 ngày
    y = num_(y); m = num_(m); d = num_(d);
    if (!name || !product || y < 2000 || m < 1 || m > 12 || d < 1 || d > 31) return;
    let q = get(row, 'qty');
    // Gõ "1/2" (nửa hộp) thì Google Sheets tự đổi thành ngày 1 tháng 2: đọc ngược lại thành 0,5.
    if (q instanceof Date) q = Number(Utilities.formatDate(q, tz, 'd')) / Number(Utilities.formatDate(q, tz, 'M'));
    const qty = num_(q) || 1;
    const total = num_(get(row, 'total'));
    const unitCost = num_(get(row, 'unitCost'));
    const costCell = get(row, 'cost');
    const cost = costCell === '' ? unitCost * qty : num_(costCell);
    const profitCell = get(row, 'profit');
    out.push({
      r: L.headerRow + 1 + i,
      stt: num_(get(row, 'stt')),
      date: y + '-' + pad_(m) + '-' + pad_(d),
      name: name,
      relation: str_(get(row, 'relation')),
      phone: str_(get(row, 'phone')),
      address: str_(get(row, 'address')),
      product: product,
      unit: str_(get(row, 'unit')),
      list: num_(get(row, 'list')),
      qty: qty,
      total: total,
      paid: str_(get(row, 'paid')),
      method: str_(get(row, 'method')),
      unitCost: unitCost,
      cost: cost,
      profit: profitCell === '' ? total - cost : num_(profitCell),
      note: str_(get(row, 'note')),
      forWhom: str_(get(row, 'forWhom')),
      health: str_(get(row, 'health'))
    });
  });
  return out;
}

function payload_(sh, L) {
  const gid = sh.getSheetId(); // link mở đúng tab đơn hàng, cho nút "Sheet" trên đầu app
  const url = SpreadsheetApp.getActive().getUrl().split('#')[0].split('?')[0] + '?gid=' + gid + '#gid=' + gid;
  return { ok: true, sheet: sh.getName(), url: url, rows: readRows_(sh, L), images: readImages_() };
}

/** Đọc tab "Ảnh sản phẩm" (nếu có): cột A tên hàng, cột B link ảnh. */
function readImages_() {
  const out = {};
  const sh = SpreadsheetApp.getActive().getSheetByName(CONFIG.IMAGE_SHEET);
  if (!sh || sh.getLastRow() < 1) return out;
  sh.getRange(1, 1, sh.getLastRow(), 2).getValues().forEach(function (row) {
    const name = String(row[0] || '').trim();
    const url = String(row[1] || '').trim();
    if (name && /^https:\/\//i.test(url)) out[name] = url;
  });
  return out;
}

function verifyRefs_(sh, L, refs) {
  if (!Array.isArray(refs) || !refs.length || refs.length > 50) throw new Error('Đơn không hợp lệ.');
  refs.forEach(function (ref) {
    const r = Number(ref.r);
    if (!(r > L.headerRow) || r > sh.getLastRow()) throw new Error('Dữ liệu đã thay đổi. Bấm tải lại rồi thử lại.');
    const name = sh.getRange(r, L.col.name).getValue();
    const product = sh.getRange(r, L.col.product).getValue();
    const total = num_(sh.getRange(r, L.col.total).getValue());
    if (norm_(name) !== norm_(ref.name) || norm_(product) !== norm_(ref.product) || total !== Number(ref.total)) {
      throw new Error('Dữ liệu trong sheet đã thay đổi. Bấm tải lại rồi thử lại.');
    }
  });
}

function validate_(o) {
  if (!o || typeof o !== 'object') throw new Error('Đơn không hợp lệ.');
  const name = String((o.customer && o.customer.name) || '').trim();
  if (!name) throw new Error('Chưa có tên khách.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(o.date))) throw new Error('Ngày không hợp lệ.');
  if (!Array.isArray(o.items) || !o.items.length || o.items.length > 30) throw new Error('Đơn phải có từ 1 đến 30 sản phẩm.');
  const items = o.items.map(function (it) {
    const x = {
      product: String(it.product || '').trim(),
      unit: String(it.unit || '').trim(),
      list: Math.round(Number(it.list) || 0),
      qty: Number(it.qty) || 0,
      total: Math.round(Number(it.total) || 0),
      unitCost: Math.round(Number(it.unitCost) || 0)
    };
    if (!x.product) throw new Error('Có sản phẩm chưa có tên.');
    if (!(x.qty > 0) || x.qty > 1000) throw new Error('Số lượng không hợp lệ: ' + x.product);
    if (x.total < 0 || x.list < 0 || x.unitCost < 0) throw new Error('Giá không hợp lệ: ' + x.product);
    return x;
  });
  const pay = ['bank', 'cash', 'debt', 'gift'].indexOf(o.pay) >= 0 ? o.pay : 'bank';
  const c = o.customer || {};
  return {
    date: String(o.date), pay: pay, items: items,
    customer: { name: name, relation: c.relation || '', phone: c.phone || '', address: c.address || '' },
    note: o.note || '', purpose: o.purpose || '', forWhom: o.forWhom || '', health: o.health || ''
  };
}

function text_(s) {
  s = String(s == null ? '' : s).trim().slice(0, 500);
  if (!s) return '';
  // Giữ nguyên dạng chữ: số điện thoại (giữ số 0 đầu), chuỗi bắt đầu bằng = + - @
  if (/^[=+\-@]/.test(s) || /^[\d\s.()]+$/.test(s)) return "'" + s;
  return s;
}
function str_(v) { return v === null || v === undefined ? '' : String(v).trim(); }
/** Số thứ tự ngày của Google Sheets (không phụ thuộc múi giờ). */
function serial_(ymd) { return Math.round((Date.UTC(ymd[0], ymd[1] - 1, ymd[2]) - Date.UTC(1899, 11, 30)) / 86400000); }
function pad_(n) { return (n < 10 ? '0' : '') + n; }
function num_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (v === '' || v === null || v === undefined) return 0;
  let s = String(v).replace(/[^\d,.\-]/g, '');
  s = s.replace(/[.,](?=\d{3}(?:\D|$))/g, '').replace(',', '.');
  const n = Number(s);
  return isFinite(n) ? n : 0;
}
function headerKey_(v) { return String(v || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); }
function norm_(v) {
  return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}
function colName_(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
