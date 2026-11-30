---
name: lyric-adapt
description: Viết lời Việt hát được cho bài hát nước ngoài, trên đúng giai điệu gốc - dấu thanh khớp với cao độ của nốt (huyền/nặng/hỏi ở nốt thấp, ngang/sắc/ngã ở nốt cao), giữ ý của lời gốc, kèm bảng đối chiếu từng nốt và ghi chú mọi chỗ thay đổi. Dùng skill này khi user muốn "viết lời Việt", "đặt lời Việt", "dịch bài hát để hát", "cover tiếng Việt" một bài hát nước ngoài, kể cả khi user không nhắc tên skill.
---

# lyric-adapt

Viết lời tiếng Việt cho bài hát thuộc ngôn ngữ khác. Lời phải **hát được** trên đúng giai điệu gốc:
* người nghe nghe đúng chữ (không bị dấu thanh làm sai nghĩa),
* câu hát tự nhiên như người Việt nói, không phải "lời dịch",
* giữ được ý của lời gốc; mọi chỗ lệch đều được ghi lại.

## Tài liệu tham chiếu của skill

**Đọc trước khi viết.** SKILL.md chỉ mô tả *quy trình*.

| File | Quy định | Ưu tiên khi mâu thuẫn |
|---|---|---|
| [convention.md](convention.md) | **Cách viết**: dấu thanh, cách chọn từ, số âm tiết, vần và lặp lại, thang ưu tiên, xưng hô | 1 |
| [templates/](templates/) | **Hình dạng** file: `notes.md` (bảng nốt làm việc), `song.md` (đầu ra) | 2 |

Script (không dependency, chỉ cần Node):
* [scripts/parse-musicxml.mjs](scripts/parse-musicxml.mjs): MusicXML → bảng nốt.
* [scripts/check-lyrics.mjs](scripts/check-lyrics.mjs): kiểm tra lời trong bảng nốt, in bảng đối chiếu.

Trong các lệnh dưới đây, `<skill>` là thư mục chứa file SKILL.md này.

## Nguyên tắc

1. **Không tự đoán giai điệu.** Agent không nghe được audio: chỉ làm việc với nốt nhạc dạng văn bản. Không có giai điệu đáng tin → hỏi người dùng.
2. **Các tiêu chí là guideline.** Cố gắng theo; chỗ nào không theo thì đánh ⚠️ và ghi lý do.
3. **Ghi lại mọi chỗ lệch** khỏi lời gốc (mức 2–5 của thang ưu tiên) trong Ghi chú thay đổi.
4. **Không chép nguyên văn toàn bộ lời gốc** vào file đầu ra (bản quyền): lời gốc chỉ xuất hiện theo từng âm tiết trong bảng đối chiếu.

## Đầu vào cần xác định

Hỏi người dùng (chỉ những gì chưa rõ):
* **Bài hát**: tên bài + ca sĩ, link, hoặc file (bản nhạc, lời).
* **Đoạn nào**: cả bài, hay chỉ verse / chorus.
* **Mục đích**: hát cover, hát cho trẻ em, hát cộng đồng... → ảnh hưởng giọng văn.
* **Ưu tiên**: sát nghĩa hay dễ hát. Mặc định: dễ hát, giữ ý cốt lõi.
* **Câu hook / tựa đề**: giữ nguyên tiếng gốc hay dịch.

## Thư mục đầu ra

Trong thư mục làm việc của người dùng:

```
lyrics/
  <tên-bài>/
    notes.md     # file làm việc: bảng nốt + lời mới (templates/notes.md)
    song.md      # đầu ra (templates/song.md)
```

`<tên-bài>`: tên bài gốc viết bằng chữ Latin thường, không dấu, nối bằng `-` (ví dụ `sayonara-no-natsu`).

## Quy trình

### Bước 1 — Lấy lời và giai điệu

Thứ tự ưu tiên nguồn giai điệu:
1. **File người dùng đưa**: MusicXML (`.musicxml`, `.mxl`), MIDI, ABC, hoặc ký âm tự viết (ví dụ `C4 D4 E4- | G4 ...`).
   * MusicXML xuất từ MuseScore thường đã có lời gắn vào từng nốt → có sẵn bảng âm tiết ↔ nốt.
2. **Tìm trên web**: sheet nhạc MusicXML / MIDI / ABC công khai (MuseScore, các kho ABC dân ca...).
3. **Tách giai điệu từ audio** bằng công cụ (ví dụ basic-pitch → MIDI).
   * Kết quả thường thiếu chính xác → ghi vào mục **Cần xác nhận**, và nhờ người dùng kiểm tra bảng nốt trước khi viết lời.
4. Không có cách nào ở trên → **dừng lại, hỏi người dùng**.

Lời gốc: người dùng dán vào, hoặc agent tìm trên web.

### Bước 2 — Dựng bảng nốt

