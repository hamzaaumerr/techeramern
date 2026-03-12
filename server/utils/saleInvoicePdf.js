import PDFDocument from 'pdfkit';

const CURRENCY = 'PKR';

const HEADER_H = 88;
const TABLE_HEADER_H = 24;
const ROW_H = 20;
const TOTALS_CARD_H = 90;
const FOOTER_SPACE = 26;
const GAP_BEFORE_TOTALS = 12;

function fmt(n) {
  return `${Number(n || 0).toFixed(2)} ${CURRENCY}`;
}

export function buildSaleInvoicePdf(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 40, bottom: 50, left: 40, right: 40 },
      bufferPages: true,
      autoFirstPage: true,
    });

    const chunks = [];
    doc.on('data', d => chunks.push(d));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ---------------- Geometry Helper ----------------
    const geom = () => {
      const { width: pageWidth, height: pageHeight, margins: M } = doc.page;
      const contentLeft = M.left;
      const contentRight = pageWidth - M.right;
      const contentWidth = contentRight - contentLeft;
      return { pageWidth, pageHeight, M, contentLeft, contentRight, contentWidth };
    };

    // ---------------- Header ----------------
    function drawHeader() {
      const { contentLeft, contentRight, contentWidth } = geom();

      // Title
      doc.font('Helvetica-Bold')
        .fontSize(16)
        .fillColor('#0E1116')
        .text('Sale Invoice', contentLeft, 28, { width: contentWidth, align: 'right' });

      let y = 56;

      // Customer details IF provided
      if (invoice.customerName || invoice.customerPhone) {
        doc.font('Helvetica-Bold')
          .fontSize(14)
          .fillColor('#0E1116')
          .text('Customer Details', contentLeft, y);
        y += 18;

        doc.font('Helvetica')
          .fontSize(10)
          .fillColor('#444');

        if (invoice.customerName) {
          doc.text(`Name: ${invoice.customerName}`, contentLeft, y);
          y += 14;
        }

        if (invoice.customerPhone) {
          doc.text(`Phone: ${invoice.customerPhone}`, contentLeft, y);
          y += 14;
        }
      } else {
        // fallback when customer info is empty
        doc.font('Helvetica')
          .fontSize(10)
          .fillColor('#777')
          .text('No customer info provided', contentLeft, y);
        y += 20;
      }

      // Company block (right)
      const cardW = 220;
      const cardX = contentRight - cardW;
      const cardY = 56;

      doc.save()
        .rect(cardX, cardY, cardW, 64)
        .fillOpacity(0.08)
        .fill('#4E6AF3')
        .restore();

      doc.font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#0E1116')
        .text('Invoice Info', cardX + 10, cardY + 8);

      doc.moveTo(cardX + 10, cardY + 26)
        .lineTo(cardX + cardW - 10, cardY + 26)
        .lineWidth(0.6)
        .strokeColor('#E2E6EE')
        .stroke();

      doc.font('Helvetica')
        .fontSize(10)
        .fillColor('#111');

      const labelW = 70;
      const valW = cardW - labelW - 20;

      doc.fillColor('#666')
        .text('Invoice No:', cardX + 10, cardY + 32, { width: labelW });
      doc.fillColor('#111')
        .text(String(invoice.invoiceNo ?? ''), cardX + 10 + labelW + 4, cardY + 32, { width: valW });

      doc.fillColor('#666')
        .text('Date:', cardX + 10, cardY + 48, { width: labelW });
      doc.fillColor('#111')
        .text(
          new Date(invoice.createdAt || Date.now()).toLocaleString(),
          cardX + 10 + labelW + 4, cardY + 48,
          { width: valW }
        );
    }

    // ---------------- Table Header ----------------
    function drawTableHeader(yTop) {
      const { contentLeft, contentRight, contentWidth } = geom();

      const col = {
        code: 60,
        vendor: 0,
        cost: 80,
        qty: 50,
        total: 100,
        name: 0,
      };

      col.vendor = 0;

      col.name = Math.max(120, contentWidth - (col.code + col.cost + col.qty + col.total));

      const x = {
        code: contentLeft,
        name: contentLeft + col.code,
        cost: contentLeft + col.code + col.name,
        qty: contentLeft + col.code + col.name + col.cost,
        total: contentLeft + col.code + col.name + col.cost + col.qty,
      };

      doc.save()
        .rect(contentLeft, yTop, contentWidth, TABLE_HEADER_H)
        .fillOpacity(0.08)
        .fill('#4E6AF3')
        .restore();

      doc.font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#0E1116');

      doc.text('Code', x.code + 6, yTop + 6, { width: col.code - 12 });
      doc.text('Item', x.name + 6, yTop + 6, { width: col.name - 12 });
      doc.text('Price', x.cost + 6, yTop + 6, { width: col.cost - 12, align: 'right' });
      doc.text('Qty', x.qty + 6, yTop + 6, { width: col.qty - 12, align: 'right' });
      doc.text('Total', x.total + 6, yTop + 6, { width: col.total - 12, align: 'right' });

      doc.moveTo(contentLeft, yTop + TABLE_HEADER_H)
        .lineTo(contentRight, yTop + TABLE_HEADER_H)
        .lineWidth(0.8)
        .strokeColor('#E5E9F2')
        .stroke();

      return { col, x };
    }

    // ---------------- Table Row ----------------
    function drawRow(it, index, yTop, col, x) {
      const { contentLeft, contentWidth } = geom();

      if (index % 2 === 0) {
        doc.save()
          .rect(contentLeft, yTop - 2, contentWidth, ROW_H)
          .fillOpacity(0.03)
          .fill('#5D6B87')
          .restore();
      }

      doc.font('Helvetica').fontSize(10).fillColor('#111');

      doc.text(String(it.itemCode), x.code + 6, yTop, { width: col.code - 12 });
      doc.text(String(it.name), x.name + 6, yTop, { width: col.name - 12 });

      doc.text(fmt(it.salePrice), x.cost + 6, yTop, {
        width: col.cost - 12,
        align: 'right',
      });

      doc.text(String(it.quantity), x.qty + 6, yTop, {
        width: col.qty - 12,
        align: 'right',
      });

      doc.font('Helvetica-Bold')
        .text(fmt(it.lineTotal), x.total + 6, yTop, {
          width: col.total - 12,
          align: 'right',
        })
        .font('Helvetica');
    }

    // ---------------- Totals Card ----------------
    function drawTotals(yTop) {
      const { contentRight } = geom();

      const cardW = 240;
      const cardX = contentRight - cardW;
      const cardY = yTop;

      doc.save()
        .rect(cardX, cardY, cardW, TOTALS_CARD_H)
        .fillOpacity(0.06)
        .fill('#34A853')
        .restore();

      const labelW = 100;
      const valueW = cardW - labelW - 16;
      let y = cardY + 12;

      doc.font('Helvetica')
        .fontSize(10)
        .fillColor('#111');

      doc.text('Subtotal:', cardX + 10, y, { width: labelW });
      doc.text(fmt(invoice.subTotal), cardX + 10 + labelW, y, { width: valueW, align: 'right' });
      y += 16;

      doc.text('Discount:', cardX + 10, y, { width: labelW });
      doc.text(fmt(invoice.discount), cardX + 10 + labelW, y, { width: valueW, align: 'right' });
      y += 14;

      doc.moveTo(cardX + 10, y)
        .lineTo(cardX + cardW - 10, y)
        .lineWidth(0.8)
        .strokeColor('#D6DDE8')
        .stroke();

      y += 10;

      doc.font('Helvetica-Bold')
        .fontSize(11);

      doc.text('Grand Total:', cardX + 10, y, { width: labelW });
      doc.text(fmt(invoice.grandTotal), cardX + 10 + labelW, y, {
        width: valueW,
        align: 'right',
      });

      doc.font('Helvetica');
    }

    // ---------------- Footer ----------------
    function drawFooters() {
      const range = doc.bufferedPageRange();

      for (let i = 0; i < range.count; i++) {
        doc.switchToPage(i);

        const { pageHeight, M, contentLeft, contentRight } = geom();

        doc.moveTo(contentLeft, pageHeight - M.bottom - 12)
          .lineTo(contentRight, pageHeight - M.bottom - 12)
          .lineWidth(0.6)
          .strokeColor('#E5E9F2')
          .stroke();
      }
    }

    // ---------------- Compose Document ----------------
    function newPage() {
      doc.addPage();
      drawHeader();
      return 56 + HEADER_H;
    }

    drawHeader();

    let cursorY = 56 + HEADER_H;
    const header = drawTableHeader(cursorY);
    cursorY += TABLE_HEADER_H + 4;

    const { pageHeight, M } = geom();
    const maxRowsY = () =>
      pageHeight - M.bottom - TOTALS_CARD_H - FOOTER_SPACE;

    const items = Array.isArray(invoice.items) ? invoice.items : [];
    let rowIndex = 0;

    for (const it of items) {
      if (cursorY + ROW_H > maxRowsY()) {
        const thY = newPage();
        drawTableHeader(thY);
        cursorY = thY + TABLE_HEADER_H + 4;
      }

      drawRow(it, rowIndex, cursorY, header.col, header.x);
      cursorY += ROW_H;
      rowIndex++;
    }

    let totalsTop = cursorY + GAP_BEFORE_TOTALS;
    const maxTotalsTop = pageHeight - M.bottom - TOTALS_CARD_H - 4;

    if (totalsTop > maxTotalsTop) {
      const thY = newPage();
      totalsTop = thY + 10;
    }

    drawTotals(totalsTop);
    drawFooters();

    doc.end();
  });
}