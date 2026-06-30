const nodemailer = require('nodemailer');
const sgMail = require('@sendgrid/mail');
const { loadEnv, isConfiguredValue } = require('../config/env');

loadEnv();

let transporter = null;
let transporterCacheKey = '';

const formatCurrency = (value) => `Rs. ${Number(value || 0).toFixed(2)}`;
const normalizeConfigValue = (value) => String(value || '').trim();

const getEmailUser = () => normalizeConfigValue(process.env.EMAIL_USER);
const getEmailPass = () => normalizeConfigValue(process.env.EMAIL_PASS).replace(/\s+/g, '');
const getEmailHost = () => normalizeConfigValue(process.env.EMAIL_HOST);
const getEmailPort = () => Number(normalizeConfigValue(process.env.EMAIL_PORT) || 0);
const getEmailService = () => normalizeConfigValue(process.env.EMAIL_SERVICE).toLowerCase();
const getSendgridApiKey = () => normalizeConfigValue(process.env.SENDGRID_API_KEY);
const getEmailFrom = () =>
  normalizeConfigValue(process.env.EMAIL_FROM) || `Elite Fashion <${getEmailUser()}>`;

const isTruthy = (value) => ['true', '1', 'yes'].includes(normalizeConfigValue(value).toLowerCase());

class EmailDeliveryError extends Error {
  constructor(message, { code = 'EMAIL_DELIVERY_FAILED', details = '', originalError = null } = {}) {
    super(message);
    this.name = 'EmailDeliveryError';
    this.code = code;
    this.details = details;
    this.originalError = originalError;

    if (originalError?.responseCode) {
      this.responseCode = originalError.responseCode;
    }

    if (originalError?.command) {
      this.command = originalError.command;
    }
  }
}

const getEmailProvider = () => {
  const explicitService = getEmailService();

  if (explicitService === 'sendgrid') {
    return 'sendgrid';
  }

  if (explicitService === 'smtp') {
    return 'smtp';
  }

  if (explicitService === 'gmail') {
    return 'gmail';
  }

  if (isConfiguredValue(getSendgridApiKey())) {
    return 'sendgrid';
  }

  if (getEmailHost()) {
    return 'smtp';
  }

  return 'gmail';
};

const assertEmailConfig = (provider) => {
  if (!isConfiguredValue(getEmailFrom())) {
    throw new EmailDeliveryError('Email service is not configured on the server.', {
      code: 'EMAIL_CONFIG_MISSING',
      details: 'Set EMAIL_FROM in backend/.env before sending OTP emails.'
    });
  }

  if (provider === 'sendgrid') {
    if (!isConfiguredValue(getSendgridApiKey())) {
      throw new EmailDeliveryError('Email service is not configured on the server.', {
        code: 'EMAIL_CONFIG_MISSING',
        details: 'Set SENDGRID_API_KEY in backend/.env to send emails with SendGrid.'
      });
    }

    return;
  }

  if (!isConfiguredValue(getEmailUser()) || !isConfiguredValue(getEmailPass())) {
    throw new EmailDeliveryError('Email service is not configured on the server.', {
      code: 'EMAIL_CONFIG_MISSING',
      details: 'Set EMAIL_USER and EMAIL_PASS in backend/.env before sending OTP emails.'
    });
  }

  if (provider === 'smtp' && (!isConfiguredValue(getEmailHost()) || !getEmailPort())) {
    throw new EmailDeliveryError('SMTP email settings are incomplete.', {
      code: 'EMAIL_CONFIG_MISSING',
      details: 'Set EMAIL_HOST and EMAIL_PORT in backend/.env for SMTP delivery.'
    });
  }
};

const buildTransportConfig = () => {
  const provider = getEmailProvider();
  assertEmailConfig(provider);

  if (provider === 'smtp') {
    return {
      provider,
      config: {
        host: getEmailHost(),
        port: getEmailPort() || 587,
        secure: isTruthy(process.env.EMAIL_SECURE),
        auth: {
          user: getEmailUser(),
          pass: getEmailPass()
        }
      }
    };
  }

  return {
    provider: 'gmail',
    config: {
      service: 'gmail',
      auth: {
        user: getEmailUser(),
        pass: getEmailPass()
      }
    }
  };
};

const getTransporter = () => {
  const { provider, config } = buildTransportConfig();
  const cacheKey = JSON.stringify({
    provider,
    host: config.host || '',
    port: config.port || '',
    secure: Boolean(config.secure),
    user: config.auth?.user || '',
    pass: config.auth?.pass || ''
  });

  if (!transporter || transporterCacheKey !== cacheKey) {
    transporter = nodemailer.createTransport(config);
    transporterCacheKey = cacheKey;
  }

  return transporter;
};

