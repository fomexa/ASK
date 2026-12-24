# An Sâm · Sổ đơn hàng — Hướng dẫn cài đặt (10 phút)

App nhập đơn trên điện thoại. Mỗi đơn được ghi thẳng vào tab **"Khách hàng | Tổng hợp chi tiết"** trong file Google Sheet hiện tại, đúng các cột đang dùng (Năm, Tháng, Ngày, Tên, Tên hàng, Giá niêm yết, SL, Thành tiền, Thanh toán, Loại, Giá nhập, Lợi nhuận…). Tab "Doanh Thu - Lợi nhuận" và các công thức cũ vẫn chạy như trước.

## Trước khi bắt đầu
- **Nên thử trên bản sao trước:** File → Tạo bản sao, cài app lên bản sao, nhập thử 2–3 đơn, xem dòng mới có đúng cột không. Ổn rồi mới cài lên file thật.

## Bước 1 — Dán code
1. Mở Google Sheet → menu **Tiện ích mở rộng → Apps Script**.
2. Trong file `Code.gs`: xoá hết nội dung cũ, dán toàn bộ nội dung file **Code.gs**.
3. Bấm dấu **+** cạnh "Tệp" → **HTML** → đặt tên đúng là `Index` (không gõ đuôi .html) → dán toàn bộ nội dung file **Index.html**.
4. Trong `Code.gs`, đổi dòng `PIN: '1234'` thành mã của bạn (ví dụ `'2580'`). Để `''` nếu không cần mã.
5. Bấm 💾 **Lưu**.

## Bước 2 — Kiểm tra
1. Chọn hàm **kiemTra** ở thanh trên cùng → bấm **Chạy** → cấp quyền (Xem lại quyền → chọn tài khoản → Nâng cao → Đi tới… → Cho phép).
2. Mở **Nhật ký thực thi**: phải thấy "Dòng tiêu đề: 2", số dòng đơn khoảng 325, và từng cột được ghép đúng chữ cái (ví dụ `K ← product`, `O ← total`).
3. Dòng nào có dấu **⚠** là dòng app không tính được (sai ngày hoặc có ô `#REF!`): sửa trong sheet rồi chạy lại.

## Bước 3 — Triển khai thành web app
1. **Triển khai → Tùy chọn triển khai mới** → biểu tượng ⚙ → **Ứng dụng web**.
2. *Thực thi với tư cách:* **Tôi**. *Người có quyền truy cập:* **Bất kỳ ai có Tài khoản Google** (hoặc **Bất kỳ ai** nếu người nhà không dùng Gmail; khi đó nhớ đặt PIN).
3. Bấm **Triển khai** → copy **URL ứng dụng web**.

## Bước 4 — Đưa ra màn hình điện thoại
- Mở URL bằng Chrome (Android) hoặc Safari (iPhone) → menu **Thêm vào màn hình chính**. App sẽ có biểu tượng riêng như app thật.
- Gửi URL cho người nhà cùng nhập đơn. Họ nhập PIN một lần, app sẽ nhớ.

## Khi sửa code về sau
Mỗi lần sửa `Code.gs` hoặc `Index`: **Triển khai → Quản lý các bản triển khai → ✏ → Phiên bản: Phiên bản mới → Triển khai**. URL giữ nguyên.

## App ghi gì vào sheet
| Chọn trong app | Cột "Thanh toán" | Cột "Loại" |
|---|---|---|
| Chuyển khoản | Yes | Bank |
| Tiền mặt | Yes | Cash |
| Chưa trả | No | (trống) |
| Biếu tặng | Biếu tặng | (trống) |

- Cột A ghi "Xong", STT tự tăng, "Số ngày mua" tự đếm số ngày khách đã mua.
- Mỗi sản phẩm trong đơn là 1 dòng (giống cách bạn đang nhập).
- Ghi chú / Mua cho ai / Vấn đề sức khoẻ ghi ở dòng đầu tiên của đơn.
- Đơn mới ghi ngay dưới đơn cuối cùng, không ghi đè dòng ghi chú ở cuối sheet.
- STT / Số ngày mua: giữ công thức kéo sẵn. Giá nhập / Lợi nhuận: app ghi số, vì công thức cũ trỏ tới tab BẢNG GIÁ SẢN PHẨM không có trong file nên ra `#REF!`.
- Cột Doanh thu / Lợi nhuận ở tab **Doanh Thu - Lợi nhuận** là số gõ tay, không tự tăng theo đơn mới. Xem số mới nhất ở app: Đơn hàng → Bảng thống kê → Theo tháng.

## Ảnh sản phẩm
- 12 sản phẩm đã có sẵn ảnh, lấy từ kojamart.com (đã thu nhỏ và nhúng thẳng vào app nên tải nhanh, không phụ thuộc website).
- App tự nhận ảnh theo tên hàng (ví dụ tên có chữ "bổ gan" → ảnh Bổ gan), nên tên viết hơi khác vẫn ra đúng ảnh.
- **Sâm tươi** chưa có ảnh (Koja Mart không bán sâm tươi), app hiện chữ viết tắt "ST".
- **Thêm hoặc đổi ảnh không cần sửa code:** tạo tab tên **Ảnh sản phẩm**. Cột A ghi tên hàng (giống cột "Tên hàng"), cột B dán link ảnh bắt đầu bằng `https://`. Lấy link: mở ảnh trên web → chuột phải → "Sao chép địa chỉ hình ảnh". Bấm ↻ trên app để tải lại.

