"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendResetEmail = exports.sendVerificationEmail = void 0;
const resend_1 = require("resend");
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
const isDevelopment = process.env.NODE_ENV !== "production";
const sendVerificationEmail = async (email, otp) => {
    try {
        console.log("[EMAIL] Verification OTP requested for:", email);
        console.log("[EMAIL] Verification OTP code:", otp);
        if (isDevelopment || !process.env.RESEND_API_KEY) {
            console.log("[EMAIL] Development mode: skipping external email send.");
            return { success: true, skipped: true, otp };
        }
        const response = await resend.emails.send({
            from: "onboarding@resend.dev",
            to: email,
            subject: "Just To Earn Email Verification OTP",
            html: `
<div style="font-family:Arial;padding:20px;">
  <h2>Just To Earn</h2>
  <p>Your email verification OTP is:</p>
  <h1 style="letter-spacing:5px;color:#2563eb;">${otp}</h1>
  <p>This OTP expires in 10 minutes.</p>
</div>
`
        });
        if (response.error) {
            throw new Error(response.error.message);
        }
        console.log("VERIFICATION EMAIL SENT:", response.data);
        return response;
    }
    catch (error) {
        console.log("EMAIL ERROR:", error.message);
        if (isDevelopment) {
            console.log("[EMAIL] Falling back to development OTP output.");
            return { success: true, skipped: true, otp };
        }
        throw error;
    }
};
exports.sendVerificationEmail = sendVerificationEmail;
const sendResetEmail = async (email, otp) => {
    try {
        console.log("SENDING OTP TO:", email);
        console.log("OTP CODE:", otp);
        if (isDevelopment || !process.env.RESEND_API_KEY) {
            console.log("[EMAIL] Development mode: skipping external reset email send.");
            return { success: true, skipped: true, otp };
        }
        const response = await resend.emails.send({
            from: "onboarding@resend.dev",
            to: email,
            subject: "Just To Earn Password Reset OTP",
            html: `

<div style="
font-family:Arial;
padding:20px;
">

<h2>
Just To Earn
</h2>


<p>
Your password reset OTP is:
</p>


<h1 style="
letter-spacing:5px;
color:#2563eb;
">
${otp}
</h1>


<p>
This OTP expires in 10 minutes.
</p>


</div>

`
        });
        if (response.error) {
            throw new Error(response.error.message);
        }
        console.log("OTP EMAIL SENT:", response.data);
        return response;
    }
    catch (error) {
        console.log("EMAIL ERROR:", error.message);
        if (isDevelopment) {
            console.log("[EMAIL] Falling back to development reset OTP output.");
            return { success: true, skipped: true, otp };
        }
        throw error;
    }
};
exports.sendResetEmail = sendResetEmail;
//# sourceMappingURL=emailService.js.map