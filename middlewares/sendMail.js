import { createTransport } from "nodemailer";

const sendMail = async (email, subject, data) => {
  const transport = createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true, // Use SSL
    auth: {
      user: process.env.Gmail,
      pass: process.env.Password,
    },
  });

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OTP Verification</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f4f4f9;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
        }
        .container {
            background-color: #ffffff;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            text-align: center;
            max-width: 400px;
            width: 90%;
        }
        h1 {
            font-size: 24px;
            font-weight: bold;
            color: #4caf50; /* Green text for success */
            margin-bottom: 15px;
        }
        p {
            font-size: 16px;
            color: #555555;
            margin: 10px 0;
            line-height: 1.6;
        }
        .otp {
            font-size: 36px;
            font-weight: bold;
            color: #ff5722; /* Orange text */
            margin: 20px 0;
            border: 2px dashed #ff5722;
            padding: 10px 15px;
            display: inline-block;
            letter-spacing: 4px;
        }
        .btn {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 20px;
            font-size: 16px;
            font-weight: bold;
            color: #ffffff;
            background-color: #4caf50;
            border-radius: 6px;
            text-decoration: none;
            transition: background-color 0.3s ease;
        }
        .btn:hover {
            background-color: #43a047;
        }
        .footer {
            margin-top: 20px;
            font-size: 12px;
            color: #888888;
        }
        .footer a {
            color: #4caf50;
            text-decoration: none;
        }
        .footer a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>OTP Verification</h1>
        <p>Hi <strong>${data.name}</strong>,</p>
        <p>Your One-Time Password (OTP) for account verification is:</p>
        <p class="otp">${data.otp}</p>
        <div class="footer">
            <p>If you did not request this OTP, please ignore this email</p>
        </div>
    </div>
</body>
</html>
`;

  await transport.sendMail({
    from: process.env.Gmail,
    to: email,
    subject,
    html,
  });
};

export default sendMail;

export const sendForgotMail = async (subject, data) => {
  const transport = createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true, // Use SSL
    auth: {
      user: process.env.Gmail,
      pass: process.env.Password,
    },
  });

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
  <style>
    body {
      font-family: 'Helvetica Neue', Arial, sans-serif;
      background: linear-gradient(135deg, #ece9e6, #ffffff);
      margin: 0;
      padding: 0;
    }
    .container {
      background: #ffffff;
      padding: 30px;
      margin: 40px auto;
      border-radius: 12px;
      box-shadow: 0 6px 15px rgba(0, 0, 0, 0.15);
      max-width: 600px;
      text-align: center;
    }
    h1 {
      color: #4a47a3;
      font-size: 24px;
      margin-bottom: 20px;
    }
    p {
      color: #555555;
      font-size: 16px;
      line-height: 1.6;
      margin: 10px 0;
    }
    .button {
      display: inline-block;
      padding: 15px 30px;
      margin: 20px 0;
      background: linear-gradient(135deg, #4a47a3, #6a65d8);
      color: #ffffff;
      text-decoration: none;
      border-radius: 25px;
      font-size: 18px;
      font-weight: bold;
      transition: background 0.3s ease;
    }
    .button:hover {
      background: linear-gradient(135deg, #6a65d8, #4a47a3);
    }
    .footer {
      margin-top: 30px;
      font-size: 14px;
      color: #888888;
    }
    .footer a {
      color: #4a47a3;
      text-decoration: none;
    }
    .footer a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Forgot Your Password?</h1>
    <p>Don’t worry! It happens to the best of us. Let’s get you back into your account in no time.</p>
    <p>Click the button below to securely reset your password:</p>
    <a href="${process.env.frontendurl}/reset-password/${data.token}" class="button">Reset My Password</a>
    <p>If you did not request this, no action is needed. You can safely ignore this email.</p>
    <div class="footer">
      <p>Need more help? Contact our <a href="https://yourwebsite.com/support">support team</a>.</p>
      <p>Thank you for being a valued member of our community!<br>Your Website Team</p>
      <p><a href="https://yourwebsite.com">Visit our website</a></p>
    </div>
  </div>
</body>
</html>`;

  await transport.sendMail({
    from: process.env.Gmail,
    to: data.email, // Ensure email is passed correctly
    subject,
    html,
  });
};