const classifyEmailError = (error) => {
  if (error instanceof EmailDeliveryError) {
    return error;
  }

  if (error?.code === 'EAUTH' || error?.responseCode === 535) {
    return new EmailDeliveryError('Email provider rejected the login credentials.', {
      code: 'EMAIL_AUTH_FAILED',
      details: 'Update the server email password or Gmail app password in backend/.env.',
      originalError: error
    });
  }

  if (['ESOCKET', 'ECONNECTION', 'ETIMEDOUT'].includes(error?.code)) {
    return new EmailDeliveryError('Unable to connect to the email provider.', {
      code: 'EMAIL_CONNECTION_FAILED',
      details: 'Check the SMTP host, port, and network connectivity.',
      originalError: error
    });
  }

  return new EmailDeliveryError('Failed to send email.', {
    code: 'EMAIL_DELIVERY_FAILED',
    details: 'The email provider returned an unexpected delivery error.',
    originalError: error
  });
};

const normalizeSendgridAttachments = (attachments = []) =>
  attachments.map((attachment) => ({
    ...attachment,
    content: Buffer.isBuffer(attachment.content)
      ? attachment.content.toString('base64')
      : Buffer.from(attachment.content || '').toString('base64')
  }));

const sendWithSendGrid = async ({ to, subject, text, html, attachments }) => {
  sgMail.setApiKey(getSendgridApiKey());

  await sgMail.send({
    to,
    from: getEmailFrom(),
    subject,
    text,
    html: html || text,
    ...(attachments?.length
      ? { attachments: normalizeSendgridAttachments(attachments) }
      : {})
  });
};

const verifyEmailConfiguration = async () => {
  const provider = getEmailProvider();

  try {
    assertEmailConfig(provider);

    if (provider === 'sendgrid') {
      return {
        ok: true,
        provider,
        message: 'SendGrid email configuration detected.'
      };
    }

    await getTransporter().verify();

    return {
      ok: true,
      provider,
      message:
        provider === 'smtp'
          ? 'SMTP email transport verified successfully.'
          : 'Gmail email transport verified successfully.'
    };
  } catch (error) {
    const wrappedError = classifyEmailError(error);

    if (wrappedError.code === 'EMAIL_AUTH_FAILED') {
      transporter = null;
      transporterCacheKey = '';
    }

    return {
      ok: false,
      provider,
      code: wrappedError.code,
      message: wrappedError.message,
      details: wrappedError.details || ''
    };
  }
};

const sendEmail = async ({ to, subject, text, html, attachments }) => {
  try {
    const provider = getEmailProvider();
    assertEmailConfig(provider);

    if (provider === 'sendgrid') {
      await sendWithSendGrid({ to, subject, text, html, attachments });
    } else {
      const mailOptions = {
        from: getEmailFrom(),
        to,
        subject,
        text,
        html: html || text
      };

      if (attachments?.length) {
        mailOptions.attachments = attachments;
      }

      await getTransporter().sendMail(mailOptions);
    }

    console.log('Email sent successfully to:', to);
  } catch (error) {
    const wrappedError = classifyEmailError(error);

    console.error(
      'Error sending email:',
      wrappedError.details ? `${wrappedError.message} ${wrappedError.details}` : wrappedError.message
    );

    if (wrappedError.originalError) {
      console.error(wrappedError.originalError);
    }

    if (wrappedError.code === 'EMAIL_AUTH_FAILED') {
      transporter = null;
      transporterCacheKey = '';
    }

    throw wrappedError;
  }
};

