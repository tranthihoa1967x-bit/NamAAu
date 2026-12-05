-- Idempotent seed data for Nhà Nấm Á Âu (Chuyên Nấm Mối Đen)
INSERT OR IGNORE INTO products (
  id, slug, name, latin_name, category, origin,
  short_description, botanical_notes, usage_guide, image_key, featured_note, is_active
) VALUES
(
  'prod-nmd-tuoi-loai1',
  'nam-moi-den-tuoi-bup-non',
  'Nấm Mối Đen Tươi Loại 1 (Búp Non)',
  'Oudemansiella radicata',
  'fresh',
  'Ấp Tân An, xã Tân An',
  'Nấm mối đen búp non thu hoạch sáng sớm, mũ nấm nâu sẫm chưa nở xòe, thân trắng giòn ngọt thanh tự nhiên, cấy meo từ nguồn tế bào nấm mối tự nhiên.',
  'Nuôi trồng khép kín trong nhà màng kiểm soát nhiệt độ, độ ẩm và dinh dưỡng sạch tại ấp Bình Chánh, xã Tân An; tuyệt đối không chất bảo quản.',
  'Rửa nhẹ dưới vòi nước, gọt bỏ phần gốc dính giá thể rồi chế biến xào tỏi, nấu cháo, kho tiêu hoặc nhúng lẩu ngọt nước.',
  'nmd-fresh',
  'Thu hoạch mỗi sáng',
  1
),
(
  'prod-nmd-tuoi-cum',
  'nam-moi-den-tuoi-nguyen-cum',
  'Nấm Mối Đen Tươi Nguyên Cây Tuyển Chọn',
  'Oudemansiella radicata',
  'fresh',
  'Ấp Tân An, xã Tân An',
  'Cây nấm mối đen mập mạp, thân giòn sần sật và giữ trọn vị ngọt umami đậm đà đặc trưng của nấm trồng trên giá thể sạch Tân An.',
  'Được theo dõi tỉ mỉ từng đêm từ khi hình thành nụ nấm đến độ trưởng thành chuẩn mực, đóng hộp thoáng khí giao lạnh trong ngày.',
  'Nướng giấy bạc với bơ tỏi, hấp sả hoặc nấu canh chua, canh nấm rau củ thanh đạm cho bữa cơm gia đình.',
  'svg-nmd-cluster',
  'Còn hàng',
  1
),
(
  'prod-nmd-say-thang-hoa',
  'nam-moi-den-say-thang-hoa',
  'Nấm Mối Đen Sấy Thăng Hoa',
  'Oudemansiella radicata',
  'dried',
  'Xã Tân An',
  'Sản phẩm nấm mối đen sấy thăng hoa giữ nguyên hình dáng, hương vị ngọt tự nhiên và trọn vẹn dưỡng chất, bảo quản tiện lợi lên đến 12 tháng.',
  'Áp dụng công nghệ sấy thăng hoa ở nhiệt độ âm sâu giúp rút ẩm hoàn toàn mà không làm xẹp cấu trúc tế bào nấm hay thất thoát vitamin.',
  'Ngâm nước ấm 5–10 phút để nấm hồi tươi hoàn toàn trước khi xào, nấu súp, hầm canh dưỡng sinh hoặc dùng ăn trực tiếp như snack giòn.',
  'nmd-freeze-dried',
  'Bảo quản 12 tháng',
  1
),
(
  'prod-nmd-say-kho',
  'nam-moi-den-say-kho-nguyen-cay',
  'Nấm Mối Đen Sấy Khô Nguyên Cây',
  'Oudemansiella radicata',
  'dried',
  'Xã Tân An',
  'Nấm mối đen tươi loại 1 được sấy lạnh tuần hoàn chậm giữ độ dẻo dai và hương thơm nồng nàn, thích hợp dự trữ lâu dài hoặc gửi tặng người thân.',
  'Chọn lọc từ những lứa nấm đạt chuẩn đồng đều, sấy khép kín đảm bảo vệ sinh an toàn thực phẩm và độ ẩm dưới 8%.',
  'Ngâm nước sạch 15–20 phút (giữ lại nước ngâm để nấu nước dùng), thích hợp kho chay, nấu mì, hầm gà hoặc nấu súp.',
  'svg-nmd-dried',
  'Quà biếu sức khỏe',
  1
),
(
  'prod-nmd-bot-nem',
  'bot-nem-nam-moi-den-tu-nhien',
  'Bột Nêm Nấm Mối Đen Tự Nhiên',
  'Oudemansiella radicata',
  'processed',
  'Nhà Nấm Á Âu',
  'Gia vị nêm hoàn toàn từ nấm mối đen sấy thăng hoa nghiền siêu mịn kết hợp muối biển tinh luyện, mang lại vị ngọt thanh tự nhiên không bột ngọt.',
  'Chế biến từ 100% quả thể nấm mối đen sạch tại Tân An, không chất điều vị tổng hợp, không phẩm màu hay hương liệu.',
  'Dùng 1–2 muỗng cà phê nêm trực tiếp vào món canh, súp, cháo cho trẻ nhỏ, món kho hoặc món xào thực dưỡng.',
  'nmd-seasoning',
  'Không chất điều vị',
  1
),
(
  'prod-nmd-tra-thao-moc',
  'tra-nam-moi-den-thao-moc',
  'Trà Nấm Mối Đen Thảo Mộc',
  'Oudemansiella radicata',
  'processed',
  'Nhà Nấm Á Âu',
  'Trà túi lọc kết hợp nấm mối đen sấy thăng hoa cùng cỏ ngọt dịu nhẹ, giúp thanh nhiệt, hỗ trợ đề kháng và mang lại giấc ngủ êm ái.',
  'Đóng gói trong túi lọc giấy không tẩy trắng, hộp linen thân thiện môi trường, giữ trọn hương thơm dịu của nấm mối đen.',
  'Hãm 1 túi lọc với 250ml nước sôi 90°C trong 5–7 phút. Thưởng thức ấm vào buổi sáng hoặc buổi tối thư giãn.',
  'nmd-tea',
  'Mẻ mới đóng gói',
  1
);

