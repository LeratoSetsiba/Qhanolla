import nodemailer from "nodemailer";
import type { Booking } from "./types";

function esc(s: string | null | undefined): string {
  return (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function transporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const BASE = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

function bookingRows(b: Booking): string {
  return `
    <tr><td>Ref</td><td>${esc(b.qb_ref)}</td></tr>
    <tr><td>Check-in</td><td>${esc(b.check_in)}</td></tr>
    <tr><td>Check-out</td><td>${esc(b.check_out)}</td></tr>
    <tr><td>Rooms</td><td>${esc((b.room_names ?? []).join(", "))}</td></tr>
    <tr><td>Guests</td><td>${b.total_guests}</td></tr>
  `;
}

async function send(to: string, subject: string, html: string) {
  if (!process.env.SMTP_HOST) return;
  await transporter().sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject,
    html,
  });
}

export async function sendBookingReservedEmail(b: Booking) {
  if (!b.guest_email) return;
  const popUrl = `${BASE}/booking/${b.qb_ref}/pop`;
  await send(
    b.guest_email,
    `Booking reserved – ${b.qb_ref}`,
    `<h2>Your booking is reserved</h2>
     <table>${bookingRows(b)}</table>
     <p>Please upload your proof of payment at:<br>
     <a href="${esc(popUrl)}">${esc(popUrl)}</a></p>`
  );
}

export async function sendBookingConfirmedEmail(b: Booking) {
  if (!b.guest_email) return;
  await send(
    b.guest_email,
    `Booking confirmed – ${b.qb_ref}`,
    `<h2>Your booking is confirmed!</h2>
     <table>${bookingRows(b)}</table>
     <p>We look forward to welcoming you.</p>`
  );
}

export async function sendBookingCancelledEmail(b: Booking) {
  if (!b.guest_email) return;
  await send(
    b.guest_email,
    `Booking cancelled – ${b.qb_ref}`,
    `<h2>Your booking has been cancelled</h2>
     <table>${bookingRows(b)}</table>
     <p>If this is unexpected please contact us.</p>`
  );
}

export async function sendBookingUpdatedEmail(b: Booking) {
  if (!b.guest_email) return;
  await send(
    b.guest_email,
    `Booking updated – ${b.qb_ref}`,
    `<h2>Your booking has been updated</h2>
     <table>${bookingRows(b)}</table>`
  );
}

export async function sendWaitlistAvailableEmail(
  to: string,
  name: string,
  roomName: string,
  checkIn: string,
  checkOut: string
) {
  await send(
    to,
    `Room available – ${roomName}`,
    `<h2>Good news, ${esc(name)}!</h2>
     <p><strong>${esc(roomName)}</strong> is now available for ${esc(checkIn)} – ${esc(checkOut)}.</p>
     <p><a href="${esc(BASE)}">Book now at ${esc(BASE)}</a></p>`
  );
}
