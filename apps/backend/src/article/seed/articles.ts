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
    tag: ["mainboard", "socket", "chipset", "kích thước", "người mới", "bios", "pcie"],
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
    tag: ["ram", "ddr4", "ddr5", "dual channel", "xmp", "expo", "người mới"],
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
    tag: ["gpu", "vram", "đồ họa tích hợp", "độ phân giải", "chơi game", "người mới"],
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
    tag: ["psu", "80 plus", "dây nguồn", "an toàn", "công suất", "người mới"],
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
    tag: ["ssd", "hdd", "nvme", "sata", "m.2", "lưu trữ", "người mới"],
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
    tag: ["tản nhiệt", "aio", "quạt", "luồng gió", "nhiệt độ", "tiếng ồn"],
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
    tag: ["tương thích", "socket", "kích thước", "bios", "người mới", "chọn linh kiện"],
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
    tag: ["lắp ráp", "người mới", "keo tản nhiệt", "dây nguồn", "tĩnh điện", "bios"],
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
    tag: ["sửa lỗi", "cmos", "bios", "ram", "gpu", "psu"],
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
  {
    ...introduction,
    title: "CPU là gì? Nhân, luồng, xung nhịp và bộ nhớ đệm",
    icon: "⚙️",
    part: [Products.CPU],
    tag: ["cpu", "nhân luồng", "bộ nhớ đệm", "tdp", "đồ họa tích hợp", "người mới"],
    standfirst:
      "CPU là bộ não xử lý các lệnh của máy tính. Hiểu vài thông số cốt lõi giúp bạn đọc bảng cấu hình mà không bị đánh lừa bởi con số GHz hay số nhân.",
    content: [
      section(
        "Nhân và luồng là gì?",
        p(
          "Mỗi nhân vật lý có thể tự xử lý công việc độc lập. Nhiều nhân giúp máy làm tốt các việc chia nhỏ được như dựng video, nén tệp hoặc chạy nhiều ứng dụng nặng cùng lúc. Với game và tác vụ văn phòng hằng ngày, sức mạnh của từng nhân vẫn rất quan trọng."
        ),
        p(
          "Một số CPU dùng công nghệ đa luồng đồng thời (Hyper-Threading trên Intel hoặc SMT trên AMD) để một nhân xử lý hai luồng cùng lúc, nhưng cũng có dòng CPU không bật tính năng này. Nhiều CPU hiện đại còn kết hợp nhân hiệu năng cao với nhân tiết kiệm điện."
        )
      ),
      section(
        "Xung nhịp và kiến trúc",
        p(
          "Xung nhịp (GHz) cho biết tốc độ chu kỳ hoạt động của nhân, thường có mức cơ bản (base) và mức tăng tốc tối đa (boost) khi nhiệt độ và điện năng cho phép."
        ),
        p(
          "Bạn chỉ nên so xung nhịp giữa các CPU cùng kiến trúc và cùng thế hệ. Hai thế hệ khác nhau xử lý số lệnh khác nhau trong mỗi chu kỳ (IPC), nên xung nhịp cao hơn chưa chắc nhanh hơn."
        )
      ),
      section(
        "Bộ nhớ đệm (cache) và đồ họa tích hợp",
        list(
          "Bộ nhớ đệm L1, L2 và L3 là vùng nhớ siêu nhanh nằm ngay trên CPU, giúp giảm số lần phải chờ dữ liệu từ RAM. L3 lớn thường mang lại lợi ích rõ rệt trong game và một số phần mềm chuyên dụng.",
          "Đồ họa tích hợp (iGPU) cho phép máy xuất hình mà không cần card đồ họa rời. Nếu bạn chọn CPU không có đồ họa tích hợp, bắt buộc phải lắp card rời mới lên hình."
        )
      ),
      section(
        "TDP không phải là mức điện tối đa thực tế",
        p(
          "TDP là thông số tham khảo về lượng nhiệt hệ thống tản nhiệt cần giải quyết. Khi chạy tải nặng, nhiều CPU tiêu thụ điện cao hơn đáng kể so với mức TDP ghi trên hộp, tùy vào giới hạn công suất (như PL1/PL2 ở Intel hoặc PPT ở AMD) và thiết lập của mainboard."
        ),
        p(
          "Vì vậy, khi chọn bộ nguồn và tản nhiệt, hãy xem số đo điện năng tiêu thụ thực tế trong các bài thử nghiệm độc lập."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Vỏ máy (case) là gì? Kích thước, luồng gió và khoảng trống cần xem",
    icon: "📦",
    part: [Products.CASE],
    tag: ["vỏ máy", "kích thước", "luồng gió", "tương thích", "cổng kết nối", "người mới"],
    standfirst:
      "Vỏ máy không chỉ là phần nhìn bên ngoài. Nó giữ cho linh kiện gọn gàng, sạch bụi, đủ mát và quyết định bạn lắp vừa những gì.",
    content: [
      section(
        "Kích cỡ vỏ máy và chuẩn mainboard",
        list(
          "Full Tower: rất rộng, hợp dàn nhiều ổ cứng hoặc tản nhiệt nước tùy biến, nhưng nặng và tốn chỗ.",
          "Mid Tower: kích cỡ phổ biến nhất, thường lắp được mainboard ATX, Micro-ATX và Mini-ITX.",
          "Mini Tower: gọn hơn, thường dành cho Micro-ATX hoặc Mini-ITX, cần chú ý kỹ độ dài card đồ họa.",
          "SFF (máy nhỏ gọn): chủ yếu dùng Mini-ITX, đòi hỏi tính toán rất kỹ từng milimét và thường cần nguồn SFX."
        )
      ),
      section(
        "Các khoảng trống bắt buộc kiểm tra",
        list(
          "Chiều dài tối đa của card đồ họa, sau khi đã trừ độ dày quạt hoặc két nước nếu gắn ở mặt trước.",
          "Chiều cao tối đa của tản nhiệt khí CPU.",
          "Chuẩn nguồn (ATX hay SFX) và chiều dài tối đa của bộ nguồn.",
          "Vị trí và kích thước két tản nhiệt nước AIO mà vỏ hỗ trợ (240, 280 hoặc 360 mm)."
        )
      ),
      section(
        "Thiết kế mặt trước và lọc bụi",
        p(
          "Vỏ có mặt trước dạng lưới thoáng (mesh) thường cho không khí đi vào dễ hơn hẳn so với mặt kính hoặc mặt nhựa bịt kín. Linh kiện mát hơn thì quạt không phải quay nhanh, máy vừa bền vừa đỡ ồn."
        ),
        p(
          "Các tấm lọc bụi tháo lắp được ở mặt trước, nóc và đáy (dưới quạt bộ nguồn) giúp việc vệ sinh định kỳ nhẹ nhàng hơn nhiều."
        )
      ),
      section(
        "Cổng phía trước và không gian đi dây",
        p(
          "Nếu bạn thường xuyên cắm ổ di động hay tai nghe, hãy xem vỏ có sẵn cổng USB-C và đủ cổng USB-A hay không. Cổng USB-C phía trước chỉ hoạt động khi mainboard có đầu cắm nội bộ tương ứng."
        ),
        p(
          "Khoảng trống sau khay mainboard rộng rãi cùng các lỗ luồn dây có đệm cao su cũng giúp việc lắp ráp và nâng cấp về sau dễ dàng hơn."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "PCIe là gì? Hiểu về làn, thế hệ và băng thông khe cắm",
    icon: "🛤️",
    part: [Products.MAIN, Products.GRAPHIC_CARD, Products.SSD],
    tag: ["pcie", "băng thông", "mainboard", "gpu", "ssd", "tương thích"],
    standfirst:
      "Card đồ họa và SSD NVMe đều giao tiếp với CPU qua PCIe. Hiểu cách chia làn và thế hệ giúp bạn khỏi lo lắng nhầm khi ghép linh kiện.",
    content: [
      section(
        "Thế hệ và số làn (x1, x4, x8, x16)",
        p(
          "PCIe giống như một tuyến đường nhiều làn truyền dữ liệu nối thẳng thiết bị với CPU hoặc chipset. Số sau chữ x là số làn: khe x16 có 16 làn, thường dùng cho card đồ họa; ổ SSD NVMe phổ thông thường dùng 4 làn (x4)."
        ),
        list(
          "PCIe 3.0: gần 1 GB/s mỗi làn mỗi chiều (x4 khoảng 4 GB/s, x16 khoảng 16 GB/s).",
          "PCIe 4.0: gần 2 GB/s mỗi làn mỗi chiều (x4 khoảng 8 GB/s, x16 khoảng 32 GB/s).",
          "PCIe 5.0: gần 4 GB/s mỗi làn mỗi chiều (x4 khoảng 16 GB/s, x16 khoảng 64 GB/s)."
        ),
        p(
          "Các con số trên là băng thông lý thuyết chưa trừ hao giao thức, nên tốc độ đọc ghi thực tế của SSD luôn thấp hơn một chút."
        )
      ),
      section(
        "Tương thích ngược và xuôi",
        p(
          "Các thế hệ PCIe 3.0, 4.0 và 5.0 đều tương thích với nhau. Một card đồ họa PCIe 4.0 vẫn chạy bình thường trên khe PCIe 3.0 hoặc 5.0; toàn bộ kết nối sẽ tự chạy theo thế hệ thấp hơn mà hai đầu cùng hỗ trợ."
        ),
        p(
          "Trong đa số trường hợp, cắm card đồ họa x16 vào khe x16 của thế hệ liền trước ít làm giảm hiệu năng, trừ khi card vốn bị giới hạn ít làn (như x4 hoặc x8) và bị tràn VRAM."
        )
      ),
      section(
        "Làn từ CPU và làn từ chipset",
        p(
          "Khe PCIe dài gần CPU nhất và thường ít nhất một khe M.2 nối thẳng vào CPU để có độ trễ thấp. Các khe còn lại đi qua chipset và chia sẻ đường kết nối chung giữa chipset với CPU."
        ),
        p(
          "Ngoài ra, một khe trông dài bằng khe x16 về vật lý vẫn có thể chỉ nối dây điện x4 hoặc x8 bên trong."
        )
      ),
      section(
        "Lưu ý về chia sẻ làn trên mainboard",
        p(
          "Trên một số mainboard, việc gắn thêm SSD vào khe M.2 thứ hai hoặc thứ ba có thể tắt bớt một vài cổng SATA, hoặc hạ khe card đồ họa từ x16 xuống x8. Luôn kiểm tra sơ đồ hoặc bảng thông số trong sách hướng dẫn của mainboard trước khi gắn nhiều ổ."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "VRM trên mainboard là gì và khi nào nó quan trọng?",
    icon: "⚡",
    part: [Products.MAIN, Products.CPU],
    tag: ["vrm", "mainboard", "cpu", "nhiệt độ", "điện áp", "hiệu năng"],
    standfirst:
      "VRM quyết định mainboard có cấp điện sạch, ổn định và đủ mát cho CPU khi chạy nặng trong thời gian dài hay không.",
    content: [
      section(
        "VRM làm nhiệm vụ gì?",
        p(
          "Bộ nguồn đưa đường điện 12 V lên mainboard, nhưng CPU chỉ hoạt động ở mức điện áp rất thấp (thường quanh 1 V hoặc hơn một chút) với cường độ dòng điện lớn. Mạch VRM (Voltage Regulator Module) làm nhiệm vụ hạ áp và giữ nguồn điện cho CPU thật ổn định."
        ),
        p(
          "Một mạch VRM thường gồm các pha cấp điện với MOSFET (hoặc power stage tích hợp), cuộn cảm và tụ điện, thường nằm quanh phía trên và bên trái socket CPU."
        )
      ),
      section(
        "Đừng chỉ đếm số pha",
        p(
          "Thông số quảng cáo hay nhấn mạnh tổng số pha, nhưng chất lượng của linh kiện từng pha, cách thiết kế (pha thật hay chia đôi), diện tích khối tản nhiệt và luồng gió trong vỏ máy mới là yếu tố quyết định."
        ),
        p(
          "Hai mainboard ghi cùng số pha vẫn có thể chênh nhau rõ rệt về nhiệt độ VRM khi chạy tải nặng kéo dài."
        )
      ),
      section(
        "Khi nào VRM thật sự ảnh hưởng?",
        list(
          "Bạn dùng CPU tiêu thụ điện cao và thường xuyên chạy tải toàn bộ nhân như dựng hình, biên dịch mã nguồn.",
          "Bạn ép xung hoặc mở rộng giới hạn công suất cho CPU.",
          "Vỏ máy bí gió hoặc dùng tản nhiệt nước AIO không có quạt thổi nhẹ qua khu vực socket."
        ),
        p(
          "Với CPU phổ thông và nhu cầu chơi game hay văn phòng bình thường, một mạch VRM tầm trung có tản nhiệt kim loại tử tế thường là quá đủ."
        )
      ),
      section(
        "Dấu hiệu VRM quá nóng",
        p(
          "Khi VRM chạm ngưỡng nhiệt độ bảo vệ, mainboard sẽ tự động hạ xung nhịp CPU (thermal throttling) để giảm dòng điện, dù nhiệt độ nhân CPU trông không quá cao. Hiện tượng thường thấy là hiệu năng tụt theo từng đợt khi chạy tác vụ nặng nhiều phút liền."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "DDR4 và DDR5 khác nhau ở đâu? Hiểu thêm về độ trễ (CL)",
    icon: "📊",
    part: [Products.RAM],
    tag: ["ram", "ddr4", "ddr5", "độ trễ", "băng thông", "dual channel"],
    standfirst:
      "DDR5 không chỉ chạy nhanh hơn DDR4. Hai chuẩn còn khác về cấu trúc kênh, quản lý điện và cách đọc con số độ trễ.",
    content: [
      section(
        "Những khác biệt kỹ thuật chính",
        list(
          "Không lắp chung được: rãnh định vị ở chân cắm DDR4 và DDR5 nằm khác chỗ để tránh cắm nhầm.",
          "Điện áp chuẩn: DDR4 mặc định 1,2 V, còn DDR5 mặc định 1,1 V (có thể cao hơn khi bật XMP hoặc EXPO).",
          "Quản lý nguồn trên thanh RAM: DDR5 chuyển mạch điều chỉnh điện (PMIC) từ mainboard lên thẳng thanh RAM.",
          "Cấu trúc kênh con: mỗi thanh DDR5 chia đường dữ liệu 64 bit thành hai kênh con 32 bit độc lập giúp truy xuất linh hoạt hơn. Tuy vậy, bạn vẫn nên lắp hai thanh để tận dụng đủ hai kênh của bộ điều khiển nhớ trên CPU.",
          "On-die ECC: DDR5 có cơ chế tự sửa lỗi ngay bên trong chip nhớ. Nó giúp tăng độ tin cậy của chip ở mật độ cao, nhưng không thay thế được RAM ECC chuyên dụng cho máy chủ (vốn bảo vệ lỗi trên cả đường truyền từ RAM đến CPU)."
        )
      ),
      section(
        "Hiểu đúng MT/s và MHz",
        p(
          "DDR là viết tắt của Double Data Rate, nghĩa là truyền dữ liệu hai lần trong mỗi chu kỳ xung nhịp. Vì vậy DDR5-6000 có tốc độ truyền 6000 MT/s nhưng xung nhịp thực là 3000 MHz. Hiện nay dùng đơn vị MT/s sẽ rõ ràng hơn."
        )
      ),
      section(
        "Độ trễ CL và cách tính độ trễ thực",
        p(
          "CAS Latency (CL) là số chu kỳ CPU phải chờ trước khi nhận dữ liệu từ RAM. Đừng so con số CL trần giữa hai tốc độ khác nhau, vì thời gian của một chu kỳ ngắn hơn khi tốc độ MT/s cao hơn."
        ),
        p("Công thức tính độ trễ thực (đơn vị nano giây) là: CL × 2000 ÷ tốc độ (MT/s)."),
        list(
          "DDR4-3200 CL16: 16 × 2000 ÷ 3200 = 10 ns.",
          "DDR4-3600 CL18: 18 × 2000 ÷ 3600 = 10 ns.",
          "DDR5-6000 CL30: 30 × 2000 ÷ 6000 = 10 ns."
        ),
        p(
          "Dù độ trễ thực gần bằng nhau, bộ RAM có MT/s cao hơn vẫn cung cấp băng thông lớn hơn. Tuy nhiên, độ trễ chỉ là một phần nhỏ của toàn bộ các thông số phụ của RAM."
        )
      ),
      section(
        "Vì sao bốn thanh khó chạy tốc độ cao hơn hai thanh?",
        p(
          "Càng lắp nhiều thanh RAM trên mỗi kênh, bộ điều khiển nhớ trong CPU càng phải làm việc nặng hơn. Đặc biệt với DDR5, cấu hình 4 thanh thường phải hạ tốc độ xuống thấp hơn nhiều so với 2 thanh để giữ ổn định. Nếu cần dung lượng lớn, hãy ưu tiên 2 thanh dung lượng cao thay vì 4 thanh nhỏ."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Bên trong SSD: NAND, DRAM cache, HMB và chỉ số TBW",
    icon: "🔬",
    part: [Products.SSD],
    tag: ["ssd", "nvme", "lưu trữ", "bộ nhớ đệm", "tbw", "độ bền"],
    standfirst:
      "Hai ổ SSD đều ghi NVMe PCIe 4.0 nhưng khi chép tệp lớn hoặc dùng lâu lại chênh nhau rất nhiều. Lý do nằm ở linh kiện bên trong.",
    content: [
      section(
        "Các loại chip nhớ NAND",
        p(
          "Số bit lưu trong mỗi ô nhớ quyết định sự đánh đổi giữa mật độ lưu trữ, độ bền và tốc độ ghi trực tiếp:"
        ),
        list(
          "SLC (1 bit/ô): nhanh và bền nhất, ít gặp trên ổ phổ thông hoàn chỉnh.",
          "MLC (2 bit/ô): độ bền và hiệu năng tốt, hiện cũng ít thấy trên ổ tiêu dùng.",
          "TLC (3 bit/ô): phổ biến nhất hiện nay vì cân bằng tốt giữa tốc độ, độ bền và dung lượng.",
          "QLC (4 bit/ô): chứa nhiều dữ liệu trên cùng diện tích, nhưng độ bền thấp hơn và khi ghi đầy bộ nhớ đệm tốc độ có thể tụt mạnh."
        )
      ),
      section(
        "Bộ nhớ đệm SLC (SLC cache)",
        p(
          "Gần như mọi SSD TLC và QLC đều dành tạm một phần ô nhớ để ghi theo kiểu SLC nhằm tăng tốc độ tức thời. Khi bạn chép liên tục một lượng dữ liệu vượt quá vùng đệm này, ổ phải ghi trực tiếp xuống TLC hoặc QLC và tốc độ sẽ giảm rõ rệt."
        )
      ),
      section(
        "DRAM cache và HMB",
        p(
          "SSD cần một bảng ánh xạ để biết dữ liệu nằm ở đâu trên chip nhớ. Ổ có DRAM riêng giữ bảng này ngay trên ổ nên phản hồi ổn định khi chạy nặng hoặc khi ổ sắp đầy."
        ),
        p(
          "Một số SSD NVMe không có DRAM dùng tính năng HMB (Host Memory Buffer), mượn một phần rất nhỏ RAM của máy tính để lưu bảng ánh xạ. Cách này hoạt động khá tốt cho nhu cầu hằng ngày và chơi game. Riêng SSD SATA không hỗ trợ HMB."
        )
      ),
      section(
        "TBW và lệnh TRIM",
        p(
          "TBW (Terabytes Written) là tổng lượng dữ liệu ghi được hãng dùng làm mốc bảo hành (kèm theo số năm sử dụng, điều kiện nào đến trước). Vượt TBW không có nghĩa là ổ lập tức hỏng, nhưng hãng có quyền từ chối bảo hành."
        ),
        p(
          "Để ổ bền và giữ tốc độ tốt, hãy đảm bảo hệ điều hành bật lệnh TRIM (các bản Windows hiện đại bật sẵn cho SSD) và tránh lấp đầy sát 100% dung lượng ổ."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Dây nguồn modular, kích thước ATX/SFX và chuẩn ATX 3.0/3.1",
    icon: "🧰",
    part: [Products.PSU],
    tag: ["psu", "dây nguồn", "kích thước", "pcie", "an toàn", "tương thích"],
    standfirst:
      "Ngoài công suất và chứng nhận 80 Plus, bạn còn cần biết kiểu dây, kích thước bộ nguồn và chuẩn đầu cắm mới trước khi lắp máy.",
    content: [
      section(
        "Non-modular, semi-modular và full-modular",
        list(
          "Non-modular (dây liền): mọi dây gắn cố định vào nguồn. Dây thừa phải giấu sau khay mainboard.",
          "Semi-modular (bán rời): dây chính như 24 chân và CPU gắn liền, các dây còn lại tháo rời được.",
          "Full-modular (rời hoàn toàn): tháo rời toàn bộ dây, tiện đi dây, dễ thay nguồn và hợp với vỏ máy nhỏ."
        ),
        p(
          "Ba kiểu này chỉ khác về độ tiện lợi khi lắp đặt, không nói lên chất lượng điện hay độ bền của bộ nguồn."
        )
      ),
      section(
        "Kích thước chuẩn ATX, SFX và SFX-L",
        list(
          "ATX: rộng 150 mm, cao 86 mm, chiều sâu thường từ 140 đến 200 mm. Dùng cho đa số vỏ Mid Tower và Full Tower.",
          "SFX: 125 × 63,5 × 100 mm, nhỏ gọn dành cho máy Mini-ITX và SFF.",
          "SFX-L: 125 × 63,5 × 130 mm, dài hơn SFX một chút để lắp quạt lớn hơn và chạy êm hơn."
        ),
        p(
          "Có thể lắp nguồn SFX vào vỏ ATX bằng khung chuyển, nhưng thường không thể làm ngược lại."
        )
      ),
      section(
        "Chuẩn ATX 3.0 và ATX 3.1 là gì?",
        p(
          "Card đồ họa đời mới đôi khi tạo ra các xung tăng tải rất ngắn nhưng cao hơn nhiều so với mức tiêu thụ trung bình. Nguồn đạt chuẩn ATX 3.0 trở lên được thiết kế để chịu được các xung tải ngắn này tốt hơn."
        ),
        p(
          "Bản ATX 3.1 cập nhật đầu cắm nguồn phụ cho card đồ họa từ 12VHPWR sang 12V-2x6: các chân cảm biến ngắn hơn và chân cấp điện dài hơn. Nếu phích cắm chưa vào hết, đầu cắm sẽ hạn chế cấp công suất lớn nhằm giảm rủi ro nóng chảy. Hai đầu này tương thích vật lý với nhau."
        )
      ),
      section(
        "Nhắc lại quy tắc an toàn với dây rời",
        p(
          "Thứ tự chân cắm ở phía hộp nguồn không theo chuẩn chung giữa các hãng, thậm chí khác giữa các dòng của cùng một hãng. Tuyệt đối không tráo dây modular qua lại giữa hai bộ nguồn khác nhau."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Quạt vỏ máy: kích thước, lưu lượng gió, áp suất tĩnh và PWM",
    icon: "🌀",
    part: [Products.FAN, Products.CASE],
    tag: ["quạt", "luồng gió", "tản nhiệt", "tiếng ồn", "vỏ máy", "điện áp"],
    standfirst:
      "Không phải quạt nào cũng như nhau. Chọn đúng loại theo vị trí lắp giúp máy mát hơn ở mức độ ồn dễ chịu hơn.",
    content: [
      section(
        "Kích thước 120 mm và 140 mm",
        p(
          "Hai kích thước phổ biến nhất là 120 mm và 140 mm. Quạt lớn hơn thường đẩy được cùng lượng gió ở vòng tua thấp hơn, nên âm thanh phát ra trầm và êm hơn. Trước khi mua, hãy kiểm tra vỏ máy hoặc két nước hỗ trợ kích thước nào."
        )
      ),
      section(
        "Lưu lượng gió (CFM) và áp suất tĩnh (mmH2O)",
        list(
          "Quạt thiên về lưu lượng gió (airflow): hợp với vị trí thoáng như hút mặt trước ít lưới dày hoặc thổi thoát ở phía sau.",
          "Quạt thiên về áp suất tĩnh (static pressure): cánh thường rộng và khít hơn, hợp để đẩy gió xuyên qua lá nhôm tản nhiệt CPU, két nước AIO hoặc tấm lọc bụi dày."
        )
      ),
      section(
        "3-pin (DC) và 4-pin (PWM)",
        list(
          "Quạt 3-pin điều tốc bằng cách thay đổi điện áp cấp vào. Dải chỉnh thường hẹp hơn vì điện áp quá thấp thì quạt ngừng quay.",
          "Quạt 4-pin (PWM) luôn nhận 12 V và dùng chân thứ tư để nhận tín hiệu điều tốc. Nhờ vậy quạt chỉnh được vòng tua mịn hơn, hạ tốc thấp hơn và dễ tạo đường cong quạt êm ái."
        ),
        p(
          "Hầu hết đầu cắm quạt 4-pin trên mainboard đều cắm được quạt 3-pin; chỉ cần vào BIOS chuyển chế độ đầu cắm đó sang DC."
        )
      ),
      section(
        "Bạc đạn và giới hạn dòng khi nối tiếp",
        p(
          "Quạt dùng bạc trượt (sleeve) thường êm lúc mới nhưng nhanh mòn hơn, nhất là khi gắn nằm ngang. Quạt fluid dynamic bearing (FDB) hoặc thủy lực cân bằng tốt giữa độ bền và độ êm. Quạt bi kép (dual ball) rất bền nhưng đôi khi có tiếng rào nhỏ ở vòng tua thấp."
        ),
        p(
          "Mỗi đầu cắm quạt trên mainboard thường chỉ chịu khoảng 1 A (12 W ở 12 V). Nếu nối tiếp (daisy-chain) nhiều quạt hoặc quạt công suất cao, hãy cộng dòng tối đa của chúng và cân nhắc dùng bộ chia có cấp nguồn SATA riêng."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "Các cổng kết nối phía sau mainboard và trên vỏ máy",
    icon: "🔗",
    part: [Products.MAIN, Products.CASE],
    tag: ["cổng kết nối", "usb", "mainboard", "vỏ máy", "mạng", "wi-fi"],
    standfirst:
      "USB Type-C chưa chắc đã nhanh hay xuất được hình, và ăng-ten Wi-Fi cũng ảnh hưởng tới Bluetooth. Dưới đây là những điều dễ nhầm nhất.",
    content: [
      section(
        "Cách phân biệt tốc độ USB",
        list(
          "USB 2.0: tối đa 480 Mbps, dư dùng cho chuột, bàn phím và thiết bị thu không dây.",
          "USB 3.2 Gen 1 (trước đây gọi là USB 3.0 hoặc 3.1 Gen 1): 5 Gbps.",
          "USB 3.2 Gen 2: 10 Gbps.",
          "USB 3.2 Gen 2x2: 20 Gbps (chỉ có trên cổng Type-C).",
          "USB4: phổ biến ở mức 20 hoặc 40 Gbps (bản mới hơn còn cao hơn)."
        ),
        p(
          "Hình dạng đầu cắm (Type-A hay Type-C) không quyết định tốc độ hay tính năng. Không phải cổng Type-C nào trên máy bàn cũng hỗ trợ xuất hình ảnh hay sạc nhanh công suất cao."
        )
      ),
      section(
        "Mạng dây, Wi-Fi và âm thanh",
        list(
          "Cổng mạng dây phổ biến là 1 Gbps hoặc 2,5 Gbps. Tốc độ thực tế luôn bị giới hạn bởi mắt xích chậm nhất trong hệ thống: gói cước mạng, router, dây cáp (như Cat5e/Cat6) hoặc cổng trên máy.",
          "Với mainboard có sẵn Wi-Fi, hãy vặn đủ ăng-ten đi kèm. Ăng-ten này thường kiêm luôn sóng Bluetooth, tháo ra sóng sẽ rất yếu.",
          "Các cổng 3,5 mm phía sau phục vụ loa, tai nghe và micro; một số mainboard có thêm cổng quang (Optical/S/PDIF)."
        )
      ),
      section(
        "Cổng xuất hình trên mainboard",
        p(
          "Cổng HDMI hoặc DisplayPort trên mainboard chỉ hoạt động khi CPU có đồ họa tích hợp. Nếu máy có lắp card đồ họa rời, hãy cắm dây màn hình trực tiếp vào card đồ họa."
        )
      ),
      section(
        "Đầu cắm nội bộ cần chú ý",
        list(
          "Đầu cắm USB 3.0 mặt trước (19 chân) có chân nhỏ rất dễ cong nếu ấn lệch.",
          "Đầu cắm USB-C mặt trước (Type-E) chỉ xuất hiện trên một số mainboard.",
          "Đầu đèn RGB có hai chuẩn khác hẳn nhau: RGB 4 chân chạy 12 V và ARGB 3 chân chạy 5 V. Tuyệt đối không cắm nhầm thiết bị 5 V vào chân 12 V vì sẽ cháy đèn ngay."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "HDMI, DisplayPort và các thông số màn hình cần hiểu",
    icon: "🖥️",
    part: [Products.GRAPHIC_CARD],
    tag: ["màn hình", "cáp hình", "hdmi", "displayport", "tần số quét", "độ phân giải"],
    standfirst:
      "Chọn đúng dây hình và hiểu vài thông số cơ bản giúp màn hình chạy hết độ phân giải lẫn tần số quét mà bạn đã bỏ tiền mua.",
    content: [
      section(
        "HDMI hay DisplayPort?",
        p(
          "Với màn hình máy tính, DisplayPort thường là lựa chọn an toàn nhất để chạy đầy đủ tần số quét và các tính năng đồng bộ hình ảnh (Adaptive-Sync). HDMI phổ biến trên tivi, máy chiếu và các màn hình đa dụng; bản HDMI 2.1 có băng thông rất cao cho 4K tần số quét cao."
        ),
        p(
          "Hầu hết kết nối HDMI 2.0 hỗ trợ 4K ở 60 Hz, còn HDMI 2.1 và DisplayPort 1.4 trở lên đáp ứng tốt độ phân giải và tần số quét cao hơn (nhiều chế độ rất cao dùng thêm chuẩn nén hình ảnh DSC khó phân biệt bằng mắt thường)."
        )
      ),
      section(
        "Độ phân giải, mật độ điểm ảnh và tần số quét",
        list(
          "Độ phân giải (1080p, 1440p, 4K) là số điểm ảnh trên màn hình. Màn hình càng to thì càng cần độ phân giải cao để hình không bị rỗ (mật độ điểm ảnh PPI đủ tốt).",
          "Tần số quét (Hz) là số lần màn hình làm mới hình mỗi giây. Chuyển từ 60 Hz lên 120 Hz hoặc cao hơn giúp thao tác chuột và game chuyển động mượt rõ rệt.",
          "Thời gian phản hồi (response time) đo tốc độ đổi màu của điểm ảnh, ảnh hưởng đến hiện tượng bóng mờ khi chuyển động nhanh; nó khác với độ trễ đầu vào (input lag)."
        )
      ),
      section(
        "VRR, G-Sync và FreeSync",
        p(
          "Tần số quét thay đổi (VRR / Adaptive-Sync) cho phép màn hình khớp nhịp làm tươi với số khung hình mà card đồ họa xuất ra. Điều này giúp giảm xé hình mà không tạo độ trễ nặng như V-Sync kiểu cũ."
        ),
        p(
          "Để tính năng này hoạt động, cần cả màn hình, card đồ họa và dây cáp đều hỗ trợ, đồng thời bật nó trong menu màn hình lẫn phần mềm điều khiển card đồ họa."
        )
      ),
      section(
        "Lỗi hay gặp sau khi lắp màn hình mới",
        p(
          "Rất nhiều người cắm màn hình tần số quét cao nhưng quên vào phần cài đặt hiển thị của hệ điều hành để đổi từ 60 Hz lên mức tối đa. Ngoài ra, hãy ưu tiên dùng dây cáp đi kèm màn hình hoặc dây đạt đúng chuẩn tốc độ để tránh chớp màn hình hay bị khóa tần số quét."
        )
      ),
    ],
  },
  {
    ...introduction,
    title: "BIOS, UEFI, TPM 2.0 và Secure Boot là gì?",
    icon: "🔐",
    part: [Products.MAIN],
    tag: ["bios", "uefi", "mainboard", "windows", "an toàn", "khởi động"],
    standfirst:
      "Trước khi hệ điều hành chạy, firmware trên mainboard sẽ đánh thức và kiểm tra từng linh kiện. Đây là các thuật ngữ bạn sẽ gặp ngay lần đầu bật máy.",
    content: [
      section(
        "Từ BIOS cũ đến UEFI hiện đại",
        p(
          "Người dùng vẫn quen gọi chung là BIOS, nhưng hầu hết mainboard ngày nay chạy UEFI. So với BIOS cũ chỉ dùng bàn phím trên nền chữ, UEFI có giao diện đồ họa dùng được chuột, khởi động nhanh hơn và hỗ trợ khởi động từ ổ cứng lớn hơn 2 TB nhờ chuẩn phân vùng GPT."
        )
      ),
      section(
        "Những việc UEFI quản lý",
        list(
          "Khởi tạo và kiểm tra CPU, RAM, card đồ họa, ổ cứng trước khi trao quyền cho hệ điều hành.",
          "Thứ tự thiết bị khởi động (Boot Order).",
          "Bật XMP/EXPO cho RAM, chỉnh đường cong quạt và bật công nghệ ảo hóa (VT-x trên Intel hoặc SVM trên AMD) khi chạy máy ảo, Docker hoặc WSL2."
        )
      ),
      section(
        "GPT và MBR khác nhau ra sao?",
        p(
          "MBR là chuẩn bảng phân vùng cũ, giới hạn ổ khởi động tối đa 2 TB và chỉ có tối đa 4 phân vùng chính. GPT là chuẩn mới đi cùng UEFI, vượt qua giới hạn dung lượng 2 TB và lưu bản sao dự phòng bảng phân vùng để an toàn hơn."
        )
      ),
      section(
        "TPM 2.0 và Secure Boot",
        list(
          "TPM 2.0 (Trusted Platform Module) là thành phần bảo mật dùng để lưu khóa mã hóa và xác thực phần cứng. Trên máy phổ thông hiện nay, nó thường được tích hợp sẵn trong CPU (Intel PTT hoặc AMD fTPM) chứ không cần gắn chip rời.",
          "Secure Boot kiểm tra chữ ký số của trình khởi động để ngăn mã độc chạy trước cả hệ điều hành."
        ),
        p(
          "Để cài Windows 11 theo yêu cầu của Microsoft, máy cần có TPM 2.0 và firmware UEFI hỗ trợ Secure Boot, còn ổ khởi động dùng GPT."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Cách thiết lập PC mới sau khi lắp xong",
    icon: "🚀",
    part: [Products.MAIN, Products.RAM, Products.SSD, Products.GRAPHIC_CARD],
    tag: ["người mới", "bios", "driver", "windows", "xmp", "expo"],
    standfirst:
      "Máy lên hình mới chỉ là một nửa chặng đường. Vài bước thiết lập đúng giúp PC chạy đúng tốc độ và ổn định ngay từ đầu.",
    content: [
      section(
        "Kiểm tra nhanh trong BIOS/UEFI",
        list(
          "Xem máy đã nhận đủ dung lượng RAM và tất cả ổ cứng chưa.",
          "Theo dõi nhiệt độ CPU ở chế độ chờ trong vài phút: nếu tăng vọt bất thường, hãy tắt máy kiểm tra lại cách lắp tản nhiệt và miếng nhựa bảo vệ mặt đế.",
          "Kiểm tra quạt CPU và các quạt vỏ đều quay."
        )
      ),
      section(
        "Bật XMP/EXPO và các tùy chọn nên có",
        p(
          "Bật XMP (Intel) hoặc EXPO (AMD) để RAM chạy đúng tốc độ quảng cáo. Bạn cũng có thể bật Resizable BAR (hoặc Smart Access Memory trên hệ thống AMD) nếu dùng card đồ họa và CPU đời mới ở chế độ UEFI (tắt CSM)."
        ),
        p(
          "Nếu gặp lỗi mất ổn định sau khi bật XMP/EXPO, tạm tắt đi để cài xong hệ điều hành rồi kiểm tra lại sau."
        )
      ),
      section(
        "Cài đặt hệ điều hành",
        p(
          "Tạo USB cài đặt Windows hoặc Linux trực tiếp từ trang chủ chính thức. Nếu máy có nhiều ổ cứng, có thể tạm rút dây hoặc tháo các ổ phụ trước khi cài để chắc chắn phân vùng khởi động nằm gọn trên ổ hệ điều hành."
        )
      ),
      section(
        "Cài driver từ đúng nguồn",
        list(
          "Tải driver chipset từ trang của AMD, Intel hoặc trang hỗ trợ mainboard.",
          "Tải driver card đồ họa trực tiếp từ NVIDIA, AMD hoặc Intel.",
          "Cài driver mạng dây, Wi-Fi, Bluetooth và âm thanh nếu hệ điều hành chưa tự nhận đủ.",
          "Tránh các phần mềm tự dò driver không rõ nguồn gốc."
        )
      ),
      section(
        "Những bước cuối dễ bị quên",
        list(
          "Vào cài đặt hiển thị trong hệ điều hành để chỉnh tần số quét của màn hình lên đúng mức tối đa.",
          "Bật đồng bộ VRR/Adaptive-Sync nếu màn hình hỗ trợ.",
          "Cập nhật bản vá hệ điều hành và kiểm tra dung lượng ổ cứng đã hiển thị đủ."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Cách chỉnh luồng gió và đường cong quạt cho máy mát, êm",
    icon: "💨",
    part: [Products.FAN, Products.CASE, Products.COOLER, Products.AIO],
    tag: ["luồng gió", "quạt", "nhiệt độ", "tiếng ồn", "tản nhiệt", "bios"],
    standfirst:
      "Thay vì cho tất cả quạt quay tối đa hoặc lắp càng nhiều quạt càng tốt, hãy sắp xếp đúng hướng và chỉnh đường cong quạt hợp lý.",
    content: [
      section(
        "Nguyên tắc áp suất dương nhẹ",
        p(
          "Lý tưởng nhất là lượng gió hút vào qua các tấm lọc bụi lớn hơn hoặc xấp xỉ lượng gió thổi ra. Cách này tạo áp suất dương nhẹ bên trong vỏ máy, hạn chế không khí không qua lọc (kèm bụi mịn) len vào từ các khe hở."
        ),
        p(
          "Kiểm tra mũi tên hướng gió trên khung quạt trước khi bắt vít. Với đa số quạt thường, gió đi từ mặt thoáng vào và thoát ra phía có các thanh đỡ động cơ."
        )
      ),
      section(
        "Bố trí quạt và két tản nhiệt nước",
        list(
          "Hút gió mát vào từ mặt trước và đáy (nếu đáy có lọc bụi và thoáng).",
          "Thổi gió nóng ra ở mặt sau và nóc vỏ máy.",
          "Với két AIO gắn ở nóc (thổi ra): máy bơm không lo bọt khí, card đồ họa mát hơn đôi chút, nhưng két dùng không khí ấm hơn một chút bên trong vỏ.",
          "Với két AIO gắn ở mặt trước (hút vào): CPU mát hơn một chút, nhưng khí ấm từ két đi vào bên trong hướng về card đồ họa. Luôn đặt điểm cao nhất của két cao hơn máy bơm."
        )
      ),
      section(
        "Cách chỉnh đường cong quạt (fan curve) trong BIOS",
        list(
          "Đặt một mức tốc độ thấp, cố định và thật êm khi máy ở nhiệt độ chờ (ví dụ dưới 45–50 °C).",
          "Cho quạt tăng tốc dần đều khi nhiệt độ leo thang thay vì nhảy vọt theo bậc thang đột ngột.",
          "Bật độ trễ tăng/giảm tốc (step-up/step-down time hoặc hysteresis) nếu BIOS có tùy chọn này, để quạt không hú lên rồi tắt ngay mỗi khi CPU tải nhói vài giây."
        )
      ),
      section(
        "Kiểm chứng hiệu quả",
        p(
          "Đừng chỉnh theo cảm giác: hãy đo nhiệt độ CPU và GPU khi chơi game hoặc chạy tải nặng trong khoảng 15–20 phút, rồi thử điều chỉnh từng bước nhỏ. Đảm bảo mặt trước, phía sau và gầm vỏ máy có đủ khoảng thoáng để gió lưu thông."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Máy tính quá nóng: cách nhận biết, kiểm tra và hạ nhiệt",
    icon: "🌡️",
    part: [Products.CPU, Products.GRAPHIC_CARD, Products.COOLER, Products.AIO, Products.CASE],
    tag: ["nhiệt độ", "tản nhiệt", "keo tản nhiệt", "vệ sinh", "sửa lỗi", "hiệu năng"],
    standfirst:
      "CPU và GPU hiện đại thường tự giảm tốc trước khi bị hỏng vì nhiệt. Điều quan trọng là tìm đúng nguyên nhân thay vì vội mua tản nhiệt mới.",
    content: [
      section(
        "Nhận biết quá nhiệt và hạ xung (thermal throttling)",
        p(
          "Khi linh kiện chạm ngưỡng nhiệt độ thiết kế, nó sẽ tự động hạ xung nhịp để hạ nhiệt. Dấu hiệu thường gặp là hiệu năng đột ngột sụt giảm hoặc giật khung hình sau một lúc chạy nặng, kèm tiếng quạt hú hết cỡ."
        ),
        p(
          "Hãy dùng phần mềm theo dõi phần cứng để xem nhiệt độ khi nghỉ lẫn khi tải nặng. Đừng quên yếu tố nhiệt độ phòng: với tản nhiệt khí hoặc AIO, linh kiện không bao giờ mát hơn không khí trong phòng."
        )
      ),
      section(
        "Những nguyên nhân phổ biến nhất",
        list(
          "Bụi bẩn bịt kín lá nhôm tản nhiệt và tấm lọc bụi.",
          "Quạt tản nhiệt bị hỏng, kẹt hoặc cắm nhầm đầu cắm; với AIO là máy bơm không chạy hoặc bọt khí kẹt trong bơm.",
          "Keo tản nhiệt khô cứng sau nhiều năm, bôi thiếu hoặc mặt đế ép không đều.",
          "Với máy mới lắp: quên bóc miếng nhựa bảo vệ ở đáy tản nhiệt.",
          "Vỏ máy bí gió hoặc bị đặt sát tường, sát gầm bàn kín."
        )
      ),
      section(
        "Cách xử lý từ dễ đến khó",
        list(
          "Dọn sạch bụi ở tấm lọc, quạt và khe tản nhiệt.",
          "Kiểm tra lại tốc độ quạt/bơm trong BIOS hoặc phần mềm theo dõi.",
          "Mở thử nắp hông vỏ máy khi tải nặng: nếu nhiệt độ giảm mạnh tức thì, vấn đề nằm chủ yếu ở luồng gió của vỏ máy.",
          "Tháo tản nhiệt, lau sạch keo cũ bằng cồn isopropyl, tra lại keo mới và siết ốc chéo đều tay.",
          "Người có kinh nghiệm có thể cân nhắc chỉnh giới hạn công suất hoặc giảm nhẹ điện áp (undervolt) rồi kiểm tra kỹ độ ổn định."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Vệ sinh và bảo trì PC định kỳ đúng cách",
    icon: "🧹",
    part: [Products.CASE, Products.FAN, Products.COOLER, Products.PSU],
    tag: ["vệ sinh", "bảo trì", "nhiệt độ", "quạt", "tĩnh điện", "an toàn"],
    standfirst:
      "Vệ sinh đúng cách giúp máy mát và bền nhiều năm. Làm sai cách như xịt quạt quay tít hay dùng máy hút bụi gia đình lại dễ gây hỏng linh kiện.",
    content: [
      section(
        "Bao lâu nên vệ sinh một lần?",
        p(
          "Với phòng ít bụi, bạn có thể kiểm tra tấm lọc bụi mỗi 1–2 tháng và vệ sinh nhẹ bên trong mỗi 6 tháng. Nếu nhà nuôi thú cưng, ở gần đường lớn hoặc đặt thùng máy dưới sàn, hãy làm thường xuyên hơn."
        )
      ),
      section(
        "Chuẩn bị an toàn",
        list(
          "Tắt máy, gạt công tắc nguồn về vị trí tắt và rút dây điện khỏi ổ cắm.",
          "Nhấn giữ nút nguồn trên vỏ máy vài giây để xả điện còn lưu trong tụ.",
          "Mang thùng máy ra nơi thoáng gió nếu thổi bụi.",
          "Tuyệt đối không mở vỏ bộ nguồn để vệ sinh bên trong."
        )
      ),
      section(
        "Những quy tắc khi thổi và lau bụi",
        list(
          "Giữ chặt cánh quạt bằng tay hoặc kẹp mềm trước khi xịt khí nén hay máy thổi bụi. Để quạt quay vút ở tốc độ cao có thể làm hỏng bạc đạn và tạo điện ngược về đầu cắm mainboard.",
          "Không đưa đầu vòi máy hút bụi gia đình vào sát bo mạch vì dễ sinh tĩnh điện và va quẹt làm bong linh kiện nhỏ.",
          "Dùng chổi lông mềm chống tĩnh điện và khăn sợi nhỏ khô cho các bề mặt nhựa, kính hoặc cánh quạt.",
          "Chỉ tháo tản nhiệt để thay keo khi nhiệt độ tăng bất thường hoặc khi bạn vốn phải tháo nó ra để nâng cấp; không cần tháo lắp thay keo theo lịch nếu máy vẫn mát."
        )
      ),
      section(
        "Bảo trì phần mềm đi kèm",
        list(
          "Kiểm tra sức khỏe SSD/HDD định kỳ qua chỉ số SMART.",
          "Cập nhật bản vá bảo mật của hệ điều hành và dọn các chương trình khởi động cùng máy không còn cần thiết.",
          "Rà soát lại bản sao lưu các tệp quan trọng."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Cách đi dây gọn gàng và an toàn trong vỏ máy",
    icon: "🧵",
    part: [Products.PSU, Products.CASE, Products.MAIN],
    tag: ["đi dây", "dây nguồn", "lắp ráp", "vỏ máy", "psu", "an toàn"],
    standfirst:
      "Đi dây gọn không chỉ để đẹp: nó giúp dễ tháo lắp nâng cấp, không cạ cánh quạt và tránh bẻ gập làm hỏng các đầu cắm công suất lớn.",
    content: [
      section(
        "Đi dây gọn ảnh hưởng gì đến nhiệt độ?",
        p(
          "Trong các vỏ máy hiện đại, dây hơi rối phía trước ít làm nhiệt độ thay đổi đáng kể trừ khi cả búi dây chắn ngay trước đường gió của quạt. Lợi ích lớn nhất của đi dây gọn là dễ kiểm tra sự cố, dễ vệ sinh và đảm bảo không dây nào cọ vào cánh quạt."
        )
      ),
      section(
        "Thứ tự đi dây nên làm",
        list(
          "Luồn dây 8 chân CPU trước khi gắn tản nhiệt tháp lớn vì góc trên bên trái mainboard thường rất chật.",
          "Tiếp theo là dây 24 chân mainboard và các dây mặt trước (nút nguồn, USB, âm thanh).",
          "Dây SATA cho ổ cứng (nếu dùng) và các dây quạt, đèn RGB.",
          "Dây nguồn card đồ họa đi sau cùng."
        )
      ),
      section(
        "An toàn cho đầu cắm nguồn card đồ họa",
        p(
          "Với các đầu cắm công suất lớn, đặc biệt là 12VHPWR / 12V-2x6, hãy ấn phích thật sâu cho đến khi hai mặt áp sát hoàn toàn và chốt gài ăn khớp. Tránh bẻ gập dây quá sát phần nhựa đầu cắm; chỉ nên uốn cong nhẹ sau khi dây đã ra khỏi phích một đoạn."
        ),
        p(
          "Nếu card dùng nhiều đầu PCIe 8 chân, hãy ưu tiên kéo các sợi cáp riêng biệt từ nguồn thay vì dùng một sợi tách đôi cho toàn bộ khi nguồn có đủ dây."
        )
      ),
      section(
        "Dây buộc và tránh căng giắc",
        list(
          "Dùng dây dán velcro thay vì dây rút nhựa nếu bạn dự định còn nâng cấp; nếu dùng dây rút nhựa, đừng siết quá chặt làm hằn lớp vỏ dây.",
          "Không kéo căng dây vào các cổng USB 3.0 hay cổng SATA để tránh làm gãy hoặc lỏng chân cắm.",
          "Nhắc lại: chỉ dùng đúng bộ dây nguồn đi kèm của chính bộ nguồn đang lắp."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Nâng cấp PC cũ: nên nâng linh kiện nào trước?",
    icon: "📈",
    part: [Products.SSD, Products.RAM, Products.GRAPHIC_CARD, Products.CPU, Products.PSU],
    tag: ["nâng cấp", "tương thích", "ssd", "ram", "gpu", "cpu"],
    standfirst:
      "Nâng sai linh kiện tốn tiền mà máy vẫn chậm. Hãy tìm đúng điểm nghẽn trước khi rút ví.",
    content: [
      section(
        "Tìm điểm nghẽn trước tiên",
        p(
          "Hãy mở Task Manager (hoặc phần mềm theo dõi tương đương) ngay khi bạn đang làm tác vụ thấy chậm: chơi game, dựng video hoặc mở hàng chục tab trình duyệt."
        ),
        list(
          "Ổ đĩa thường xuyên chạm 100% và máy khựng khi mở ứng dụng: khả năng cao hệ điều hành vẫn nằm trên HDD hoặc SSD đã quá đầy/yếu.",
          "RAM gần đầy 90–100%: máy phải ghi tạm xuống ổ cứng, gây giật rõ rệt.",
          "GPU chạy sát 95–100% khi chơi game: nâng card đồ họa sẽ cho hiệu quả rõ nhất.",
          "GPU chưa chạy hết công suất mà khung hình vẫn thấp và CPU tải nặng: CPU đang là điểm nghẽn."
        )
      ),
      section(
        "Những nâng cấp thường mang lại khác biệt rõ nhất",
        list(
          "Chuyển hệ điều hành từ HDD sang SSD: nâng cấp dễ nhận thấy nhất trên máy cũ.",
          "Nâng RAM lên mức đủ dùng và chạy kênh đôi (dual channel).",
          "Đổi card đồ họa phù hợp hơn với độ phân giải và tần số quét của màn hình.",
          "Nâng CPU trong cùng socket, sau khi kiểm tra BIOS và khả năng cấp điện của mainboard."
        )
      ),
      section(
        "Kiểm tra trước khi mua đồ nâng cấp",
        list(
          "Bộ nguồn có đủ công suất và đúng đầu cắm cho card đồ họa mới không?",
          "Vỏ máy có đủ chiều dài cho card mới hoặc đủ chiều cao cho tản nhiệt mới không?",
          "Với máy bộ lắp sẵn từ các hãng lớn: hãy kiểm tra xem mainboard, nguồn và vỏ máy có dùng chuẩn riêng (không theo ATX chuẩn) hay không.",
          "Nếu phải cập nhật BIOS để nhận CPU mới, hãy làm bước đó khi vẫn còn lắp CPU cũ."
        )
      ),
      section(
        "Khi nào không nên nâng lẻ từng món?",
        p(
          "Nếu nền tảng đã quá cũ khiến việc đổi CPU kéo theo phải thay cả mainboard lẫn RAM, hoặc bộ nguồn đã xuống cấp nặng không đủ an toàn cho linh kiện mới, hãy cân nhắc lên đời cả cụm và sao lưu sạch dữ liệu trước khi thao tác."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Máy tự tắt, treo hoặc màn hình xanh: cách khoanh vùng lỗi",
    icon: "🧯",
    part: [Products.RAM, Products.PSU, Products.SSD, Products.CPU, Products.GRAPHIC_CARD],
    tag: ["sửa lỗi", "ổn định", "ram", "psu", "driver", "nhiệt độ"],
    standfirst:
      "Mỗi kiểu sập nguồn hay màn hình xanh đều gợi ý một nhóm nguyên nhân riêng. Khoanh vùng có thứ tự giúp bạn đỡ thay nhầm linh kiện.",
    content: [
      section(
        "Phân biệt triệu chứng",
        list(
          "Tắt phụt ngay lập tức khi đang tải nặng (không hiện màn hình xanh): thường liên quan đến mạch bảo vệ bộ nguồn, quá nhiệt, lỏng dây nguồn hoặc chạm mạch.",
          "Màn hình xanh (BSOD), đứng hình hoặc ứng dụng tự thoát ngẫu nhiên: thường do RAM không ổn định, driver lỗi, tệp hệ điều hành hỏng, CPU giảm áp/ép xung quá mức hoặc ổ cứng lỗi.",
          "Chỉ văng hoặc đứng khi chơi game hay dựng hình nặng: nghi ngờ driver card đồ họa, dây nguồn card, nhiệt độ hoặc nguồn không chịu nổi xung tải."
        )
      ),
      section(
        "Quy tắc vàng: đổi từng thứ một",
        p(
          "Nếu thay liền ba thứ cùng lúc, bạn sẽ không biết thứ nào gây lỗi hay sửa được lỗi. Ghi lại thời điểm xảy ra sự cố và mã lỗi (nếu có) trước khi thử nghiệm."
        )
      ),
      section(
        "Thứ tự kiểm tra hợp lý",
        list(
          "Tắt mọi ép xung, giảm áp (undervolt) và tạm tắt XMP/EXPO để đưa phần cứng về mặc định. Nếu hết lỗi, thủ phạm nằm ở thiết lập xung hoặc điện áp.",
          "Theo dõi nhiệt độ CPU và GPU khi tải.",
          "Kiểm tra RAM bằng Windows Memory Diagnostic hoặc công cụ chuyên dụng như MemTest86, rồi thử từng thanh một nếu nghi ngờ lỗi thanh RAM.",
          "Xem chỉ số SMART của ổ SSD/HDD.",
          "Kiểm tra tệp hệ thống Windows bằng hai lệnh trong Command Prompt quyền quản trị: sfc /scannow và DISM /Online /Cleanup-Image /RestoreHealth.",
          "Cài sạch lại driver card đồ họa từ trang chủ của hãng."
        )
      ),
      section(
        "Xem nhật ký lỗi hệ thống",
        p(
          "Trong Windows, Event Viewer (mục Critical và Error quanh đúng giờ máy sập) và các mã dừng trên màn hình xanh giúp bạn biết lỗi phát sinh từ tệp driver nào hay phần cứng nào."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Sao lưu dữ liệu và quy tắc 3-2-1 ai cũng nên biết",
    icon: "🗄️",
    part: [Products.SSD, Products.HDD],
    tag: ["sao lưu", "lưu trữ", "ssd", "hdd", "raid", "an toàn"],
    standfirst:
      "Ổ cứng nào rồi cũng có thể hỏng, hoặc bạn có thể xóa nhầm tệp. Sao lưu đúng cách nhẹ nhàng hơn nhiều so với việc cố cứu dữ liệu đã mất.",
    content: [
      section(
        "Vì sao RAID không phải là bản sao lưu?",
        p(
          "Nhiều người lắp hai ổ chạy RAID 1 (ghi song song dữ liệu giống hệt nhau) rồi yên tâm không sao lưu nữa. Thực tế, RAID 1 chỉ giúp máy chạy tiếp nếu một trong hai ổ đột ngột hỏng vật lý."
        ),
        p(
          "Nếu bạn lỡ tay xóa nhầm tệp, bị mã độc mã hóa dữ liệu, bộ nguồn cháy kéo theo cả máy hay mất trộm, cả hai ổ trong RAID 1 đều mất dữ liệu như nhau. Riêng RAID 0 chỉ tăng tốc độ gộp ổ: chỉ cần một ổ hỏng là mất toàn bộ."
        )
      ),
      section(
        "Quy tắc sao lưu 3-2-1",
        list(
          "3 bản sao dữ liệu: 1 bản gốc đang dùng và 2 bản sao lưu.",
          "2 loại thiết bị hoặc phương tiện lưu trữ khác nhau: ví dụ ổ trong máy và ổ cứng gắn ngoài (hoặc NAS).",
          "1 bản nằm ngoài địa điểm chính: ví dụ dịch vụ đám mây hoặc ổ cứng để ở nơi khác, phòng khi cháy nổ, ngập nước hoặc mất cắp."
        )
      ),
      section(
        "Nên sao lưu gì?",
        p(
          "Bạn không nhất thiết phải sao lưu cả hệ điều hành lẫn hàng trăm GB game vì chúng tải và cài lại được. Hãy ưu tiên ảnh, video gia đình, tài liệu công việc, mã nguồn dự án và các tệp khóa bảo mật."
        )
      ),
      section(
        "Tự động hóa và thử khôi phục",
        p(
          "Một lịch sao lưu tự động luôn đáng tin hơn việc tự nhắc mình chép tệp mỗi cuối tháng. Thỉnh thoảng hãy thử mở lại vài tệp trong bản sao lưu để chắc chắn dữ liệu không bị lỗi và bạn thực sự khôi phục được khi cần."
        )
      ),
    ],
  },
  {
    ...guide,
    title: "Cách cập nhật BIOS an toàn mà không làm hỏng mainboard",
    icon: "🔄",
    part: [Products.MAIN, Products.CPU],
    tag: ["bios", "uefi", "mainboard", "nâng cấp", "an toàn", "khởi động"],
    standfirst:
      "Cập nhật BIOS không còn đáng sợ như xưa nếu làm đúng bước chuẩn bị. Vấn đề thường xảy ra do tải nhầm bản hoặc mất điện giữa chừng.",
    content: [
      section(
        "Khi nào nên (và không nên) cập nhật BIOS?",
        list(
          "Nên cập nhật khi bạn lắp CPU đời mới hơn, gặp lỗi không ổn định đã được hãng khắc phục, hoặc có bản vá bảo mật quan trọng.",
          "Nếu máy đang chạy hoàn toàn ổn định và không có vấn đề bảo mật hay tương thích nào, bạn không bắt buộc phải chạy theo mọi bản BIOS mới."
        )
      ),
      section(
        "Chuẩn bị kỹ trước khi cập nhật",
        list(
          "Kiểm tra đúng tên model mainboard VÀ cả phiên bản phần cứng (ví dụ Rev 1.0 hay Rev 1.1) in trên bo mạch hoặc hộp.",
          "Đọc kỹ ghi chú phát hành (release notes): một số bản BIOS mới yêu cầu cập nhật driver chipset trước hoặc phải đi qua một bản trung gian.",
          "Nếu bạn dùng mã hóa ổ đĩa BitLocker trên Windows, hãy tạm dừng BitLocker hoặc chắc chắn bạn đã lưu khóa khôi phục (recovery key) ra ngoài máy.",
          "Ghi lại các thiết lập quan trọng (XMP/EXPO, đường cong quạt, thứ tự khởi động, ảo hóa) vì cập nhật BIOS thường đưa mọi thứ về mặc định."
        )
      ),
      section(
        "Thực hiện cập nhật",
        p(
          "Chép tệp BIOS vào một chiếc USB định dạng FAT32 (đây là định dạng được hầu hết tiện ích cập nhật BIOS hỗ trợ tốt nhất), cắm vào cổng USB phía sau mainboard và chạy công cụ cập nhật ngay bên trong BIOS/UEFI."
        ),
        p(
          "Tuyệt đối không tắt nguồn, không bấm khởi động lại và không rút USB cho đến khi quá trình hoàn tất hẳn. Nếu khu vực bạn ở hay mất điện, nên tránh cập nhật lúc mưa bão hoặc cắm máy qua bộ lưu điện (UPS)."
        )
      ),
      section(
        "Cập nhật không cần CPU và lần bật đầu tiên",
        p(
          "Nhiều mainboard có nút cập nhật BIOS không cần lắp CPU hay RAM (thường gọi là BIOS Flashback / Q-Flash Plus). Tính năng này thường yêu cầu đổi tên tệp theo đúng quy định của hãng và cắm vào đúng cổng USB được đánh dấu trên tấm chắn cổng."
        ),
        p(
          "Sau khi cập nhật xong, lần khởi động đầu máy có thể mất vài phút để nhận lại RAM hoặc hỏi về việc đặt lại fTPM. Hãy kiên nhẫn chờ màn hình lên rồi vào lại BIOS bật những thiết lập bạn đã ghi lại."
        )
      ),
    ],
  },
];