INSERT OR IGNORE INTO product_variants (sku, product_id, label, weight_label, price_vnd, stock, sort_order) VALUES
('NMD-TUOI-250', 'prod-nmd-tuoi-loai1', 'Khay 250g (Búp non)', '250g', 135000, 42, 1),
('NMD-TUOI-500', 'prod-nmd-tuoi-loai1', 'Khay 500g (Búp non)', '500g', 260000, 28, 2),
('NMD-CUM-500', 'prod-nmd-tuoi-cum', 'Hộp 500g nguyên cây', '500g', 215000, 36, 1),
('NMD-CUM-1KG', 'prod-nmd-tuoi-cum', 'Thùng gia đình 1kg', '1kg', 410000, 18, 2),
('NMD-STH-40', 'prod-nmd-say-thang-hoa', 'Hũ thủy tinh 40g', '40g', 380000, 30, 1),
('NMD-STH-80', 'prod-nmd-say-thang-hoa', 'Hũ thủy tinh 80g', '80g', 720000, 16, 2),
('NMD-KHO-100', 'prod-nmd-say-kho', 'Túi kraft 100g', '100g', 440000, 24, 1),
('NMD-KHO-200', 'prod-nmd-say-kho', 'Hộp quà biếu 200g', '200g', 850000, 12, 2),
('NMD-BOT-100', 'prod-nmd-bot-nem', 'Hũ gốm 100g', '100g', 185000, 38, 1),
('NMD-BOT-250', 'prod-nmd-bot-nem', 'Túi bổ sung 250g', '250g', 390000, 20, 2),
('NMD-TRA-80', 'prod-nmd-tra-thao-moc', 'Hộp 20 túi lọc (80g)', '80g', 245000, 34, 1),
('NMD-TRA-160', 'prod-nmd-tra-thao-moc', 'Hộp 40 túi lọc (160g)', '160g', 460000, 18, 2);
