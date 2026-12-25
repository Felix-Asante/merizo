import { getAppUrl } from "@/config/env";
import { sendEmails } from "./index";

export const sendResetPasswordEmail = (to: string, url: string) =>
  sendEmails([
    {
      to,
      subject: "Reset your Merizo password",
      heading: "Reset your password",
      body: "We received a request to reset your password. This link works once and expires in 1 hour.",
      action: { label: "Choose a new password", url },
      footer:
        "If you didn't ask for this, you can ignore this email. Your password won't change.",
    },
  ]);

export const sendVerificationEmail = (to: string, url: string) =>
  sendEmails([
    {
      to,
      subject: "Confirm your email for Merizo",
      heading: "Confirm your email",
      body: "Confirm this is your email address to start using Merizo. This link expires in 1 hour.",
      action: { label: "Confirm email", url },
      footer: "If you didn't create an account, you can ignore this email.",
    },
  ]);

export const sendExistingAccountEmail = (to: string) =>
  sendEmails([
    {
      to,
      subject: "You already have a Merizo account",
      heading: "You already have an account",
      body: "Someone tried to sign up with this email address, but it already has an account. If it was you, log in instead. You can reset your password there if you forgot it.",
      action: { label: "Log in", url: new URL("/login", getAppUrl()).href },
      footer: "If it wasn't you, you can ignore this email.",
    },
  ]);

export const sendPasswordChangedEmail = (to: string) =>
  sendEmails([
    {
      to,
      subject: "Your Merizo password was changed",
      heading: "Your password was changed",
      body: "The password for your account was just changed, and your other devices were logged out. If this was you, there's nothing to do.",
      action: {
        label: "This wasn't me",
        url: new URL("/forgot-password", getAppUrl()).href,
      },
      footer:
        "If it wasn't you, set a new password right away, and change your email password too.",
    },
  ]);
