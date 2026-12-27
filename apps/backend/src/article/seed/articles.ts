import { ArticleDto, ArticleStatus, ContentName } from "@pc-builder/shared/article";
import { Products } from "@pc-builder/shared/part";

/** A block without its id, which is given when the article is saved. */
type Block =
  | { type: ContentName.Paragraph; content: string }
  | { type: ContentName.List; symbol: string; content: Block[] }
  | { type: ContentName.Section; title: string; content: Block[] };

type SeedArticle = Omit<ArticleDto, "content"> & { content: Block[] };

const p = (content: string): Block => ({ type: ContentName.Paragraph, content });
const list = (...items: string[]): Block => ({
  type: ContentName.List,
  symbol: "-",
  content: items.map(p),
});
const section = (title: string, ...content: Block[]): Block => ({
  type: ContentName.Section,
  title,
  content,
});

const introduction = { topic: ["introduction"], status: ArticleStatus.Published };
const guide = { topic: ["guide"], status: ArticleStatus.Published };

/**
 * The first articles of the site. They keep to what stays true for years: no price, and no
 * advice on a model.
 */
export const SEED_ARTICLES: SeedArticle[] = [
  {
    ...introduction,
    title: "Mainboard là gì? Cách đọc socket, chipset và kích thước",
    icon: "🧩",
    part: [Products.MAIN],
    standfirst:
      "Mainboard không làm máy chạy nhanh hơn, nhưng nó quyết định bạn lắp được CPU nào, bao nhiêu RAM, bao nhiêu ổ cứng và còn nâng cấp được đến đâu.",
    content: [
      section(
        "Mainboard làm nhiệm vụ gì?",
        p(
          "Mainboard (bo mạch chủ) là tấm mạch nối mọi linh kiện với nhau. Nó chia điện từ nguồn đến từng linh kiện, truyền dữ liệu giữa CPU, RAM, card đồ họa và ổ cứng, đồng thời cung cấp các cổng cắm phía sau máy."
        )
      ),
      section(
        "Socket: thứ phải xem đầu tiên",
        p(
          "Socket là khe cắm CPU. CPU và mainboard phải cùng socket thì mới lắp được, không có đầu chuyển nào cả."
        ),
        list(
          "LGA1700: Intel Core thế hệ 12, 13 và 14.",
          "LGA1851: Intel Core Ultra 200S.",
          "AM4: phần lớn AMD Ryzen từ dòng 1000 đến 5000.",
          "AM5: AMD Ryzen từ dòng 7000 trở đi."
        ),
        p(
          "Cùng socket vẫn chưa đủ. Một mainboard ra mắt trước CPU có thể cần cập nhật BIOS mới nhận CPU đó, nên hãy tra danh sách CPU hỗ trợ trên trang của hãng."
        )
      ),
      section(
        "Chipset: quyết định tính năng",
        p(
          "Chipset cho biết mainboard có bao nhiêu cổng USB, khe M.2, làn PCIe và có cho ép xung hay không. Với Intel, các chipset chữ Z cho ép xung CPU, còn chữ B và H thì không. Với AMD, các chipset chữ B và X đều cho ép xung, còn chữ A thì không."
        ),
        p("Nếu bạn không ép xung và chỉ dùng một card đồ họa, một chipset tầm trung thường là đủ.")
      ),
      section(
        "Kích thước phổ biến",
        list(
          "ATX (305 × 244 mm): nhiều khe cắm nhất, cần vỏ máy cỡ vừa trở lên.",
          "Micro-ATX (tối đa 244 × 244 mm): bớt khe PCIe, thường rẻ hơn, hợp với đa số người dùng.",
          "Mini-ITX (170 × 170 mm): cho máy nhỏ gọn, chỉ có một khe PCIe và thường hai khe RAM."
        )
      ),
      section(
        "Trước khi mua, hãy kiểm tra",
        list(
          "Socket khớp với CPU, và CPU nằm trong danh sách hỗ trợ.",
          "Loại RAM: một mainboard thường chỉ dùng DDR4 hoặc DDR5, không dùng cả hai cùng lúc.",
          "Số khe M.2 và cổng SATA đủ cho các ổ cứng của bạn.",
          "Có Wi-Fi hay không, nếu bạn không kéo được dây mạng.",
          "Vỏ máy hỗ trợ kích thước của mainboard."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "RAM là gì? Chọn dung lượng, tốc độ và số thanh cho đúng",
    icon: "🧠",
    part: [Products.RAM],
    standfirst:
      "Thiếu RAM thì máy giật dù CPU mạnh đến đâu, còn thừa RAM thì không nhanh thêm. Bài này giúp bạn chọn vừa đủ.",
    content: [
      section(
        "RAM dùng để làm gì?",
        p(
          "RAM là nơi chứa dữ liệu của những chương trình đang mở, để CPU lấy ra thật nhanh. Tắt máy là dữ liệu trong RAM mất. Khi RAM đầy, hệ điều hành phải dùng tạm ổ cứng vốn chậm hơn nhiều, và bạn sẽ thấy máy khựng lại."
        )
      ),
      section(
        "Cần bao nhiêu GB?",
        list(
          "8 GB: chỉ nên dùng cho lướt web và văn phòng nhẹ.",
          "16 GB: mức khởi điểm hợp lý cho máy mới, chơi được phần lớn game.",
          "32 GB: thoải mái cho game mới, chỉnh sửa ảnh, video và lập trình.",
          "64 GB trở lên: dựng phim nặng, đồ họa 3D, chạy nhiều máy ảo."
        )
      ),
      section(
        "Hai thanh tốt hơn một thanh",
        p(
          "Khi lắp hai thanh vào đúng khe, RAM chạy ở chế độ kênh đôi (dual channel) và băng thông gần như gấp đôi. Vì vậy 2 × 8 GB thường tốt hơn 1 × 16 GB, đặc biệt nếu bạn dùng đồ họa tích hợp."
        ),
        p(
          "Trên mainboard có bốn khe, hai thanh thường được cắm vào khe thứ hai và thứ tư tính từ CPU. Hãy xem sách hướng dẫn của mainboard để chắc chắn."
        )
      ),
      section(
        "DDR4, DDR5 và tốc độ",
        p(
          "DDR4 và DDR5 có rãnh cắm ở vị trí khác nhau nên không thay thế được cho nhau. Mainboard dùng loại nào thì bạn phải mua đúng loại đó."
        ),
        p(
          "Tốc độ ghi trên hộp (ví dụ DDR5-6000) thường chỉ đạt được sau khi bạn bật XMP (Intel) hoặc EXPO (AMD) trong BIOS. Nếu không bật, RAM chạy ở tốc độ mặc định thấp hơn."
        )
      ),
      section(
        "Những lỗi hay gặp khi mua",
        list(
          "Mua lẻ từng thanh khác loại rồi ghép: máy có thể chạy chậm lại hoặc không ổn định. Nên mua một bộ có sẵn hai thanh.",
          "Mua nhầm SO-DIMM, loại RAM ngắn dành cho laptop.",
          "Chọn thanh có tản nhiệt quá cao, vướng vào tản nhiệt CPU."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Card đồ họa là gì? Những thông số thật sự đáng xem",
    icon: "🎮",
    part: [Products.GRAPHIC_CARD, Products.GPU],
    standfirst:
      "Tên gọi dài và hàng chục thông số dễ làm bạn rối. Thực ra chỉ có vài điều quyết định một card đồ họa có hợp với bạn hay không.",
    content: [
      section(
        "GPU và card đồ họa khác nhau thế nào?",
        p(
          "GPU là con chip xử lý hình ảnh. Card đồ họa là cả sản phẩm: GPU cộng với bộ nhớ riêng (VRAM), mạch cấp điện và tản nhiệt. NVIDIA, AMD và Intel làm ra GPU, còn các hãng như ASUS, MSI hay Gigabyte dùng GPU đó để làm card của mình."
        ),
        p(
          "Vì vậy, hai card cùng GPU của hai hãng có hiệu năng gần bằng nhau. Khác biệt chủ yếu nằm ở độ ồn, nhiệt độ, kích thước và bảo hành."
        )
      ),
      section(
        "Khi nào cần card rời?",
        p(
          "Nhiều CPU có sẵn đồ họa tích hợp, đủ cho văn phòng, xem phim và game nhẹ. Bạn cần card rời khi chơi game nặng, dựng video, làm 3D hoặc chạy các mô hình AI trên máy."
        ),
        p(
          "Lưu ý: CPU Intel có chữ F ở cuối tên và một số CPU AMD không có đồ họa tích hợp. Dùng chúng thì bắt buộc phải có card rời mới lên hình."
        )
      ),
      section(
        "Các thông số nên xem",
        list(
          "Kết quả đo thực tế trong game hoặc phần mềm bạn dùng, ở đúng độ phân giải màn hình của bạn. Đây là thứ đáng tin nhất.",
          "Dung lượng VRAM: độ phân giải và chất lượng hình càng cao thì càng tốn VRAM.",
          "Công suất tiêu thụ: quyết định bạn cần bộ nguồn cỡ nào.",
          "Chiều dài và số khe chiếm dụng: quyết định card có vừa vỏ máy hay không."
        ),
        p(
          "Đừng so xung nhịp hay số nhân giữa hai hãng hoặc hai thế hệ khác nhau: kiến trúc khác nhau nên các con số này không so trực tiếp được."
        )
      ),
      section(
        "Cân với phần còn lại của máy",
        p(
          "Card mạnh đi với CPU quá yếu sẽ bị CPU kìm lại, nhất là ở độ phân giải Full HD. Ngược lại, ở 4K phần lớn công việc dồn về card. Hãy chọn màn hình trước, rồi mới chọn card phù hợp với màn hình đó."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Nguồn máy tính (PSU): công suất bao nhiêu là đủ?",
    icon: "🔌",
    part: [Products.PSU],
    standfirst:
      "Bộ nguồn là linh kiện dễ bị cắt giảm nhất khi thiếu tiền, và cũng là linh kiện có thể kéo theo cả dàn máy khi hỏng.",
    content: [
      section(
        "Bộ nguồn làm gì?",
        p(
          "Bộ nguồn đổi điện xoay chiều của ổ cắm thành điện một chiều mà linh kiện dùng được. Một bộ nguồn tốt giữ điện áp ổn định và tự ngắt khi có sự cố như quá tải hay chập mạch."
        )
      ),
      section(
        "Tính công suất cần thiết",
        p(
          "Cộng công suất tối đa của CPU và card đồ họa, thêm khoảng 50 đến 100 W cho phần còn lại, rồi chừa dư chừng 30%. Phần dư này giúp nguồn chịu được các đợt tăng tải đột ngột của card đồ họa, chạy êm hơn và còn chỗ để nâng cấp."
        ),
        p(
          "Ví dụ: CPU 120 W và card 220 W cộng thêm 80 W là 420 W. Chừa dư 30% là khoảng 550 W. Nếu hãng card khuyến nghị mức cao hơn thì nên theo khuyến nghị đó."
        )
      ),
      section(
        "80 Plus nghĩa là gì?",
        p(
          "80 Plus đo hiệu suất, tức là bao nhiêu phần điện lấy từ ổ cắm thực sự đến được linh kiện. Bậc càng cao (Bronze, Silver, Gold, Platinum, Titanium) thì càng ít hao phí và ít nóng."
        ),
        p(
          "Tuy nhiên, 80 Plus không nói gì về độ bền hay chất lượng mạch bảo vệ. Hãy đọc thêm các bài đánh giá có đo đạc và xem thời gian bảo hành."
        )
      ),
      section(
        "Các đầu cắm cần có",
        list(
          "24 chân cho mainboard.",
          "8 chân (4+4) cho CPU; một số mainboard cao cấp cần hai đầu.",
          "8 chân (6+2) PCIe hoặc 12V-2x6 cho card đồ họa.",
          "SATA cho ổ cứng, ổ SSD 2.5 inch và một số bộ điều khiển quạt, đèn."
        )
      ),
      section(
        "Cảnh báo về dây nguồn rời",
        p(
          "Không dùng dây của bộ nguồn này cho bộ nguồn khác, kể cả khi cắm vừa. Thứ tự chân ở phía nguồn không có chuẩn chung, và cắm nhầm có thể làm cháy linh kiện. Khi thay nguồn, hãy thay luôn toàn bộ dây."
        ),
        p("Cũng đừng tự mở vỏ bộ nguồn: tụ điện bên trong vẫn có thể giữ điện sau khi đã rút dây.")
      ),
    ],
  },
  {
    ...introduction,
    title: "SSD hay HDD? Phân biệt SATA, NVMe và M.2",
    icon: "💾",
    part: [Products.SSD, Products.HDD],
    standfirst:
      "M.2 là hình dạng, NVMe là cách nói chuyện, còn SATA có thể là cả hai. Hiểu ba chữ này là bạn không mua nhầm ổ cứng nữa.",
    content: [
      section(
        "SSD và HDD khác nhau ở đâu?",
        p(
          "HDD lưu dữ liệu trên đĩa từ quay, giá mỗi GB rẻ nhưng chậm, có tiếng ồn và sợ va đập. SSD lưu trên chip nhớ, không có bộ phận chuyển động nên nhanh hơn hẳn, nhất là khi mở nhiều tệp nhỏ."
        ),
        p(
          "Chuyển hệ điều hành từ HDD sang SSD là một trong những nâng cấp dễ nhận thấy nhất trên một máy cũ."
        )
      ),
      section(
        "Tốc độ đọc tuần tự tham khảo",
        list(
          "HDD: khoảng 100 đến 250 MB/s.",
          "SSD SATA: tối đa khoảng 550 MB/s.",
          "SSD NVMe PCIe 3.0: đến khoảng 3.500 MB/s.",
          "SSD NVMe PCIe 4.0: đến khoảng 7.000 MB/s.",
          "SSD NVMe PCIe 5.0: có thể trên 10.000 MB/s."
        ),
        p(
          "Trong sử dụng hằng ngày và khi mở game, chênh lệch giữa các đời NVMe khó nhận ra. Tốc độ cao nhất chỉ có ích rõ khi bạn thường xuyên chép các tệp rất lớn."
        )
      ),
      section(
        "M.2 không đồng nghĩa với NVMe",
        p(
          "M.2 chỉ là kiểu khe cắm. Một ổ M.2 có thể chạy SATA hoặc NVMe, và không phải khe M.2 nào cũng nhận cả hai. Hãy xem sách hướng dẫn của mainboard: có khe chỉ nhận NVMe, và có khe khi dùng sẽ tắt bớt một cổng SATA."
        ),
        p("Kích thước phổ biến nhất là 2280, tức là rộng 22 mm và dài 80 mm.")
      ),
      section(
        "Nên chọn thế nào?",
        list(
          "Một ổ SSD NVMe cho hệ điều hành, phần mềm và game.",
          "Thêm một ổ HDD nếu bạn cần chứa nhiều phim, ảnh hoặc bản sao lưu.",
          "Đừng để SSD đầy hẳn: ổ gần đầy thường ghi chậm lại.",
          "Dữ liệu quan trọng cần ít nhất một bản sao ở nơi khác. Ổ nào rồi cũng có thể hỏng."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Tản nhiệt khí hay tản nhiệt nước AIO?",
    icon: "❄️",
    part: [Products.COOLER, Products.AIO, Products.FAN],
    standfirst:
      "Tản nhiệt nước trông đẹp hơn, nhưng không phải lúc nào cũng mát hơn. Hãy chọn theo CPU và vỏ máy của bạn.",
    content: [
      section(
        "Hai cách làm mát",
        p(
          "Tản nhiệt khí dùng ống đồng đưa nhiệt từ CPU lên các lá nhôm, rồi quạt thổi nhiệt đi. Tản nhiệt nước AIO dùng máy bơm đẩy chất lỏng mang nhiệt ra két làm mát gắn trên vỏ máy, nơi các quạt thổi nhiệt ra ngoài."
        )
      ),
      section(
        "Tản nhiệt khí",
        list(
          "Rẻ hơn, bền, gần như chỉ có quạt là có thể hỏng.",
          "Loại tốt đủ sức cho phần lớn CPU tầm trung và nhiều CPU cao cấp.",
          "Tháp lớn có thể cao 155 đến 170 mm, cần kiểm tra vỏ máy và chiều cao RAM."
        )
      ),
      section(
        "Tản nhiệt nước AIO",
        list(
          "Két 280 hoặc 360 mm giữ CPU tỏa nhiều nhiệt mát hơn khi chạy nặng trong thời gian dài.",
          "Thoáng quanh CPU, không vướng RAM.",
          "Đắt hơn, có thêm máy bơm có thể hỏng, và tuổi thọ có hạn vì chất lỏng hao dần."
        ),
        p(
          "Khi lắp AIO, đừng để máy bơm là điểm cao nhất của cả vòng nước. Bọt khí sẽ dồn về đó, gây ồn và làm giảm hiệu quả. Gắn két ở nóc vỏ máy là cách đơn giản nhất."
        )
      ),
      section(
        "Đừng quên luồng gió trong vỏ máy",
        p(
          "Tản nhiệt CPU chỉ mát khi có không khí mát để dùng. Bố trí thường gặp là quạt hút ở mặt trước, quạt thổi ra ở phía sau và trên nóc. Một vỏ máy có mặt trước thoáng thường giúp ích nhiều hơn việc thêm thật nhiều quạt."
        )
      ),
      section(
        "Chọn nhanh",
        list(
          "CPU tầm trung, muốn bền và ít chi phí: tản nhiệt khí.",
          "CPU cao cấp chạy nặng nhiều giờ: AIO 280 hoặc 360 mm, hoặc tản nhiệt khí tháp đôi.",
          "Vỏ máy nhỏ: xem chiều cao tản nhiệt tối đa trước, rồi mới chọn loại."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Kiểm tra tương thích linh kiện trước khi mua",
    icon: "✅",
    part: [
      Products.CPU,
      Products.MAIN,
      Products.RAM,
      Products.GRAPHIC_CARD,
      Products.PSU,
      Products.CASE,
      Products.COOLER,
    ],
    standfirst: "Bảy bước kiểm tra để tránh cảnh hàng về đến nhà mới biết không lắp được với nhau.",
    content: [
      section(
        "CPU và mainboard",
        p(
          "Hai linh kiện phải cùng socket. Sau đó mở trang hỗ trợ của mainboard, tìm CPU trong danh sách và xem cần phiên bản BIOS nào. Nếu mainboard cần BIOS mới hơn, hãy nhờ cửa hàng cập nhật giúp, hoặc chọn mainboard cập nhật được BIOS mà không cần CPU."
        )
      ),
      section(
        "RAM và mainboard",
        p(
          "Đúng loại DDR4 hoặc DDR5, đúng số khe, và tổng dung lượng không vượt mức mainboard hỗ trợ. Với RAM tốc độ cao, nên xem danh sách RAM đã được hãng mainboard thử nghiệm."
        )
      ),
      section(
        "Card đồ họa và vỏ máy",
        p(
          "So chiều dài card với chiều dài tối đa mà vỏ máy cho phép. Nếu gắn két nước hoặc quạt ở mặt trước, hãy trừ đi độ dày của chúng. Card dày ba khe có thể che mất các khe PCIe bên dưới."
        )
      ),
      section(
        "Tản nhiệt CPU",
        list(
          "Có ngàm cho socket của CPU.",
          "Chiều cao không vượt mức tối đa của vỏ máy.",
          "Không đè lên RAM cao.",
          "Nếu dùng AIO: vỏ máy có chỗ gắn két đúng kích thước."
        )
      ),
      section(
        "Mainboard và vỏ máy",
        p(
          "Vỏ máy phải hỗ trợ kích thước ATX, Micro-ATX hoặc Mini-ITX của mainboard. Vỏ lớn thường lắp được mainboard nhỏ, nhưng ngược lại thì không."
        )
      ),
      section(
        "Bộ nguồn",
        p(
          "Công suất đủ và còn dư, đúng và đủ đầu cắm cho card đồ họa, kích thước (ATX hoặc SFX) và chiều dài vừa với vỏ máy."
        )
      ),
      section(
        "Cổng kết nối và ổ cứng",
        p(
          "Đếm số khe M.2, cổng SATA và đầu cắm quạt trên mainboard. Kiểm tra cả cổng USB-C ở mặt trước vỏ máy: mainboard cần có đầu cắm tương ứng thì cổng đó mới dùng được."
        )
      ),
      section(
        "Để trang web kiểm tra giúp",
        p(
          "Bạn có thể chọn linh kiện trong mục Build PC của trang này để được cảnh báo khi các linh kiện không hợp nhau. Dù vậy, vẫn nên đối chiếu lại với trang của hãng trước khi trả tiền."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Hướng dẫn lắp ráp PC từng bước cho người mới",
    icon: "🛠️",
    part: [
      Products.CPU,
      Products.MAIN,
      Products.RAM,
      Products.SSD,
      Products.COOLER,
      Products.PSU,
      Products.GRAPHIC_CARD,
      Products.CASE,
    ],
    standfirst:
      "Lắp máy lần đầu thường mất vài giờ, và chỉ cần một chiếc tua vít. Hãy làm chậm và theo đúng thứ tự.",
    content: [
      section(
        "Chuẩn bị",
        list(
          "Tua vít bốn cạnh, tốt nhất là loại đầu có từ tính.",
          "Mặt bàn rộng, khô, đủ sáng. Tránh ngồi trên thảm.",
          "Sách hướng dẫn của mainboard và vỏ máy.",
          "Chạm tay vào một vật kim loại nối đất trước khi cầm linh kiện để xả tĩnh điện."
        )
      ),
      section(
        "Lắp CPU",
        p(
          "Đặt mainboard lên hộp của nó. Mở cần khóa socket, đặt CPU sao cho tam giác nhỏ ở góc CPU trùng với tam giác trên socket. CPU phải tự nằm vào chỗ, tuyệt đối không ấn. Sau đó hạ cần khóa xuống."
        )
      ),
      section(
        "Lắp RAM và SSD M.2",
        p(
          "Mở chốt khe RAM, xoay thanh RAM cho khớp rãnh rồi ấn đều hai đầu đến khi nghe tiếng tách. Với SSD M.2, cắm ổ chếch một góc, đè xuống rồi vặn ốc hoặc gài chốt. Nếu mainboard có miếng tản nhiệt cho M.2, nhớ bóc lớp nhựa bảo vệ trên miếng dán."
        )
      ),
      section(
        "Lắp tản nhiệt CPU",
        p(
          "Bóc nhựa ở mặt đế tản nhiệt. Nếu đế chưa có sẵn keo, cho một lượng keo cỡ hạt đậu vào giữa CPU. Vặn các ốc theo đường chéo, mỗi ốc vài vòng một lượt để lực ép đều. Cắm dây quạt vào đầu CPU_FAN."
        )
      ),
      section(
        "Đưa mainboard vào vỏ máy",
        p(
          "Lắp tấm chặn cổng phía sau nếu nó rời khỏi mainboard. Kiểm tra các trụ đồng trong vỏ máy trùng với các lỗ của mainboard, không thừa trụ nào chạm vào mặt sau. Đặt mainboard vào rồi vặn ốc vừa tay."
        )
      ),
      section(
        "Lắp nguồn và đi dây",
        list(
          "Dây 24 chân vào mainboard.",
          "Dây 8 chân CPU vào góc trên của mainboard. Đừng nhầm với dây PCIe của card đồ họa.",
          "Dây công tắc, đèn, USB và âm thanh của vỏ máy, theo sơ đồ trong sách hướng dẫn.",
          "Dây SATA cho ổ cứng nếu có."
        )
      ),
      section(
        "Lắp card đồ họa",
        p(
          "Tháo miếng chặn khe phía sau vỏ máy, cắm card vào khe PCIe dài gần CPU nhất đến khi chốt khóa lại, rồi vặn ốc giữ. Cắm dây nguồn cho card thật chặt."
        )
      ),
      section(
        "Bật máy lần đầu",
        p(
          "Cắm màn hình vào card đồ họa, không phải vào mainboard. Bật công tắc phía sau bộ nguồn rồi nhấn nút nguồn. Lần đầu máy có thể mất vài phút để nhận RAM, nhất là với DDR5, nên đừng vội tắt."
        ),
        p(
          "Khi đã vào BIOS, hãy kiểm tra máy nhận đủ RAM, ổ cứng và nhiệt độ CPU bình thường. Sau đó bật XMP hoặc EXPO, cài hệ điều hành và cập nhật driver."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "PC bật không lên hình: cách tìm lỗi từng bước",
    icon: "🩺",
    part: [Products.RAM, Products.MAIN, Products.GRAPHIC_CARD, Products.PSU],
    standfirst:
      "Quạt quay mà màn hình đen thường do một lỗi nhỏ. Hãy thử lần lượt từ cách dễ nhất trước khi nghĩ đến việc thay linh kiện.",
    content: [
      section(
        "Trước khi mở máy",
        list(
          "Màn hình đã bật và chọn đúng cổng vào chưa?",
          "Dây hình đang cắm vào card đồ họa hay vào mainboard? Nếu có card rời thì phải cắm vào card.",
          "Thử một dây hình khác hoặc một màn hình khác.",
          "Công tắc phía sau bộ nguồn đã bật chưa?",
          "Nếu máy mới lắp hoặc vừa thay RAM, chờ vài phút để máy nhận RAM."
        )
      ),
      section(
        "Xem mainboard báo gì",
        p(
          "Nhiều mainboard có bốn đèn nhỏ ghi CPU, DRAM, VGA và BOOT. Đèn nào sáng mãi thì lỗi nằm ở nhóm đó. Một số mainboard hiện mã hai ký tự hoặc phát tiếng bíp. Hãy tra ý nghĩa trong sách hướng dẫn."
        )
      ),
      section(
        "Tắt máy rồi thử lần lượt",
        p("Tắt máy, tắt công tắc nguồn và rút dây điện trước mỗi lần tháo lắp."),
        list(
          "Tháo RAM ra cắm lại cho chặt. Sau đó thử từng thanh một, ở khe mà sách hướng dẫn khuyên dùng.",
          "Tháo card đồ họa ra cắm lại, kiểm tra dây nguồn của card.",
          "Kiểm tra dây 24 chân và dây 8 chân CPU đã vào hết chưa.",
          "Nếu CPU có đồ họa tích hợp, tháo card rời và cắm màn hình vào mainboard."
        )
      ),
      section(
        "Xóa thiết lập BIOS",
        p(
          "Nếu máy hỏng sau khi bật XMP, EXPO hoặc ép xung, hãy xóa CMOS bằng nút hoặc chân cắm CLR_CMOS trên mainboard. Cách khác là rút điện, tháo pin tròn trên mainboard vài phút rồi lắp lại. Mọi thiết lập BIOS sẽ về mặc định."
        )
      ),
      section(
        "Chỉ giữ lại phần tối thiểu",
        p(
          "Tháo hết, chỉ để CPU, tản nhiệt, một thanh RAM, bộ nguồn và card đồ họa (nếu CPU không có đồ họa tích hợp). Nếu máy lên hình, lắp lại từng linh kiện một cho đến khi lỗi quay lại: linh kiện vừa lắp là nghi phạm."
        )
      ),
      section(
        "Khi nào nên mang đi sửa?",
        p(
          "Nếu ngửi thấy mùi khét, thấy linh kiện cháy đen, hoặc máy không có phản ứng gì sau tất cả các bước trên, hãy ngừng thử và mang đến nơi bảo hành. Bật đi bật lại một bộ nguồn hỏng có thể làm hỏng thêm linh kiện khác."
        )
      ),
    ],
  },
];
