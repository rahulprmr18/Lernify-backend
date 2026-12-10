import { createTransport } from "nodemailer";

const transporter = () =>
  createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: process.env.Gmail, pass: process.env.Password },
  });

// Table-based layout with inline styles so it renders in every mail client
const layout = (title, body) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f4f4f7;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2330;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e7e7ee;">
        <tr><td style="background:#4f46e5;padding:22px 32px;">
          <span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">Learnify</span>
        </td></tr>
        <tr><td style="padding:32px;">${body}</td></tr>
        <tr><td style="padding:18px 32px;border-top:1px solid #efeff4;font-size:12px;color:#8a8fa3;">
          You received this email because of activity on your Learnify account. If this wasn't you, you can safely ignore it.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const send = (to, subject, html) =>
  transporter().sendMail({ from: `"Learnify" <${process.env.Gmail}>`, to, subject, html });

export const sendOtpMail = (email, { name, otp }) =>
  send(
    email,
    `${otp} is your Learnify verification code`,
    layout(
      "Verify your email",
      `<h1 style="margin:0 0 12px;font-size:22px;">Verify your email</h1>
       <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#4a4f63;">Hi ${name}, use this code to finish creating your Learnify account. It expires in 5 minutes.</p>
       <div style="font-size:34px;font-weight:700;letter-spacing:10px;text-align:center;background:#f1f0ff;color:#4338ca;border-radius:12px;padding:18px 0;">${otp}</div>`
    )
  );

export const sendForgotMail = ({ email, token }) => {
  const link = `${process.env.frontendurl}/reset-password/${token}`;
  return send(
    email,
    "Reset your Learnify password",
    layout(
      "Reset your password",
      `<h1 style="margin:0 0 12px;font-size:22px;">Reset your password</h1>
       <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4a4f63;">We received a request to reset your password. This link expires in 15 minutes.</p>
       <a href="${link}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px;">Reset password</a>
       <p style="margin:24px 0 0;font-size:13px;color:#8a8fa3;word-break:break-all;">Or paste this link into your browser:<br>${link}</p>`
    )
  );
};