* MusicXML:

  ```bash
  node <skill>/scripts/parse-musicxml.mjs <bản-nhạc.musicxml|.mxl> --out lyrics/<tên-bài>/notes.md
  ```

  * Mỗi câu hát (tách tại dấu lặng), mỗi lời (số lời trong bản nhạc) một bảng.
  * Bản nhạc có nhiều bè → `--part <n>` chọn bè hát (mặc định 1); thông báo lỗi liệt kê các bè.
* MIDI: chuyển sang MusicXML trước nếu có công cụ (MuseScore: `mscore -o out.musicxml in.mid`, hoặc music21). Không có thì viết bảng tay.
* ABC, ký âm tự viết: viết bảng tay theo [templates/notes.md](templates/notes.md).

Sau đó kiểm tra và sửa bảng bằng tay:
* Chỗ ngắt câu: tách / gộp bảng để mỗi bảng đúng một câu hát.
* **Mã giai điệu**: các câu dùng chung giai điệu (lời 1, 2, 3 của một đoạn) phải dùng chung `[mã]`. Script so các câu này với nhau.
* Cột Lời gốc: gắn âm tiết gốc vào khi bản nhạc không có lời.
* Đánh dấu câu hook / câu chứa tựa đề, chỗ lời gốc có vần hoặc lặp lại (comment cạnh heading).

### Bước 3 — Phân tích nghĩa

Với mỗi câu gốc, ghi (trong ghi chú làm việc, không đưa vào đầu ra):
* nghĩa sát,
* **cốt lõi** của câu: chủ thể, sự vật/hình ảnh, cảm xúc. Đây là phần không được bỏ.
* chi tiết phụ: có thể bỏ khi thiếu nốt.

### Bước 4 — Viết nháp từng câu

* Đếm số nốt → chọn từ sao cho mỗi âm tiết một nốt và dấu thanh khớp với vùng cao độ của nốt, theo convention.md mục 2 (Cách chọn từ).
* Ghi lời vào cột Lời mới của `notes.md` (mỗi dòng một âm tiết).

### Bước 5 — Áp dụng thang ưu tiên

* Khi không viết được, dùng các mức ở convention.md mục 5, lần lượt từ trên xuống.
* Ghi lại mỗi chỗ dùng mức 2–5: câu nào, mức mấy, lời gốc mất gì / thêm gì. Phần này đưa vào Ghi chú thay đổi.

### Bước 6 — Chạy script kiểm tra

```bash
node <skill>/scripts/check-lyrics.mjs lyrics/<tên-bài>/notes.md
```

* Script cảnh báo khi:
  * dấu thanh sai vùng cao độ (ghi rõ nốt đó thuộc loại nên khớp hay được nới);
  * các câu dùng chung giai điệu mà cùng một nốt, lời dùng dấu cao, lời dùng dấu thấp;
  * số âm tiết lệch so với lời gốc (và lệch quá ±2);
  * nốt chưa có lời.
* Script cũng gợi ý (dòng `·`): dấu không hợp hướng luyến, nguyên âm khép ở nốt cao nhất.
* Cảnh báo chỉ là guideline: sửa được thì sửa (quay lại Bước 4); còn lại giữ ⚠️ và ghi lý do trong Ghi chú thay đổi.
* Script exit 0 kể cả khi có cảnh báo; exit 1 = bảng sai định dạng (sai nốt, trường độ...) → sửa bảng.

### Bước 7 — Tự rà soát cả bài

Đọc liền một mạch như văn nói:
* tự nhiên, không phải "lời dịch",
* vần (convention.md mục 4),
* xưng hô nhất quán (convention.md mục 6),
* không lặp từ vô ý; các chỗ lặp có chủ đích nằm đúng vị trí.

### Bước 8 — Xuất kết quả

* Copy [templates/song.md](templates/song.md) thành `lyrics/<tên-bài>/song.md`, thay hết các `{{...}}`, xóa comment.
* Mục Bảng đối chiếu: dán kết quả của:

  ```bash
  node <skill>/scripts/check-lyrics.mjs lyrics/<tên-bài>/notes.md --table
  ```

* Báo người dùng: đường dẫn `song.md`, số ⚠️ còn lại, các mục Cần xác nhận.

## Xử lý feedback

Người dùng review lời và góp ý, thường dưới dạng cặp sai / đúng. Xác định góp ý thuộc loại nào rồi sửa đúng chỗ:

| Loại feedback | Sửa ở đâu |
|---|---|
| Cách viết lời: dấu thanh, chọn từ, vần, thang ưu tiên, xưng hô | `convention.md`: thêm quy tắc, và thêm cặp sai/đúng của người dùng nguyên văn vào bảng ❌ Sai / ✅ Đúng của mục liên quan |
| Hình dạng file: các mục, các cột | `templates/` |
| Sai ở một bài cụ thể | Chỉ sửa `notes.md` và `song.md` của bài đó; chạy lại script và sinh lại Bảng đối chiếu |

Giữ nguyên văn các quy tắc người dùng đã chốt, không diễn đạt lại.
