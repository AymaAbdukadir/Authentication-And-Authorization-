const nodemailer = require("nodemailer");

const sendEmail = async (options) => {
  //   console.log("Host:", process.env.EMAIL_HOST);
  //   console.log("User:", process.env.EMAIL_USERNAME);
  //   console.log("Port:", process.env.EMAIL_PORT);
  // 1) create a transporter

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT),
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  // 2) define the email options
  const mailOptions = {
    from: "Ayaan Abdulkadir <ayaanabdulkadir@example.com>",
    to: options.email,
    subject: options.subject,
    text: options.message,
  };

  // 3) actually send the email
  await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
