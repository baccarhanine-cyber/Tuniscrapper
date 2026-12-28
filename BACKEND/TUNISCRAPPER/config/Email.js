const nodemailer = require("nodemailer");

//fonction de configuration du service envoie email
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const sendActivationEmail = async (user, activationToken) => {
  const transporter = createTransporter();

  //permet a lutilisateur d'activer son compte en cliquant sur le lien qui contient le token d'activation
  const activationUrl = `${process.env.CLIENT_URL}/activate/${activationToken}`;

  //envoie email reel avec un template html
  const info = await transporter.sendMail({
    // l'adresse email de l'expediteur est composee du nom de l'application et de l'adresse email du compte smtp
    from: `"${process.env.APP_NAME}" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: "Activez votre compte",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #4f46e5; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0;">Bienvenue, ${user.name} ! </h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
          <p style="color: #374151; font-size: 16px;">Cliquez sur le bouton pour activer votre compte :</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${activationUrl}"
               style="background: #4f46e5; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
               Activer mon compte
            </a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">Ce lien expire dans <strong>24 heures</strong>.</p>
        </div>
      </div>
    `,
  });

  console.log(" Email envoyé à :", user.email);
  //retourner les information de l'email envoyé
  return info;
};

const sendResetPasswordEmail = async (user, resetToken) => {
  const transporter = createTransporter();

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  const info = await transporter.sendMail({
    from: `"${process.env.APP_NAME}" <${process.env.SMTP_USER}>`,
    to: user.email,
    subject: "Réinitialisation de votre mot de passe",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #4f46e5; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0;"> Réinitialisation du mot de passe</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
          <p style="color: #374151;">Bonjour <strong>${user.name}</strong>,</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}"
               style="background: #4f46e5; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Réinitialiser mon mot de passe
            </a>
          </div>
          <p style="color: #6b7280; font-size: 14px;">Ce lien expire dans <strong>1 heure</strong>.</p>
        </div>
      </div>
    `,
  });

  console.log(" Email reset envoyé à :", user.email);
  return info;
};

const sendResetCodeEmail = async (user, code) => {
  const transporter = createTransporter();
  const userName = user?.name || "utilisateur";
  const userEmail = user?.email;

  const info = await transporter.sendMail({
    from: `"${process.env.APP_NAME}" <${process.env.SMTP_USER}>`,
    to: userEmail,
    subject: "Code de réinitialisation de mot de passe",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #4f46e5; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
          <h1 style="color: white; margin: 0;"> Code de réinitialisation</h1>
        </div>
        <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #e5e7eb;">
          <p style="color: #374151;">Bonjour <strong>${userName}</strong>,</p>
          <p style="color: #374151;">Voici votre code de réinitialisation :</p>
          <div style="text-align: center; margin: 30px 0;">
            <div style="display: inline-block; background: #eef2ff; border: 2px solid #4f46e5; border-radius: 12px; padding: 20px 40px;">
              <span style="font-size: 36px; font-weight: bold; color: #4f46e5; letter-spacing: 8px;">${code}</span>
            </div>
          </div>
          <p style="color: #6b7280; font-size: 14px; text-align: center;">Ce code expire dans <strong>15 minutes</strong>.</p>
          <p style="color: #9ca3af; font-size: 12px; text-align: center;">Si vous n'avez pas demandé cette réinitialisation, ignorez cet email.</p>
        </div>
      </div>
    `,
  });

  console.log(" Code reset envoyé à :", userEmail);
  return info;
};

module.exports = {
  sendActivationEmail,
  sendResetPasswordEmail,
  sendResetCodeEmail,
};
