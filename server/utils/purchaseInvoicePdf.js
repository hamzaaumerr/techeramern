import PDFDocument from 'pdfkit';

const CURRENCY = 'PKR';

function fmt(n) {
  return `${Number(n || 0).toFixed(2)} ${CURRENCY}`;
}

export function buildPurchaseInvoicePdf(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 40, bottom: 50, left: 40, right: 40 },
      bufferPages: true,
      autoFirstPage: true,
    });

    const chunks = [];
    doc.on('data', (d) => chunks.push(d));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ---- Geometry ----
    function pageGeom() {
      const pageWidth = doc.page.width;
      const pageHeight = doc.page.height;
      const M = doc.page.margins;
      const contentLeft = M.left;
      const contentRight = pageWidth - M.right;
      const contentWidth = contentRight - contentLeft;
      return { pageWidth, pageHeight, M, contentLeft, contentRight, contentWidth };
    }

    // Layout constants
    const headerHeight = 88;
    const tableHeaderH = 24;
    const rowH = 20;
    const totalsCardH = 90;

    function drawHeader() {
      const { contentLeft, contentRight, contentWidth } = pageGeom();

      // Title (right aligned)
      doc
        .font('Helvetica-Bold').fontSize(16).fillColor('#0E1116')
        .text('Purchase Invoice', contentLeft, 28, { align: 'right', width: contentWidth });

      // ---- Left: Vendor Info ----
      let y = 56;

      const vendorName  = invoice?.vendor?.name ?? 'Vendor Name';
      const vendorPhone = invoice?.vendor?.phone ?? '0000-0000000';
      const vendorEmail = invoice?.vendor?.email ?? 'vendor@example.com';

      doc.font('Helvetica-Bold').fontSize(16).fillColor('#0E1116')
        .text(vendorName, contentLeft, y);
      y += 18;

      doc.font('Helvetica').fontSize(10).fillColor('#444');
      doc.text(`Phone: ${vendorPhone}`, contentLeft, y);
      y += 14;
      doc.text(`Email: ${vendorEmail}`, contentLeft, y);

      // ---- Right: Invoice Info Card ----
      const cardW = 220;
      const cardX = contentRight - cardW;
      const cardY = 56;

      doc.save()
        .rect(cardX, cardY, cardW, 64)
        .fillOpacity(0.08)
        .fill('#4E6AF3')
        .restore();

      doc.font('Helvetica-Bold').fontSize(11).fillColor('#0E1116')
        .text('Invoice Info', cardX + 10, cardY + 8);

      doc.moveTo(cardX + 10, cardY + 26)
        .lineTo(cardX + cardW - 10, cardY + 26)
        .lineWidth(0.6).strokeColor('#E2E6EE').stroke();

      doc.font('Helvetica').fontSize(10).fillColor('#111');
      const labelW = 70;
      const valW = cardW - labelW - 20;

      doc.fillColor('#666').text('Invoice No:', cardX + 10, cardY + 32, { width: labelW });
      doc.fillColor('#111').text(String(invoice.invoiceNo ?? ''), cardX + 10 + labelW + 4, cardY + 32, { width: valW });

      doc.fillColor('#666').text('Date:', cardX + 10, cardY + 48, { width: labelW });
      doc.fillColor('#111').text(
        new Date(invoice.createdAt || Date.now()).toLocaleString(),
        cardX + 10 + labelW + 4, cardY + 48, { width: valW }
      );
    }

    // ---------- Table ----------
    function drawTableHeader(yTop) {
      const { contentLeft, contentRight, contentWidth } = pageGeom();

      // Define column widths within contentWidth (Vendor column removed)
      const col = {};
      col.code  = 60;
      col.cost  = 80;
      col.qty   = 50;
      col.total = 100;
      // Name takes the rest
      col.name  = Math.max(140, contentWidth - (col.code + col.cost + col.qty + col.total));

      const x = {
        code:  contentLeft,
        name:  contentLeft + col.code,
        cost:  contentLeft + col.code + col.name,
        qty:   contentLeft + col.code + col.name + col.cost,
        total: contentLeft + col.code + col.name + col.cost + col.qty,
      };

      // Header bg bar
      doc.save()
        .rect(contentLeft, yTop, contentWidth, tableHeaderH)
        .fillOpacity(0.08).fill('#4E6AF3').restore();

      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0E1116');

      doc.text('Code',  x.code + 6,  yTop + 6, { width: col.code - 12,  align: 'left'  });
      doc.text('Item',  x.name + 6,  yTop + 6, { width: col.name - 12,  align: 'left'  });
      doc.text('Cost',  x.cost + 6,  yTop + 6, { width: col.cost - 12,  align: 'right' });
      doc.text('Qty',   x.qty + 6,   yTop + 6, { width: col.qty - 12,   align: 'right' });
      doc.text('Total', x.total + 6, yTop + 6, { width: col.total - 12, align: 'right' });

      // bottom line
      doc.moveTo(contentLeft, yTop + tableHeaderH)
         .lineTo(contentRight, yTop + tableHeaderH)
         .lineWidth(0.8).strokeColor('#E5E9F2').stroke();

      return { col, x };
    }

    function drawRow(it, rowIndex, yTop, col, x) {
      // zebra
      if (rowIndex % 2 === 0) {
        const { contentLeft, contentWidth } = pageGeom();
        doc.save()
          .rect(contentLeft, yTop - 2, contentWidth, rowH)
          .fillOpacity(0.03).fill('#5D6B87').restore();
      }

      doc.font('Helvetica').fontSize(10).fillColor('#111');
      doc.text(String(it.itemCode || ''), x.code + 6,  yTop, { width: col.code - 12,  align: 'left'  });
      doc.text(String(it.name || ''),     x.name + 6,  yTop, { width: col.name - 12,  align: 'left'  });
      doc.text(fmt(it.costPrice),         x.cost + 6,  yTop, { width: col.cost - 12,  align: 'right' });
      doc.text(String(it.quantity || 0),  x.qty + 6,   yTop, { width: col.qty - 12,   align: 'right' });
      doc.font('Helvetica-Bold')
         .text(fmt(it.lineTotal),         x.total + 6, yTop, { width: col.total - 12, align: 'right' })
         .font('Helvetica');
    }

    // ---------- Totals ----------
    function drawTotals(startY) {
      const { contentRight } = pageGeom();
      const cardW = 240;
      const cardX = contentRight - cardW;
      const cardY = startY;

      // Card bg
      doc.save()
        .rect(cardX, cardY, cardW, 90)
        .fillOpacity(0.06).fill('#34A853').restore();

      const labelW = 100;
      const valueW = cardW - labelW - 16;
      let y = cardY + 10;

      doc.font('Helvetica').fontSize(10).fillColor('#111');
      doc.text('Subtotal:', cardX + 10, y, { width: labelW, align: 'left' });
      doc.text(fmt(invoice.subTotal), cardX + 10 + labelW, y, { width: valueW, align: 'right' });
      y += 16;

      doc.text('Discount:', cardX + 10, y, { width: labelW, align: 'left' });
      doc.text(fmt(invoice.discount), cardX + 10 + labelW, y, { width: valueW, align: 'right' });
      y += 10;

      // divider
      doc.moveTo(cardX + 10, y + 6)
         .lineTo(cardX + cardW - 10, y + 6)
         .lineWidth(0.8).strokeColor('#D6DDE8').stroke();
      y += 14;

      doc.font('Helvetica-Bold').fontSize(11);
      doc.text('Grand Total:', cardX + 10, y, { width: labelW, align: 'left' });
      doc.text(fmt(invoice.grandTotal), cardX + 10 + labelW, y, { width: valueW, align: 'right' });
      doc.font('Helvetica');
    }

    // ---------- Page Footer (divider + page numbers) ----------
    function drawFooters() {
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        const { pageWidth, pageHeight, M, contentLeft, contentRight } = pageGeom();

        // divider
        doc.moveTo(contentLeft, pageHeight - M.bottom - 12)
           .lineTo(contentRight, pageHeight - M.bottom - 12)
           .lineWidth(0.6).strokeColor('#E5E9F2').stroke();
      }
    }

    // ---------- Compose the document ----------
    drawHeader();

    const { pageHeight, M } = pageGeom();
    let cursorY = 56 + headerHeight;

    // Table header
    const { col, x } = drawTableHeader(cursorY);
    cursorY += tableHeaderH + 4;

    // Space we must keep for totals and footer on current page
    const reservedBottom = M.bottom + totalsCardH + 40;
    const tableBottomLimit = pageHeight - reservedBottom;

    // Draw table rows with page breaks
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    let rowIndex = 0;

    for (const it of items) {
      if (cursorY + rowH > tableBottomLimit) {
        // new page
        doc.addPage();
        drawHeader();
        const thY = 56 + headerHeight;
        drawTableHeader(thY);
        cursorY = thY + tableHeaderH + 4;
      }
      drawRow(it, rowIndex, cursorY, col, x);
      cursorY += rowH;
      rowIndex++;
    }

    // Ensure totals are on the same page; if not, move to a new page
    if (cursorY + totalsCardH + 16 > pageHeight - M.bottom) {
      doc.addPage();
      drawHeader();
      cursorY = 56 + headerHeight + 8;
    }

    drawTotals(cursorY + 12);

    // Draw page footers
    drawFooters();

    doc.end();
  });
}