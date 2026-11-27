"use server";

// Холбоо барих маягт: Resend-ээр байгууллагын хаяг руу имэйл илгээнэ.

import { rateLimit } from "@/lib/rate-limit";

function clean(value, maxLength = 500) {
  return String(value ?? "").trim().slice(0, maxLength);
}

export async function sendContactMessage(prevState, formData) {
  // Honeypot — ботууд бөглөдөг далд талбар. Бөглөгдсөн бол чимээгүй "амжилттай".
  if (clean(formData.get("website"))) {
    return { status: "success" };
  }

  const name = clean(formData.get("name"), 200);
  const email = clean(formData.get("email"), 200);
  const phone = clean(formData.get("phone"), 50);
  const subject = clean(formData.get("subject"), 200);
  const message = clean(formData.get("message"), 5000);

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: "error" };
  }

  // IP бүрээс 10 минутад 5 зурвас — спамаас хамгаална.
  if (!(await rateLimit("contact", { limit: 5, windowMs: 10 * 60_000 }))) {
    return { status: "error" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("sendContactMessage: RESEND_API_KEY тохируулаагүй байна.");
    return { status: "error" };
  }

  const to =
    process.env.CONTACT_TO ||
    process.env.DONATION_REGISTER_TO ||
    "info@mongolianheritagecenter.org";
  const from =
    process.env.DONATION_REGISTER_FROM ||
    "Mongolian Heritage Center <onboarding@resend.dev>";

  const text = [
    `Нэр: ${name}`,
    `И-мэйл: ${email}`,
    `Утас: ${phone || "—"}`,
    `Сэдэв: ${subject || "—"}`,
    "",
    message,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `Холбоо барих — ${subject || name}`,
        text,
      }),
    });

    if (!res.ok) {
      console.error(
        "sendContactMessage: Resend алдаа",
        res.status,
        await res.text()
      );
      return { status: "error" };
    }
  } catch (err) {
    console.error("sendContactMessage: илгээлт амжилтгүй", err);
    return { status: "error" };
  }

  return { status: "success" };
}