## Mẹo cho người mới dùng
- **Sheet** (nút xanh trên đầu app): mở đúng file Google Sheet mà app đang đọc, để đối chiếu số liệu. Người mở cần có quyền xem file.
- **Aa+** ở góc trên: phóng to chữ và nút cho dễ nhìn (app nhớ lựa chọn).
- Gõ tên khách quen → bấm **↻ Mua lại giống lần trước** để điền sẵn đúng các món lần trước, chỉ cần sửa số lượng.
- Mỗi món là một ô ảnh. Món có nhiều loại thì bấm vào ảnh, app hỏi bán **loại nào** (1 gói, hộp 5 gói, hộp 20 gói…). Chọn nhầm: bấm nút tên loại trong giỏ hàng để đổi.
- Số lượng: bấm **+** / **−** trong giỏ hàng. Bán nửa hộp / nửa ký: bấm **Lấy nửa hộp** / **Lấy nửa kg**.
- Cần loại chưa có (viên, vỉ, củ…): bấm **Loại khác…**, gõ 1 hộp chia được mấy cái, app tự tính giá, sửa được.
- Loại chưa bán lần nào có ghi "Giá tự chia từ hộp lớn". Muốn đặt giá khác: bấm **Loại khác…**, chọn đơn vị, gõ giá bán. Bán xong đơn đó, lần sau app dùng giá này.
- Muốn thêm loại cố định cho một món: sửa `FAMILIES` đầu phần script trong `Index`.
- Bước 2 hiện 12 món hay bán nhất. Món khác: bấm **Xem thêm** hoặc gõ tên để tìm.
- Giảm giá mặc định là **Không giảm**. Đổi mặc định: sửa `DEFAULT_DISCOUNT` trong `Index`.

## Tab Doanh thu: 4 khối, đọc từ trên xuống
1. **Bán được bao nhiêu?** Doanh thu, tiền lãi, tiền nhập hàng của khoảng đang chọn. "Tháng này" so với đúng số ngày đó của tháng trước.
2. **Cả năm ra sao?** Đủ T1 đến T12 như tab "Doanh Thu - Lợi nhuận", có tổng năm, tháng cao nhất và trung bình. Đổi sang **Theo quý**, hoặc **Theo năm** khi đã có từ 2 năm. Bấm vào một tháng/quý để xem riêng. **Xem bảng số đầy đủ** hiện số chính xác, % lãi, số đơn, biếu tặng.
3. **Cần chú ý** (luôn tính đến hôm nay): lâu chưa ghi đơn, đơn chưa thu tiền (bấm tên khách để ghi đã thu), khách quen lâu chưa quay lại (ẩn khi sheet thiếu đơn từ 30 ngày).
4. **Món nào bán chạy?** 5 món đứng đầu, gộp các loại gói/hộp của cùng một món.
- Biểu đồ từng ngày, từng loại hàng, thứ trong tuần, khách mua nhiều, tiền về đâu: bấm **Xem kỹ hơn** ở cuối trang.

## Tab Đơn hàng
- Đơn gập theo tháng, tháng mới nhất mở sẵn. Bấm vào tháng để mở hoặc gập.
- Chỉ đơn **Chưa trả** (vạch vàng) và **Biếu tặng** được tô nổi. Bấm **Chưa trả** để xem riêng.
- **Lọc:** thời gian, sản phẩm, tình trạng, cách trả tiền, quan hệ. Áp dụng cho cả danh sách và bảng.
- **Bảng:** xem dạng bảng, chọn Từng dòng · Theo ngày · Theo tháng · Theo khách · Theo sản phẩm. Mặc định hiện các cột chính, bấm **Hiện đủ cột** để xem hết. Bấm tiêu đề cột để sắp xếp.
- **Sao chép bảng** luôn lấy đủ cột, mở Google Sheet và dán (Ctrl+V).

## Cách app tính thống kê
- **Doanh thu** = tổng Thành tiền, **không tính** đơn Biếu tặng (Biếu tặng hiện riêng theo giá nhập).
- **Số đơn** = số cặp (ngày, khách) khác nhau.
- **Chưa thu tiền** = các dòng có Thanh toán là "No"/"Chưa".
- **Chi tiết từng loại hàng**: xếp theo doanh thu, số lượng hoặc tiền lãi, kèm % doanh thu của từng món.
- **Bán theo thứ trong tuần**: doanh thu trung bình mỗi Thứ 2…Chủ nhật (hiện khi chọn khoảng từ 14 ngày trở lên).
- **Khách quen lâu chưa quay lại**: khách đã mua từ 2 lần nhưng hơn 30 ngày chưa quay lại.
- **Sản phẩm lâu chưa bán**: món từng bán được nhưng hơn 30 ngày chưa có đơn.
- Danh sách sản phẩm và giá tự lấy từ lần bán gần nhất trong sheet. Hộp bé: app tự quy từ giá hộp lớn. Khi tăng giá: sửa Thành tiền ở đơn mới, từ đơn sau app dùng giá đó.
- **Nước hồng sâm (1, 5, 10, 20, 60 gói)** dùng giá cố định theo ansamkorea.com, ghi ở `PRICES` đầu phần script trong `Index`. Website đổi giá thì sửa số ở đó.

## Gặp lỗi?
- *"Không tìm thấy tab…"*: tên tab bị đổi → sửa `SHEET_NAME` trong `Code.gs`.
- *"Dữ liệu trong sheet đã thay đổi"*: ai đó vừa sửa sheet → bấm nút ↻ tải lại trên app.
- Mở app thấy dòng "Bản dùng thử" → bạn đang mở file Index.html trực tiếp, không phải qua URL web app.
