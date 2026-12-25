import type { ProductRecord } from "../../src/modules/catalog/product.repository";
import { SIMILAR_LABELS } from "./labels";

/**
 * Tập đo mở rộng của sản phẩm tương tự: 39 sản phẩm mẫu + 14 sản phẩm chỉ dùng để đo, không có trong dữ liệu trình diễn.
 * Nhãn phần mở rộng do công cụ AI soạn theo quy tắc nhóm của labels.ts trước khi chạy đo; thành viên nhóm duyệt ngày 25/12/2026.
 */
type Spec = [id: string, name: string, categoryId: string, categoryName: string, region: string, description: string];

const SPECS: Spec[] = [
  ["901", "Dâu tằm chín Đà Lạt (Hộp 500g)", "13", "Chanh dây & Quả mọng", "Đà Lạt, Lâm Đồng", "Dâu tằm chín đen, mọng nước, vị ngọt chua nhẹ; ăn tươi, ngâm siro hoặc làm mứt."],
  ["902", "Phúc bồn tử đỏ Đà Lạt (Hộp 125g)", "13", "Chanh dây & Quả mọng", "Lạc Dương, Lâm Đồng", "Phúc bồn tử hái tay từng quả, màu đỏ tươi, thơm, chua ngọt; dùng trang trí bánh hoặc ăn kèm sữa chua."],
  ["903", "Mận đỏ Đà Lạt (Kg)", "12", "Bơ & Trái cây ôn đới", "Đà Lạt, Lâm Đồng", "Mận đỏ trồng ở vùng cao, vỏ phủ phấn, thịt giòn, vị chua ngọt, hợp chấm muối ớt."],
  ["904", "Hồng treo gió Đà Lạt (Hộp 500g)", "12", "Bơ & Trái cây ôn đới", "Đà Lạt, Lâm Đồng", "Hồng chín gọt vỏ, treo gió nhiều tuần theo cách làm của Nhật, thịt dẻo, ngọt đậm, không thêm đường."],
  ["905", "Cải thảo Đơn Dương (Kg)", "22", "Cải hữu cơ & Rau gia vị", "Đơn Dương, Lâm Đồng", "Cải thảo cuốn chặt, bẹ trắng giòn, lá vàng nhạt; nấu canh, ăn lẩu hoặc muối kim chi."],
  ["906", "Súp lơ trắng Đà Lạt (Kg)", "22", "Cải hữu cơ & Rau gia vị", "Đơn Dương, Lâm Đồng", "Súp lơ trắng bông chắc, trắng ngà, cuống non; luộc, xào thịt bò hoặc nấu súp."],
  ["907", "Bạc hà tươi Đà Lạt (Bó 100g)", "42", "Atisô & Thảo mộc", "Lạc Dương, Lâm Đồng", "Bạc hà lá xanh, mùi the mát; pha trà, làm nước uống hoặc trang trí món tráng miệng."],
  ["908", "Khoai lang mật Đà Lạt (Kg)", "32", "Ớt chuông & Củ ôn đới", "Đức Trọng, Lâm Đồng", "Khoai lang ruột vàng cam, nướng lên chảy mật, dẻo và ngọt; củ vừa tay, đã rửa sạch đất."],
  ["909", "Su hào tím Đà Lạt (Kg)", "32", "Ớt chuông & Củ ôn đới", "Đơn Dương, Lâm Đồng", "Su hào vỏ tím, ruột trắng giòn, ít xơ; xào, luộc hoặc làm nộm."],
  ["910", "Bí ngòi xanh Đà Lạt (Kg)", "32", "Ớt chuông & Củ ôn đới", "Đức Trọng, Lâm Đồng", "Bí ngòi quả non, vỏ mỏng xanh sẫm, ruột mềm ngọt; nướng, xào tỏi hoặc bào sợi thay mì."],
  ["911", "Xà lách Iceberg Đà Lạt (Kg)", "21", "Xà lách thủy canh", "Đơn Dương, Lâm Đồng", "Xà lách cuộn tròn chắc tay, lá giòn mọng nước, vị nhạt mát; kẹp bánh mì, làm salad."],
  ["912", "Nấm bào ngư xám (Khay 300g)", "41", "Nấm tươi hữu cơ", "Đà Lạt, Lâm Đồng", "Nấm bào ngư mũ xám mềm, thân dai ngọt; xào sả ớt, nấu lẩu hoặc chiên giòn."],
  ["913", "Trà atisô túi lọc Đà Lạt (Hộp 100 túi)", "42", "Atisô & Thảo mộc", "Đà Lạt, Lâm Đồng", "Trà từ thân, rễ và hoa atisô sấy khô, đóng túi lọc; vị ngọt hậu, uống nóng hoặc lạnh."],
  ["914", "Cà phê Robusta Di Linh rang mộc (Túi 500g)", "52", "Cà phê Arabica", "Di Linh, Lâm Đồng", "Robusta Di Linh hái chín, rang đậm không tẩm, vị đắng mạnh, hậu ngọt, nhiều crema; hợp pha phin."],
];

export const EXTENDED_PRODUCTS: ProductRecord[] = SPECS.map(([id, name, categoryId, categoryName, growingRegion, description]) => ({
  id, name, categoryId, categoryName, description,
  imageUrl: "https://example.com/do-luong.jpg", imageUrls: [], unit: "kg", inSeason: true,
  supplier: { id: "101", displayName: "Nhà cung cấp cho tập đo", growingRegion },
  certifications: ["VietGAP"], listing: null, wholesale: null, batchesOnSale: [], similar: [],
}) as unknown as ProductRecord);

const LA = ["12", "13", "14", "33", "34", "905", "906"];
/** Các nhóm tương tự có chạm tới sản phẩm mới; mọi cặp trong nhóm hoặc giữa hai vế đều tính hai chiều. */
const NEW_GROUPS: string[][] = [
  ["1", "2", "3", "4", "20", "21", "22", "31", "901", "902", "903", "904"],
  LA,
  ["17", "18", "19", "35", "908", "909"],
  ["9", "10", "11", "911"],
  ["24", "25", "26", "32", "912"],
  ["29", "30", "39", "914"],
  ["37", "907"],
];
const NEW_LINKS: [string[], string[]][] = [
  [["911"], ["12", "13", "14"]],
  [["910"], ["5", "6", "7", "8", "15", "16"]],
  [["23"], ["907", "913"]],
  [["913"], ["27", "28", "907"]],
  [["914"], ["27", "28"]],
];

const added = new Set(SPECS.map(([id]) => id));
const sets = new Map(Object.entries(SIMILAR_LABELS).map(([id, xs]) => [id, new Set(xs)]));
/** Chỉ thêm cặp có ít nhất một sản phẩm mới: nhãn giữa 39 sản phẩm cũ giữ nguyên. */
function link(a: string, b: string): void {
  if (a === b || (!added.has(a) && !added.has(b))) return;
  for (const [x, y] of [[a, b], [b, a]] as const) (sets.get(x) ?? sets.set(x, new Set()).get(x)!).add(y);
}
for (const g of NEW_GROUPS) for (const a of g) for (const b of g) link(a, b);
for (const [left, right] of NEW_LINKS) for (const a of left) for (const b of right) link(a, b);

export const EXTENDED_LABELS: Record<string, string[]> = Object.fromEntries([...sets].map(([id, s]) => [id, [...s]]));
