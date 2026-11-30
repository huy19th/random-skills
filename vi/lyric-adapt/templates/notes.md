# Bảng nốt: {{tên bài}}

<!--
File làm việc: giai điệu dạng bảng, kèm lời mới. scripts/check-lyrics.mjs đọc file này.
Sinh bằng scripts/parse-musicxml.mjs, hoặc tự viết tay (ABC, MIDI, ký âm tự viết).

Heading mỗi câu hát: "## <nhãn> [<mã giai điệu>]"
* Mỗi câu hát một heading + một bảng. Câu hát kết thúc ở dấu lặng hoặc chỗ lấy hơi.
* Các câu hát dùng chung giai điệu (lời 1, 2, 3 của cùng một đoạn) dùng chung mã giai điệu.
  Script so các câu này với nhau theo từng nốt.
* parse-musicxml.mjs đánh số câu P1, P2... theo thứ tự trong bản nhạc. Nếu bản nhạc viết lặp lại
  cả đoạn thay vì dùng số lời, tự sửa mã của các câu lặp lại cho giống nhau.

Các cột, mỗi dòng một nốt (bỏ qua dấu lặng):
* #: số thứ tự nốt trong câu, bắt đầu từ 1.
* Nốt: cao độ theo ký hiệu quốc tế, C4 = Đô giữa. Thăng "#", giáng "b": F#4, Bb3.
* Trường độ: tính bằng phách, nốt đen = 1 (móc đơn = 0.5, đen chấm dôi = 1.5).
* Phách: mạnh hoặc nhẹ.
* Lời gốc: âm tiết gốc trên nốt này.
  * Kết thúc bằng "-" khi từ còn tiếp ở nốt sau.
  * "_" = âm tiết trước ngân sang nốt này (luyến).
* Lời mới: âm tiết Việt trên nốt này.
  * Mỗi nốt một âm tiết.
  * "_" = âm tiết trước ngân sang nốt này (luyến, hoặc gộp hai nốt thành một âm tiết).
  * Hai âm tiết trong một ô = tách nốt này thành hai.
  * Chỉ để trống khi câu đó chưa viết lời.
-->

## {{Lời 1 · P1}} [{{P1}}]

| # | Nốt | Trường độ | Phách | Lời gốc | Lời mới |
|---|---|---|---|---|---|
| 1 | {{E4}} | {{0.5}} | {{mạnh}} | {{âm tiết gốc}} | {{âm tiết Việt}} |
