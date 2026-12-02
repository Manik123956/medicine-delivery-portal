const crypto = require('crypto');

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

exports.verifyPaymentSettingsPassword = (req, res) => {
  const configuredPassword = process.env.PAYMENT_SETTINGS_PASSWORD;
  if (!configuredPassword) {
    return res.status(503).json({
      success: false,
      message: 'Payment Settings password is not configured. Add PAYMENT_SETTINGS_PASSWORD to your .env file and restart the server.'
    });
  }

  const suppliedPassword = String(req.body?.password || '');
  if (!suppliedPassword || !safeEqual(suppliedPassword, configuredPassword)) {
    return res.status(401).json({ success: false, message: 'Incorrect Payment Settings password.' });
  }

  req.session.paymentSettingsVerifiedUntil = Date.now() + 10 * 60 * 1000;
  return req.session.save((error) => {
    if (error) return res.status(500).json({ success: false, message: 'Unable to start secure Payment Settings session.' });
    res.json({ success: true, message: 'Payment Settings access verified.' });
  });
};

exports.requirePaymentSettingsAccess = (req, res, next) => {
  const verifiedUntil = Number(req.session?.paymentSettingsVerifiedUntil || 0);
  if (!verifiedUntil || verifiedUntil < Date.now()) {
    if (req.session) delete req.session.paymentSettingsVerifiedUntil;
    return res.status(403).json({
      success: false,
      message: 'Payment Settings access expired. Enter the separate Payment Settings password again.'
    });
  }
  next();
};
