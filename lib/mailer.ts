// 네이버 메일(SMTP)로 나에게 알림 메일을 보낸다. 서버에서만 쓴다.
// 네이버 메일 환경설정에서 'POP3/SMTP 사용'을 켜야 보낼 수 있다.
import "server-only";
import nodemailer from "nodemailer";
import { requireEnv } from "./env";

export async function sendMailToMe(subject: string, text: string): Promise<void> {
  // 아이디만 넣었어도 동작하게 '@naver.com'을 붙여 준다
  const raw = requireEnv("NAVER_MAIL_USER");
  const user = raw.includes("@") ? raw : `${raw}@naver.com`;
  const transporter = nodemailer.createTransport({
    host: "smtp.naver.com",
    port: 465,
    secure: true,
    auth: { user, pass: requireEnv("NAVER_MAIL_PASSWORD") },
  });
  // 네이버는 보내는 주소가 로그인 계정과 같아야 보내 준다
  await transporter.sendMail({ from: `NST시공 포스팅 도우미 <${user}>`, to: user, subject, text });
}
