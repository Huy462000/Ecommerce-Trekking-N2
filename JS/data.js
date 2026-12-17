const $ = (s, r = document) => r.querySelector(s);
const vnd = n => n.toLocaleString("vi-VN") + " VND";
const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const LEVELS = {
  "Nature Walking": {img:"images/nature.svg", desc:"Dành cho người mới bắt đầu: đi bộ nhẹ nhàng trên đường mòn, dưới 6 giờ mỗi ngày, đỉnh dưới 1.800 m, cần thể lực cơ bản.",
    list:["8 Nàng Tiên","Bù Gia Mập","Đà Giang","Tà Đùng – Chư Bluk","Walk-in Tà Lài","Walking Hòn Bà"]},
  "Mountain Hiking": {img:"images/hiking.svg", desc:"Dành cho người có kinh nghiệm: địa hình dốc hơn, quãng đường dưới 25 km, đỉnh 1.800 – 2.500 m, cần sức bền ổn định.",
    list:["Bidoup – Tà Giang","Bidoup Núi Bà","Cực Đông","Hiking Đá Bia Phú Yên","Nặm Me","Ngũ Long Công Chúa","Tà Giang","Tà Năng Phan Dũng","Thác K50"]},
  "Trekking": {img:"images/trekking.svg", desc:"Dành cho trekker dày dặn: 25 – 35 km, đỉnh 2.500 – 3.200 m, địa hình phức tạp, cần thể lực tốt và kỹ thuật vận động cơ bản.",
    list:["Ky Quan San","Lảo Thẩn","Lùng Cúng","Ngũ Chỉ Sơn","Nhìu Cồ San","Núi Chúa","Phu Sa Phìn (Tà Xùa)","Putaleng","Samu U Bò","Tà Chì Nhù","Tà Chì Nhù Nậm Nghiệp","Tả Liên Sơn"]}
};
const TOURS = [
  {name:"8 Nàng Tiên",days:"2N1D",lv:"Nature Walking",price:3890000,txt:"Tạm xa thành phố để hít thở không khí trong lành của rừng và biển."},
  {name:"Tà Năng Phan Dũng",days:"2N1D",lv:"Mountain Hiking",price:3290000,txt:"Cung hiking đẹp nhất miền Nam, cảnh sắc đổi màu theo mùa."},
  {name:"Bidoup Núi Bà",days:"2N1D",lv:"Mountain Hiking",price:3990000,txt:"Rừng nguyên sinh với nhiều cây cổ thụ ngàn tuổi, cách Đà Lạt khoảng 50 km."},
  {name:"Thác K50",days:"2N1D",lv:"Mountain Hiking",price:3990000,txt:"Đi qua đường mòn giữa rừng, băng suối nhỏ và ghềnh đá Tây Nguyên."},
  {name:"Ky Quan San",days:"3N2D",lv:"Trekking",price:4490000,txt:"Một trong tứ đỉnh Việt Nam, cao 3.046 m, nổi tiếng biển mây Tây Bắc."},
  {name:"Lảo Thẩn",days:"2N1D",lv:"Trekking",price:3290000,txt:"Nóc nhà Y Tý ở độ cao 2.860 m, đậm văn hóa bản địa."}
];
const HL = {
  "8 Nàng Tiên":["Rừng và biển trong cùng một hành trình","Cung nhẹ nhàng, hợp người mới","Hạ trại và ăn tối bên biển"],
  "Tà Năng Phan Dũng":["Đồi cỏ và rừng đổi màu theo mùa","Tìm hiểu văn hóa địa phương","Cung hiking đẹp nhất miền Nam"],
  "Bidoup Núi Bà":["Rừng nguyên sinh, cây cổ thụ ngàn tuổi","Cách Đà Lạt khoảng 50 km","Thử thách vừa phải cho người yêu rừng"],
  "Thác K50":["Đầu nguồn sông Côn, khu bảo tồn Kon Chư Răng","Băng suối nhỏ và ghềnh đá","Thác nước giữa đại ngàn Tây Nguyên"],
  "Ky Quan San":["Đỉnh cao 3.046 m trong tứ đỉnh Việt Nam","Biển mây đẹp bậc nhất Tây Bắc","Thử thách đáng nhớ cho trekker"],
  "Lảo Thẩn":["Nóc nhà Y Tý, cao 2.860 m","Biển mây bồng bềnh","Ẩm thực và văn hóa dân tộc thiểu số"],
  default:["Guide địa phương đồng hành suốt hành trình","Lộ trình được khảo sát thực địa","Đoàn nhỏ, tối đa 25 người"]
};
const ITIN = {
  "2N1D":["Tập trung, di chuyển đến điểm xuất phát, nghe briefing an toàn, đi bộ vào cung đường, dựng trại và ăn tối.","Đón bình minh, ăn sáng, hoàn thành cung đường, nghỉ ngơi rồi trở về điểm tập trung."],
  "3N2D":["Di chuyển đến chân núi, nhận phòng hoặc trại, briefing an toàn và kiểm tra trang bị.","Khởi hành sớm, trekking lên khu vực nghỉ đêm, ngắm hoàng hôn và nghỉ ngơi.","Đón bình minh, chinh phục đỉnh, xuống núi và kết thúc hành trình."]
};
const POSTS = [
  {id:"chuan-bi-trekking-dau-tien",tag:"Kinh nghiệm",date:"10/09/2026",title:"Chuẩn bị gì cho chuyến trekking đầu tiên",excerpt:"Đồ cần mang và cách luyện thể lực trước chuyến đi.",body:["Hãy bắt đầu từ giày đã mang quen, áo giữ ấm, áo mưa nhẹ, nước và đồ ăn nhanh. Mang ít nhưng đủ sẽ giúp bạn đi nhẹ và bền hơn.","Trước chuyến đi 3 – 4 tuần, hãy đi bộ đường dài hoặc leo cầu thang đều đặn để cơ thể quen với việc vận động liên tục."]},
  {id:"phan-biet-cap-do",tag:"Cấp độ",date:"02/09/2026",title:"Nature Walking, Mountain Hiking và Trekking khác nhau thế nào?",excerpt:"Ba cấp độ, ba mức thể lực và độ cao khác nhau.",body:["Nature Walking dành cho người mới: đi bộ nhẹ, đỉnh dưới 1.800 m. Mountain Hiking có địa hình dốc hơn, đỉnh 1.800 – 2.500 m.","Trekking là cấp độ cao nhất, quãng đường 25 – 35 km, đỉnh 2.500 – 3.200 m, đòi hỏi thể lực tốt và kỹ thuật cơ bản."]},
  {id:"leave-no-trace",tag:"Bền vững",date:"20/08/2026",title:"Nguyên tắc đi rừng không để lại dấu vết",excerpt:"Những thói quen nhỏ giúp rừng luôn xanh.",body:["Mang rác của mình ra khỏi rừng, đi đúng đường mòn và giữ khoảng cách với động vật hoang dã.","Hạn chế dùng đồ nhựa một lần và tôn trọng phong tục của người dân bản địa."]},
  {id:"san-may-tay-bac",tag:"Điểm đến",date:"05/08/2026",title:"Thời điểm đẹp để săn mây ở Tây Bắc",excerpt:"Gợi ý mùa và khung giờ cho biển mây.",body:["Biển mây thường đẹp vào sáng sớm, sau những ngày trời mát và ít gió. Hãy xuất phát sớm để kịp đón bình minh trên đỉnh.","Thời tiết miền núi thay đổi nhanh, nên luôn nghe hướng dẫn của guide về lịch trình."]},
  {id:"chon-giay-leo-nui",tag:"Trang bị",date:"18/07/2026",title:"Cách chọn giày cho đường mòn",excerpt:"Vừa chân, bám tốt và đã đi quen.",body:["Giày nên vừa chân, có đế bám tốt và còn chỗ cho ngón chân khi xuống dốc. Hãy thử giày vào buổi chiều khi chân hơi nở.","Đi thử giày vài buổi trước chuyến đi để tránh phồng rộp."]},
  {id:"ha-trai-qua-dem",tag:"Kinh nghiệm",date:"01/07/2026",title:"Hạ trại qua đêm: những điều nên biết",excerpt:"Chọn chỗ trại, giữ ấm và an toàn khi ngủ rừng.",body:["Chọn nền đất bằng, tránh lòng suối và dưới cây khô. Luôn để đồ ăn kín để không thu hút thú rừng.","Mang túi ngủ phù hợp nhiệt độ và đổi áo khô trước khi ngủ để giữ ấm."]}
];
