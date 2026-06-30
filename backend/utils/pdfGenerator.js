const PDFDocument = require('pdfkit');

const formatCurrency = (value) => `Rs. ${Number(value || 0).toFixed(2)}`;

const generateInvoicePDF = async (order) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(20).text('ELITE FASHION', { align: 'center' });
      doc.fontSize(10).text('Premium Clothing Store', { align: 'center' });
      doc.moveDown();
      doc.fontSize(16).text('INVOICE', { align: 'center', underline: true });
      doc.moveDown(2);

      doc.fontSize(10);
      doc.text(`Invoice Number: ${order.orderNumber}`, { continued: false });
      doc.text(`Order Date: ${new Date(order.createdAt).toLocaleDateString()}`);
      if (order.paymentMethod) {
        doc.text(`Payment Method: ${order.paymentMethod}`);
      }
      doc.text(`Payment Status: ${order.isPaid ? 'Paid' : 'Pending'}`);
      if (order.paymentResult?.razorpay_payment_id) {
        doc.text(`Payment ID: ${order.paymentResult.razorpay_payment_id}`);
      }
      if (order.paymentResult?.upi_reference) {
        doc.text(`UPI Reference: ${order.paymentResult.upi_reference}`);
      }
      if (order.paidAt) {
        doc.text(`Payment Date: ${new Date(order.paidAt).toLocaleDateString()}`);
      }
      doc.moveDown();

      doc.text('Bill To:', { underline: true });
      doc.text(order.shippingAddress.fullName);
      doc.text(order.shippingAddress.phone);
      doc.text(order.shippingAddress.addressLine1);
      if (order.shippingAddress.addressLine2) {
        doc.text(order.shippingAddress.addressLine2);
      }
      doc.text(`${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.pincode}`);
      doc.moveDown(2);

      const tableTop = doc.y;
      const itemCodeX = 50;
      const descriptionX = 150;
      const quantityX = 300;
      const priceX = 370;
      const amountX = 450;

      doc.fontSize(10).text('Item', itemCodeX, tableTop, { bold: true });
      doc.text('Description', descriptionX, tableTop);
      doc.text('Qty', quantityX, tableTop);
      doc.text('Price', priceX, tableTop);
      doc.text('Amount', amountX, tableTop);

      doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

      let y = tableTop + 25;
      order.items.forEach((item, index) => {
        doc.text(index + 1, itemCodeX, y);
        doc.text(item.name.substring(0, 30), descriptionX, y);
        doc.text(item.quantity.toString(), quantityX, y);
        doc.text(formatCurrency(item.price), priceX, y);
        doc.text(formatCurrency(item.price * item.quantity), amountX, y);
        y += 25;
      });

      doc.moveTo(50, y).lineTo(550, y).stroke();
      y += 15;

      doc.text('Subtotal:', priceX, y);
      doc.text(formatCurrency(order.itemsPrice), amountX, y);
      y += 20;

      doc.text('Tax (18%):', priceX, y);
      doc.text(formatCurrency(order.taxPrice), amountX, y);
      y += 20;

      doc.text('Shipping:', priceX, y);
      doc.text(formatCurrency(order.shippingPrice), amountX, y);
      y += 20;

      if (order.discount > 0) {
        doc.text('Discount:', priceX, y);
        doc.text(`-${formatCurrency(order.discount)}`, amountX, y);
        y += 20;
      }

      doc.moveTo(50, y).lineTo(550, y).stroke();
      y += 15;

      doc.fontSize(12).text('Total Amount:', priceX, y, { bold: true });
      doc.text(formatCurrency(order.totalPrice), amountX, y);

      doc.moveDown(4);
      doc.fontSize(10).text('Thank you for shopping with Elite Fashion!', { align: 'center' });
      doc.text('For any queries, please contact us at support@elitefashion.com', { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = { generateInvoicePDF };
