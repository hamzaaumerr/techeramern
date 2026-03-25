import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;

export const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: false,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false,
  },
});

export async function sendOtpEmail(to, code) {
  const appName = process.env.APP_NAME || "App";
  const info = await transporter.sendMail({
    from: `"${appName} Support" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
    to,
    subject: "Your password reset code",
    text: `Your ${appName} account password reset code is: ${code}. It expires in 5 minutes.`,
    html: `<p>Your ${appName} account password reset code is:</p>
           <p style="font-size:20px;font-weight:bold;letter-spacing:3px">${code}</p>
           <p>This code expires in <b>5 minutes</b>.</p>`,
  });
  return info;
}