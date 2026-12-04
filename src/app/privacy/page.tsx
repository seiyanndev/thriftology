import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Thriftology collects, uses, and protects your information.",
};

const CONTACT_EMAIL = "kurtcyrsfa@gmail.com";
const LAST_UPDATED = "November 29, 2026";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-14 leading-relaxed">
      <Link href="/" className="text-sm font-semibold text-[var(--green)] hover:underline">
        ← Back to Thriftology
      </Link>

      <h1 className="mt-6 text-3xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-[var(--muted)]">Last updated: {LAST_UPDATED}</p>

      <Section title="Who we are">
        <p>
          Thriftology is a workspace for thrift resellers to record their finds, estimate what
          they&apos;re worth, and track inventory and profit. This policy explains what
          information Thriftology collects and how it is used.
        </p>
      </Section>

      <Section title="Information we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account information.</strong> When you sign in with Google, we receive your
            name, email address, and profile picture from your Google account. We do not receive
            your Google password.
          </li>
          <li>
            <strong>Content you add.</strong> Photos of items you scan or upload, and the item
            details you enter, such as brand, category, size, purchase price, asking price, and
            sale status.
          </li>
          <li>
            <strong>Basic technical data.</strong> Our hosting providers may log standard request
            information, such as IP address, browser type, and timestamps, to keep the service
            running and secure.
          </li>
        </ul>
      </Section>

      <Section title="How we use your information">
        <ul className="list-disc space-y-2 pl-5">
          <li>To sign you in and keep your account secure.</li>
          <li>To store and show your inventory, photos, and sales figures back to you.</li>
          <li>To contact you about your account or important changes to the service.</li>
        </ul>
        <p className="mt-3">
          We do not sell your information, use it for advertising, or share it with third parties
          for their own purposes.
        </p>
      </Section>

      <Section title="Google user data">
        <p>
          Thriftology only requests the basic Google sign-in scopes (name, email address, and
          profile picture). We use this data solely to create and identify your Thriftology
          account. Our use of information received from Google APIs adheres to the{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            className="font-semibold text-[var(--green)] hover:underline"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
      </Section>

      <Section title="Where your data is stored">
        <p>
          Account data, item details, and photos are stored with Supabase (authentication,
          database, and file storage), hosted in Singapore. The website is hosted by Vercel.
          These providers process data on our behalf only to run the service.
        </p>
      </Section>

      <Section title="Keeping and deleting your data">
        <p>
          We keep your information for as long as your account is active. You can ask us to
          delete your account and all associated data at any time by emailing us; we will do so
          within 30 days.
        </p>
      </Section>

      <Section title="Children">
        <p>Thriftology is not intended for children under 13, and we do not knowingly collect their data.</p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          If we change this policy, we will update the date above and, for significant changes,
          let you know by email or in the app.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions or deletion requests:{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-semibold text-[var(--green)] hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-3 text-[15px]">{children}</div>
    </section>
  );
}
