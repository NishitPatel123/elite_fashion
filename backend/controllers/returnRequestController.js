const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');
const ReturnRequest = require('../models/ReturnRequest');
const { sendEmail } = require('../utils/email');

const RETURN_SUPPORT_EMAIL = 'elitefahiom29@gmail.com';

const requestTypeLabels = {
  return: 'Return for refund',
  size_exchange: 'Size exchange',
  color_exchange: 'Color exchange'
};

const reasonLabels = {
  wrong_size: 'Wrong size',
  wrong_color: 'Wrong color',
  damaged_item: 'Damaged on arrival',
  quality_issue: 'Quality issue',
  changed_mind: 'Changed mind',
  other: 'Other'
};

const buildRequestNumber = () =>
  `RR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

const buildNotificationContent = (request) => {
  const subject = `Return / Exchange Request - ${request.requestNumber}`;
  const lines = [
    'A new return or exchange request has been submitted.',
    '',
    `Request Number: ${request.requestNumber}`,
    `Order Number: ${request.orderNumber}`,
    `Request Type: ${requestTypeLabels[request.requestType] || request.requestType}`,
    `Reason: ${reasonLabels[request.reason] || request.reason}`,
    `Condition Confirmed: ${request.conditionConfirmed ? 'Yes' : 'No'}`,
    `Status: ${request.status}`
  ];

  if (request.replacementPreference) {
    lines.push(`Replacement Preference: ${request.replacementPreference}`);
  }

  lines.push('');
  lines.push('Details:');
  lines.push(request.details);

  return {
    subject,
    text: lines.join('\n')
  };
};

exports.submitReturnRequest = async (req, res) => {
  try {
    const {
      orderNumber,
      requestType,
      reason,
      replacementPreference = '',
      details,
      conditionConfirmed
    } = req.body;

    if (!orderNumber || !requestType || !reason || !details) {
      return res.status(400).json({ message: 'Order number, request type, reason, and details are required.' });
    }

    if (!conditionConfirmed) {
      return res.status(400).json({ message: 'Please confirm the item condition before sending the request.' });
    }

    const requestNumber = buildRequestNumber();
    const payload = {
      requestNumber,
      orderNumber: String(orderNumber).trim(),
      requestType,
      reason,
      replacementPreference: String(replacementPreference || '').trim(),
      details: String(details).trim(),
      conditionConfirmed: Boolean(conditionConfirmed),
      status: 'submitted',
      supportEmail: RETURN_SUPPORT_EMAIL,
      notificationSent: false
    };

    const usingMock = useMockDb();
    const createdRequest = usingMock
      ? await MockDB.create('returnRequests', payload)
      : await ReturnRequest.create(payload);

    let notificationSent = false;

    try {
      const notification = buildNotificationContent(createdRequest);
      await sendEmail({
        to: RETURN_SUPPORT_EMAIL,
        subject: notification.subject,
        text: notification.text
      });
      notificationSent = true;
    } catch (error) {
      console.error('Failed to email return request notification:', error);
    }

    const updatedRequest = notificationSent
      ? usingMock
        ? await MockDB.findByIdAndUpdate('returnRequests', createdRequest._id, { notificationSent: true })
        : await ReturnRequest.findByIdAndUpdate(
            createdRequest._id,
            { notificationSent: true },
            { new: true }
          )
      : createdRequest;

    return res.status(201).json({
      message: 'Return or exchange request sent successfully.',
      request: updatedRequest
    });
  } catch (error) {
    console.error('Return request submission error:', error);
    res.status(500).json({ message: 'Failed to send return or exchange request.' });
  }
};
