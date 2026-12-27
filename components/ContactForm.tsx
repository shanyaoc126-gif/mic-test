"use client";

import { useState, type FormEvent } from "react";

type SubmitState = "idle" | "submitting" | "success" | "error";

export default function ContactForm() {
  const [state, setState] = useState<SubmitState>("idle");
  const [status, setStatus] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const website = String(data.get("website") ?? "");

    if (name.length < 2) {
      setState("error");
      setStatus("Please enter your name (at least 2 characters).");
      return;
    }
    if (message.length < 10) {
      setState("error");
      setStatus("Please enter a message of at least 10 characters.");
      return;
    }

    setState("submitting");
    setStatus("Sending your message…");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && result.ok === true) {
        setState("success");
        setStatus("Thank you — your message has been received and stored. We will get back to you at the email address you provided.");
        form.reset();
      } else {
        setState("error");
        setStatus("Sorry, your message could not be stored right now. Please check your entries and try again.");
      }
    } catch {
      setState("error");
      setStatus("Sorry, we could not reach the server to send your message. Please try again in a moment.");
    }
  }

  return (
    <form data-shipsite-contact onSubmit={handleSubmit} className="contact-form" noValidate={false}>
      <div className="ss-fields" data-columns={2}>
        <div className="ss-field">
          <label className="ss-field-label" htmlFor="contact-name">Your name</label>
          <div className="ss-field-control">
            <input id="contact-name" name="name" type="text" required minLength={2} maxLength={120} autoComplete="name" />
          </div>
        </div>
        <div className="ss-field">
          <label className="ss-field-label" htmlFor="contact-email">Email address</label>
          <div className="ss-field-control">
            <input id="contact-email" name="email" type="email" required autoComplete="email" />
          </div>
        </div>
      </div>
      <div className="ss-field">
        <label className="ss-field-label" htmlFor="contact-message">Message</label>
        <div className="ss-field-control">
          <textarea id="contact-message" name="message" required minLength={10} maxLength={5000} rows={6} />
        </div>
      </div>
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="ss-hint">Your message is stored only so the site owner can review and reply to it. Audio from the microphone test is never attached.</p>
      <div className="ss-action">
        <button type="submit" className="ss-primary btn-primary" disabled={state === "submitting"}>
          {state === "submitting" ? "Sending…" : "Send message"}
        </button>
      </div>
      <p data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}
