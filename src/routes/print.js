
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { auth } = require('../middleware/auth');

const certPath = path.resolve(
  process.cwd(),
  process.env.QZ_CERT_PATH || 'private/qz/digital-certificate.txt'
);

const privateKeyPath = path.resolve(
  process.cwd(),
  process.env.QZ_PRIVATE_KEY_PATH || 'private/qz/private-key.pem'
);

// Public certificate: this is safe to provide to the frontend.
router.get('/certificate', (req, res) => {
  try {
    if (!fs.existsSync(certPath)) {
      return res.status(500).send('QZ certificate file not found');
    }

    res.type('text/plain').send(fs.readFileSync(certPath, 'utf8'));
  } catch (error) {
    console.error('QZ certificate error:', error.message);
    res.status(500).send('Unable to load QZ certificate');
  }
});

// Signature endpoint: requires an authenticated POS user.
router.post('/sign', auth, (req, res) => {
  try {
    const request = req.body?.request;

    if (
      typeof request !== 'string' ||
      request.length === 0 ||
      request.length > 100000
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid signing request'
      });
    }

    if (!fs.existsSync(privateKeyPath)) {
      return res.status(500).json({
        success: false,
        message: 'QZ private key not found'
      });
    }

    const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

    const signature = crypto
      .createSign('RSA-SHA512')
      .update(request, 'utf8')
      .sign(privateKey, 'base64');

    res.type('text/plain').send(signature);
  } catch (error) {
    console.error('QZ signing error:', error.message);

    res.status(500).json({
      success: false,
      message: 'Unable to sign QZ request'
    });
  }
});

module.exports = router;