const sendOtpEmail = async ({ email, otp, expiresAt, purpose = 'email_verification' }) => {
  const expiryMinutes = Math.max(
    1,
    Math.round((new Date(expiresAt).getTime() - Date.now()) / (60 * 1000))
  );
  const isLoginOtp = purpose === 'login';
  const title = isLoginOtp ? 'Login OTP' : 'Verify your email';
  const intro = isLoginOtp
    ? 'Use the OTP below to sign in to your Elite Fashion account.'
    : 'Use the OTP below to verify your Elite Fashion account.';
  const subject = isLoginOtp
    ? 'Elite Fashion Login OTP'
    : 'Elite Fashion Email Verification OTP';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #A0522D;">${title}</h2>
      <p>${intro}</p>
      <div style="background: #f9f5f1; padding: 16px; text-align: center; letter-spacing: 6px; font-size: 24px; font-weight: bold;">
        ${otp}
      </div>
      <p>This OTP expires in <strong>${expiryMinutes} minutes</strong>.</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    </div>
  `;

  await sendEmail({
    to: email,
    subject,
    text: `Your OTP is ${otp}. It expires in ${expiryMinutes} minutes.`,
    html
  });
};

const sendOrderConfirmationEmail = async (email, order, invoicePdfBuffer) => {
  const paymentMethodLabel = (() => {
    if (!order.paymentMethod) return 'Online Payment';
    if (order.paymentMethod === 'razorpay_checkout') return 'Razorpay Checkout';
    if (order.paymentMethod === 'razorpay_qr') return 'Razorpay UPI QR';
    if (order.paymentMethod === 'upi_manual') return 'UPI Transfer';
    if (order.paymentMethod === 'cod') return 'Cash on Delivery';
    return order.paymentMethod;
  })();

  const paymentStatus = order.isPaid ? 'Paid' : 'Pending';
  const introMessage = order.isPaid
    ? 'Thank you for your order! Your order has been confirmed and payment received.'
    : 'Thank you for your order! Your order has been confirmed. Payment is pending.';
  const itemsList = order.items
    .map((item) => `<li>${item.name} (${item.quantity}x) - ${formatCurrency(item.price)}</li>`)
    .join('');

  const invoiceNote = invoicePdfBuffer
    ? `<p><strong>Your invoice is attached as a PDF.</strong></p>`
    : '';

  const orderDate = new Date(order.createdAt);
  const deliveryDate = new Date(orderDate);
  deliveryDate.setDate(deliveryDate.getDate() + 7);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #A0522D;">Order Confirmation - Elite Fashion</h2>
      <p>${introMessage}</p>
      ${invoiceNote}
      
      <div style="background: #f9f5f1; padding: 20px; margin: 20px 0; border-radius: 5px;">
        <h3>Order Details</h3>
        <p><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p><strong>Order Date:</strong> ${orderDate.toLocaleDateString()}</p>
        <p><strong>Payment Method:</strong> ${paymentMethodLabel}</p>
        <p><strong>Payment Status:</strong> ${paymentStatus}</p>
        <p><strong>Estimated Delivery Date:</strong> <span style="color: #28a745; font-weight: bold;">${deliveryDate.toLocaleDateString()}</span></p>
      </div>
      
      <div style="margin: 20px 0;">
        <h3>Items Ordered</h3>
        <ul>${itemsList}</ul>
      </div>
      
      <div style="background: #f4f4f5; padding: 15px; border-radius: 5px;">
        <h4>Bill Summary</h4>
        <p><strong>Subtotal:</strong> ${formatCurrency(order.itemsPrice)}</p>
        <p><strong>Tax (18%):</strong> ${formatCurrency(order.taxPrice)}</p>
        <p><strong>Shipping:</strong> ${formatCurrency(order.shippingPrice)}</p>
        ${order.discount > 0 ? `<p><strong>Discount:</strong> -${formatCurrency(order.discount)}</p>` : ''}
        <h3 style="color: #A0522D;">Total Amount: ${formatCurrency(order.totalPrice)}</h3>
        <p><strong>Payment Status:</strong> <span style="color: ${order.isPaid ? '#28a745' : '#b45309'};">${order.isPaid ? 'Paid' : 'Pending'}</span></p>
      </div>
      
      <div style="margin: 30px 0;">
        <h3>Shipping Address</h3>
        <p>
          ${order.shippingAddress.fullName}<br/>
          ${order.shippingAddress.phone}<br/>
          ${order.shippingAddress.addressLine1}<br/>
          ${order.shippingAddress.addressLine2 ? order.shippingAddress.addressLine2 + '<br/>' : ''}
          ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.pincode}
        </p>
      </div>
      
      <div style="background: #e7f5ff; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <h3>Delivery Information</h3>
        <p><strong>Estimated Delivery:</strong> ${deliveryDate.toLocaleDateString()} (7 business days)</p>
        <p>You will receive tracking information once your order is shipped.</p>
      </div>
      
      <p>You can track your order status in your account dashboard.</p>
      <p>Thank you for shopping with Elite Fashion!</p>
    </div>
  `;
  const text = [
    'Order Confirmation - Elite Fashion',
    '',
    introMessage,
    `Order Number: ${order.orderNumber}`,
    `Order Date: ${orderDate.toLocaleDateString()}`,
    `Payment Method: ${paymentMethodLabel}`,
    `Payment Status: ${paymentStatus}`,
    `Estimated Delivery Date: ${deliveryDate.toLocaleDateString()}`,
    '',
    'Items Ordered:',
    ...order.items.map(
      (item) => `- ${item.name} (${item.quantity}x) - ${formatCurrency(item.price)}`
    ),
    '',
    `Subtotal: ${formatCurrency(order.itemsPrice)}`,
    `Tax: ${formatCurrency(order.taxPrice)}`,
    `Shipping: ${formatCurrency(order.shippingPrice)}`,
    ...(order.discount > 0 ? [`Discount: -${formatCurrency(order.discount)}`] : []),
    `Total Amount: ${formatCurrency(order.totalPrice)}`,
    '',
    'Shipping Address:',
    order.shippingAddress.fullName,
    order.shippingAddress.phone,
    order.shippingAddress.addressLine1,
    ...(order.shippingAddress.addressLine2 ? [order.shippingAddress.addressLine2] : []),
    `${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.pincode}`,
    '',
    invoicePdfBuffer ? 'Your invoice PDF is attached to this email.' : '',
    'Thank you for shopping with Elite Fashion.'
  ]
    .filter(Boolean)
    .join('\n');

  const attachments = invoicePdfBuffer
    ? [
        {
          content: invoicePdfBuffer,
          filename: `invoice-${order.orderNumber}.pdf`,
          contentType: 'application/pdf',
          disposition: 'attachment'
        }
      ]
    : undefined;

  await sendEmail({
    to: email,
    subject: `Order Confirmation - ${order.orderNumber}`,
    html,
    text,
    attachments
  });
};

module.exports = {
  EmailDeliveryError,
  sendEmail,
  sendOtpEmail,
  sendOrderConfirmationEmail,
  verifyEmailConfiguration
};
