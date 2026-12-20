// Chụp các trang HTML thiết kế trong tools/design/ thành PNG trong image/comparison/
// Dùng cho các hình so sánh và infographic ở chapters/ và backmatter/phuluc.tex.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const designDir = path.join(__dirname, 'design');
const outDir = path.join(__dirname, '..', 'image', 'comparison');

const pages = [
  'thuc-trang-chuoi-cung-ung.html',
  'mo-hinh-3p-1p.html',
  // Sơ đồ Use Case tổng quan — chương Phân tích & thiết kế
  'usecase-overview.html',
  // Use case theo nhóm người dùng (Phụ lục M); HTML sinh từ tools/diagrams/gen_usecase.py
  'usecase-nguoi-mua-le.html',
  'usecase-nha-ban.html',
  'usecase-nguoi-mua-si.html',
  'usecase-noibo-nguonhang.html',
  'usecase-noibo-vanhanh.html',
  // Sơ đồ C4 (ngữ cảnh, container, mô-đun) và sitemap; HTML sinh từ tools/diagrams/*.py
  'c4-ngu-canh.html',
  'c4-container.html',
  'c4-module.html',
  // ERD tổng quan + theo miền; HTML sinh từ tools/diagrams/gen_erd.py (đọc schema.dbml)
  'erd-tong-quan.html',
  'erd-dinh-danh.html',
  'erd-thong-bao-tep.html',
  'erd-nha-cung-cap-ton-kho.html',
  'erd-danh-muc.html',
  'erd-ban-le.html',
  'erd-thu-mua.html',
  'erd-thanh-toan.html',
  'erd-ban-si.html',
  'erd-giao-hang-doi-tra.html',
  'erd-danh-gia-van-hanh.html',
  // EERD theo miền; HTML sinh từ tools/diagrams/gen_erd.py
  'eerd-ban-le.html',
  'eerd-ban-si.html',
  'eerd-danh-gia.html',
  'eerd-danh-muc.html',
  'eerd-giao-hang.html',
  'eerd-ho-so.html',
  'eerd-tai-khoan.html',
  'eerd-thanh-toan.html',
  'eerd-thong-bao.html',
  'eerd-thu-mua.html',
  'eerd-ton-kho.html',
  'eerd-van-hanh.html',
  // Lược đồ quan hệ dạng ô ngang (Phụ lục I); HTML sinh từ tools/diagrams/gen_mapping.py
  'qh-vi-du.html',
  'qh-tai-khoan.html',
  'qh-nha-cung-cap-danh-muc.html',
  'qh-ton-kho-thu-mua.html',
  'qh-ban-le.html',
  'qh-ban-si.html',
  'qh-thanh-toan.html',
  'qh-giao-hang-danh-gia.html',
  'qh-thong-bao-tep-van-hanh.html',
  'sitemap-tong-quan.html',
  'ai-luong-du-lieu.html',
  // Sơ đồ hoạt động UML; HTML sinh từ tools/diagrams/gen_activity.py
  'act-thu-mua.html',
  'act-dat-hang.html',
];

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
  const page = await browser.newPage({ deviceScaleFactor: 2 });

  // node tools/render-comparison-tables.js a.html b.html — chỉ chụp các trang được nêu
  const only = process.argv.slice(2);
  for (const file of only.length ? only : pages) {
    const srcPath = path.join(designDir, file);
    const outPath = path.join(outDir, file.replace('.html', '.png'));
    await page.goto('file://' + srcPath.replace(/\\/g, '/'));
    await page.waitForTimeout(150);
    // Khớp viewport với bề rộng thật của body để ảnh không dư nền hai bên,
    // nhờ đó chữ không bị thu nhỏ thêm khi ảnh được ép về \textwidth trong LaTeX.
    // Khớp luôn chiều cao viewport với chiều cao thật của nội dung: nếu để chiều cao
    // cố định lớn hơn nội dung, ảnh chụp fullPage vẫn lấy trọn viewport và sinh ra một
    // khoảng nền trắng thừa phía dưới bảng khi chèn vào LaTeX.
    const { contentWidth, contentHeight } = await page.evaluate(() => {
      const rect = document.body.getBoundingClientRect();
      const style = getComputedStyle(document.body);
      return {
        contentWidth: Math.ceil(rect.width),
        contentHeight: Math.ceil(rect.height + parseFloat(style.marginTop) + parseFloat(style.marginBottom)),
      };
    });
    await page.setViewportSize({ width: contentWidth, height: contentHeight });
    await page.waitForTimeout(100);
    await page.screenshot({ path: outPath, fullPage: true });
    console.log('Rendered', outPath);
  }

  await browser.close();
})();
