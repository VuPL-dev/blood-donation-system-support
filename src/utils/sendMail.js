const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'se1832g6bdss@gmail.com',
    pass: 'rqes fmch kpet qtxl'  // App Password
  }
});
// Gửi OTP
const sendOTP = async (toEmail, otp) => {
  const mailOptions = {
    from: '"Dòng Máu Lạc Việt" <se1832g6bdss@gmail.com>',
    to: toEmail,
    subject: 'Xác thực đăng ký tài khoản',
    text: `Mã xác thực OTP của bạn là: ${otp}`
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`OTP đã được gửi đến ${toEmail}`);
  } catch (err) {
    console.error(`Không gửi được email đến ${toEmail}:`, err);
    throw err;
  }
};

// gửi email
const sendMail = async (toEmail, subject, htmlContent) => {
  const mailOptions = {
    from: '"Dòng Máu Lạc Việt" <se1832g6bdss@gmail.com>',
    to: toEmail,
    subject,
    html: htmlContent
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email đã được gửi đến ${toEmail}`);
  } catch (err) {
    console.error(`Không gửi được email đến ${toEmail}:`, err);
    throw err;
  }
};


module.exports = {
  sendOTP,
  sendMail
};
