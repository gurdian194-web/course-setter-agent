import type { Language } from "./types";
import { wantsHuman } from "./language";

const FAQ: Array<{ keys: RegExp; en: string; es: string }> = [
  {
    keys: /\b(platform|login|access|password|plataforma|acceso|contraseña|entrar)\b/i,
    en: "Platform access is in the welcome email. Use the same email you enrolled with. If the login fails, reset the password from the sign-in page and check spam for the reset link.",
    es: "El acceso a la plataforma está en el correo de bienvenida. Usa el mismo email con el que te inscribiste. Si no entra, restablece la contraseña y revisa spam.",
  },
  {
    keys: /\b(schedule|class|live|horario|clase|sesión|sesion)\b/i,
    en: "Live classes run Tuesday and Thursday at 7:00 p.m. Eastern. Replays stay in the classroom for 12 months.",
    es: "Las clases en vivo son martes y jueves a las 7:00 p.m. hora del Este. Las grabaciones quedan en el aula durante 12 meses.",
  },
  {
    keys: /\b(community|discord|slack|comunidad|grupo)\b/i,
    en: "The student community is the private Discord linked in the classroom. Moderators answer weekday questions. It is not a trade-signal room.",
    es: "La comunidad de estudiantes es el Discord privado enlazado en el aula. Los moderadores responden entre semana. No es una sala de señales.",
  },
  {
    keys: /\b(refund|cancel|reembolso|cancelar|devoluci)\b/i,
    en: "Refunds are available within 7 days of purchase if fewer than 2 live classes were attended and less than 20% of the recorded lessons were opened. Email support with the enrollment email.",
    es: "Hay reembolso dentro de 7 días de la compra si se asistió a menos de 2 clases en vivo y se abrió menos del 20% de las lecciones. Escribe a soporte con el email de inscripción.",
  },
];

export function answerSupport(text: string, language: Language): { reply: string; escalate: boolean } {
  if (wantsHuman(text)) {
    return {
      escalate: true,
      reply: language === "es"
        ? "Voy a pasar tu caso a una persona del equipo de estudiantes. Te escribirán por el email de inscripción."
        : "I am escalating this to a person on the student team. They will write to your enrollment email.",
    };
  }
  const hit = FAQ.find((item) => item.keys.test(text));
  if (!hit) {
    return {
      escalate: true,
      reply: language === "es"
        ? "No tengo una respuesta segura para eso, así que lo paso a una persona del equipo."
        : "I do not have a reliable answer for that, so I am escalating it to a person on the team.",
    };
  }
  return { escalate: false, reply: language === "es" ? hit.es : hit.en };
}
