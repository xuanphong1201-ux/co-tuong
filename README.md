# Cờ Tướng · Kỳ Đạo Giang Hồ

Trò chơi Cờ Tướng tiếng Việt cho điện thoại và trình duyệt máy tính. Người mới nên chọn **Luyện tập → Bắt đầu bài đầu tiên**. Kỳ Lão hướng dẫn từng bước, từ nhận biết bàn cờ cho đến trận đấu đầu tiên.

## Chạy trên máy tính

Cài Node.js 20 trở lên cùng npm. Tại thư mục chứa `package.json`, chạy lần lượt hai lệnh sau.

```sh
npm install
npm start
```

Mở [http://localhost:3000](http://localhost:3000). Máy chủ dùng cổng trong biến môi trường `PORT` nếu có. Giữ cửa sổ dòng lệnh mở trong lúc chơi và nhấn Ctrl+C khi muốn dừng máy chủ. Trong PowerShell, có thể dùng `npm.cmd` nếu máy chặn tập lệnh npm.

### Chơi khi không có máy chủ

Mở trực tiếp [public/index.html](public/index.html) trong trình duyệt hiện đại. Giữ nguyên các thư mục đi kèm. Luyện tập, đấu máy, leo tháp và hai người trên cùng thiết bị hoạt động cục bộ. Mời bạn và ghép trận cần máy chủ. Một số trình duyệt giới hạn việc lưu dữ liệu khi mở tệp trực tiếp.

Qua HTTP, trình duyệt dùng ES modules trong `public/js` ngay sau khi tải trang, không cần biên dịch. Khi mở bằng `file://`, trang dùng bản tương đương đã lưu sẵn trong `public/offline.js` và tạo Web Worker từ Blob. Sau khi sửa mã JavaScript, chạy `node offline.js` để cập nhật riêng bản này.

chế độ quản trị: xem hướng dẫn riêng

## Chơi trên điện thoại qua Wi-Fi

1. Kết nối máy tính và điện thoại với cùng một mạng Wi-Fi riêng. Chạy máy chủ trên máy tính.
2. Tìm địa chỉ IPv4 của máy tính. Trên Windows, chạy `ipconfig` và xem mục IPv4 của bộ điều hợp Wi-Fi. Ví dụ máy tính có địa chỉ `192.168.1.23`.
3. Mở `http://192.168.1.23:3000` trên điện thoại, thay địa chỉ mẫu bằng địa chỉ của máy tính. Nếu không vào được, kiểm tra cổng TCP 3000 trên mạng riêng và tính năng cô lập thiết bị của bộ phát.
4. Khi tạo phòng từ máy tính, cũng mở trang bằng địa chỉ IPv4 này để liên kết mời dùng được trên điện thoại. `localhost` luôn trỏ về chính thiết bị đang mở trang.
5. Chọn **Mời bạn bè** rồi **Sao chép link** hoặc **Chia sẻ**. Người kia mở liên kết trên thiết bị khác. Để thử cả hai bên trên một máy, dùng hai hồ sơ trình duyệt khác nhau hoặc một cửa sổ riêng tư. Các thẻ cùng hồ sơ dùng chung mã nhận diện.

Sau khi triển khai qua HTTPS, dùng mục **Thêm vào màn hình chính** trong trình đơn trình duyệt hoặc bảng chia sẻ của Safari. Trò chơi có tệp khai báo ứng dụng. Để chơi hoàn toàn không có mạng, dùng bộ tệp cục bộ đã tải về.

## Chơi và học

- Đỏ đi trước. Chạm quân rồi chạm một điểm xanh để đi hoặc quân có vòng đỏ để ăn. Chạm lại để bỏ chọn. Bàn cờ tự lật khi bạn cầm Đen. Trên máy tính, nhấn Tab để chọn bàn, phím mũi tên để di chuyển và Enter hoặc dấu cách để chọn. Esc đóng hộp thoại hoặc quay lại.
- **Luyện tập** gồm 12 bài kiến thức, 10 sát cục và một trận thử. Trong bài thực hành, vòng vàng đánh dấu mục tiêu. **Gợi ý** vẽ mũi tên. Bài sát cục hai nước yêu cầu chiếu liên tiếp, máy sẽ đi nước đỡ. Có thể dùng lời giải khác nếu buộc được chiếu bí trong giới hạn. Hoàn thành trận thử dù thắng, hòa hay thua để kết thúc khóa học. Xin thua không tính.
- **Đấu với máy** có năm mức. Tập sự và Dễ đôi lúc đi ngẫu nhiên. Khó cho hối hai lần và Cao thủ cho hối một lần. Một lần hối đưa bạn về trước nước vừa đi của mình. Gợi ý chỉ dùng khi tới lượt. Máy tìm kiếm trong Web Worker với giới hạn thời gian, độ sâu tăng dần và bảng lưu các thế đã xét.
- **Leo tháp** có 40 tầng thuộc 5 chương. Xem bí kíp và minh họa rồi giải hai thế cờ. Cứ mỗi 5 tầng, thắng thêm một trận Boss từ thế trung cuộc để qua tầng. Mỗi lần thử sai, xin gợi ý hoặc hối cờ trừ một sao, tối thiểu còn một sao khi hoàn thành. Trò chơi giữ kết quả cao nhất. Mở **Sổ bí kíp** để ôn lại các tầng đã qua. Sao của tháp 30 tầng được lưu riêng trong `ky.progress.legacyStars`.
- **Chơi cùng máy** cho phép xoay chữ trên quân Đen để người ngồi đối diện dễ đọc. **Cài đặt** cho đổi giao diện gỗ hoặc ngọc, nhãn quân, âm thanh và hiệu ứng. Khi thiết bị ưu tiên giảm chuyển động, hiệu ứng mặc định ở mức tối giản.
- **Cài đặt → Hiển thị tên** cho bật hoặc tắt tên tiếng Việt trên quân và ký hiệu nước đi. Chọn tiếng Việt, chữ Hán hoặc ký hiệu quốc tế rồi nhấn **Lưu**. Di chuột hoặc nhấn giữ một quân để xem cách đi.
- Cài đặt, tiến độ bài học, sao và mã vào lại phòng lưu trong `localStorage` theo địa chỉ trang và hồ sơ trình duyệt. Xóa dữ liệu trang sẽ xóa các mục này.

## Quy ước luật và phòng trực tuyến

Luật dùng chung nằm ở [public/js/rules.js](public/js/rules.js). Không được để Tướng bị chiếu hoặc để hai Tướng nhìn thẳng nhau mà không có quân che. Bên đến lượt không có nước hợp lệ sẽ thua, dù bị chiếu bí hay chỉ hết nước đi.

Cùng một cách bố trí quân với cùng bên đến lượt xuất hiện lần thứ ba thì hòa, kể cả chiếu lặp. Không xét riêng trường hợp đuổi bắt dai dẳng. Đủ 60 nước trọn vẹn không ăn quân (120 lượt đi liên tiếp, mỗi bên 60 lượt) cũng hòa. Ăn quân đặt lại bộ đếm. Chiếu bí và hết nước đi được xét trước các điều kiện hòa.

Máy chủ xác thực người chơi, lượt đi, nước đi và kết quả. Mỗi bên có 10 phút, được cộng 5 giây sau mỗi nước hợp lệ. Có thể cầu hòa, xin thua, gửi biểu cảm hoặc tái đấu đổi màu. Mở lại đúng liên kết bằng hồ sơ cũ để trở về chỗ của mình. Đồng hồ vẫn chạy khi mất mạng. Sau 60 giây mất kết nối, bên mất mạng bị xử thua nếu ván chưa kết thúc.

Trong **Mời bạn bè** và **Tìm trận ngẫu nhiên**, chọn **Chat** để nhắn riêng trong phòng. Chạm câu gợi ý để gửi ngay, hoặc nhập tối đa 200 ký tự rồi nhấn **Gửi** hay Enter. Mỗi kết nối gửi được 5 tin trong 10 giây. **Tắt chat đối thủ** ẩn tin và tắt âm báo tin nhắn của đối thủ trong phòng trên thẻ trình duyệt này. Bạn vẫn thấy thông báo của hệ thống và dùng được **Cảm xúc**.

Máy chủ giữ 50 mục trò chuyện gần nhất của phòng, gồm cả thông báo hệ thống, khi tải lại trang hoặc tái đấu. Phòng và hàng đợi nằm trong RAM của một tiến trình. Phòng trống quá 5 phút được dọn. Khởi động lại, triển khai lại hoặc để dịch vụ ngủ có thể mất phòng. Chỉ chạy một bản máy chủ. Không gửi mã nhận diện cá nhân cho người khác, chỉ chia sẻ liên kết phòng.

## Đưa lên mạng để mời bạn ở xa

Đưa mã nguồn lên kho Git của bạn, gồm cả `public`, `rooms.js`, `server.js` và `package.json`. Bỏ qua `node_modules`. Dùng dịch vụ chạy được Node.js và WebSocket. Kiểm tra hạn mức miễn phí hiện tại trước khi tạo dịch vụ.

### Render

1. Từ bảng điều khiển, chọn **New → Web Service** và kết nối kho Git.
2. Chọn môi trường Node, lệnh cài đặt `npm install`, lệnh khởi động `npm start` và loại máy **Free**.
3. Triển khai, mở địa chỉ HTTPS dạng `https://ten-ung-dung.onrender.com` rồi tạo phòng và gửi liên kết. Gói miễn phí có thể ngủ sau 15 phút không có lưu lượng đến. Lần mở tiếp theo có thể mất khoảng một phút.

Xem [hướng dẫn triển khai Express](https://render.com/docs/deploy-node-express-app) và [hạn mức miễn phí của Render](https://render.com/docs/free).

### Railway

1. Chọn **New Project → Deploy from GitHub repo**, kết nối kho và chọn dịch vụ vừa tạo.
2. Kiểm tra lệnh khởi động là `npm start`. Giữ cổng do Railway cấp qua `PORT`.
3. Trong **Settings → Networking**, chọn **Generate Domain**, mở tên miền HTTPS rồi gửi liên kết từ **Mời bạn bè**. Kiểm tra ngân sách sử dụng trong tài khoản. Dịch vụ có thể dừng khi hết hạn mức miễn phí.

Xem [điều kiện gói miễn phí của Railway](https://docs.railway.com/pricing/free-plan).

## Kiểm thử

Chạy `node --test` từ thư mục gốc. Bộ kiểm thử chỉ dùng Node.js, bao gồm đếm cây nước đi ban đầu (44, 1.920, 79.666), luật từng quân, kết quả ván, các bài tập và sát cục, năm mức máy, mô phỏng phòng và bản tệp cục bộ. Mô phỏng phòng không mở kết nối mạng thật.

Sau khi cài gói, chạy `npm run check:online` để khởi chạy máy chủ kiểm thử trên cổng tạm và ghép hai máy khách Socket.IO. Có thể kiểm tra thao tác chạm, xoay bàn và âm thanh bằng cách chơi thử qua Wi-Fi.
