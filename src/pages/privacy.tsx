import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Privacy(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Privacy Policy / Villa Social' />
      <Link href='/'>
        <a className='text-sm font-bold text-main-accent hover:underline'>
          &larr; Back to Villa Social
        </a>
      </Link>

      <h1 className='mt-6 text-3xl font-extrabold'>
        Villa Social Privacy Policy
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        K M Records Ltd (Registered in England and Wales, Company No. 17500487)
        &middot; Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ
        &middot; Effective December 2026
      </p>

      <div className='mt-8 space-y-8 text-sm leading-relaxed'>
        <section className='rounded-2xl border border-light-border bg-main-sidebar-background p-5 dark:border-dark-border'>
          <h2 className='text-base font-extrabold'>At a Glance</h2>
          <ul className='mt-3 list-disc space-y-2 pl-5 text-light-secondary dark:text-dark-secondary'>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                We never sell your data:
              </strong>{' '}
              Villa Social does not sell personal information or run third-party
              ad-tracking networks.
            </li>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                Only what&apos;s needed:
              </strong>{' '}
              We collect your account details, the content you choose to share,
              and basic security logs to keep the platform running safely.
            </li>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                You stay in control:
              </strong>{' '}
              You can update your profile, adjust privacy settings, or request
              a copy or deletion of your data at any time.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>1. Who We Are</h2>
          <p>
            Villa Social (<code>villasocial.app</code>) is operated by{' '}
            <strong>K M Records Ltd</strong> (registered in England and Wales,
            Company No. <strong>17500487</strong>, registered office: Flat 3,
            Royale Court, Chyandour Cliff, Penzance, TR18 3LQ), which is the
            data controller for your personal information. If you have any
            privacy questions, you can reach us at{' '}
            <a
              href='mailto:privacy@villasocial.app'
              className='text-main-accent underline'
            >
              privacy@villasocial.app
            </a>
            .
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>2. Information We Collect</h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>Account &amp; Profile Details:</strong> Your display name,
              username, email address, password (stored securely as a hash by
              Firebase Authentication) or Google sign-in details, profile
              picture, and any bio, website, or location you choose to add.
            </li>
            <li>
              <strong>Posts, Media &amp; Messages:</strong> Posts, replies,
              reels, articles, bookmarks, circles activity, likes, reposts,
              connections, and direct messages you send or receive.
            </li>
            <li>
              <strong>Safety &amp; Optional Verification:</strong> Safety
              reports, account trust/probation status, age-safety preferences,
              and&mdash;only if you opt in&mdash;your Yoti identity verification
              status. Villa Social does not collect or store identity documents
              or biometric data; Yoti processes verification directly and only
              returns a pass/fail status token. Automated anti-spam rate limits
              and probation checks may flag high-risk posts for human review
              (you may request human review via{' '}
              <a
                href='mailto:safety@villasocial.app'
                className='text-main-accent underline'
              >
                safety@villasocial.app
              </a>{' '}
              or{' '}
              <a
                href='mailto:complaints@villasocial.app'
                className='text-main-accent underline'
              >
                complaints@villasocial.app
              </a>
              ).
            </li>
            <li>
              <strong>Technical &amp; Session Data:</strong> Essential cookies,
              local storage preferences (such as theme and feed settings), IP
              address, and browser type used for authentication, rate limiting,
              and abuse prevention.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            3. How We Use Your Information &amp; Lawful Bases
          </h2>
          <p>
            Under the <strong>UK GDPR</strong> (Article 6(1)), we only process
            your personal data where we have a valid lawful basis:
          </p>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>
              <strong>Performance of a Contract (Article 6(1)(b)):</strong>{' '}
              Creating and running your account, displaying your profile and
              posts, delivering direct messages and notifications, and
              providing essential service notices.
            </li>
            <li>
              <strong>Legitimate Interests (Article 6(1)(f)):</strong>{' '}
              Protecting the community against spam, scams, tag-bombing, fraud,
              and unauthorised access, and maintaining platform security and rate
              limiting (balanced against your rights; you may object under
              Article 21).
            </li>
            <li>
              <strong>Legal Obligation (Article 6(1)(c)):</strong> Complying
              with UK Online Safety Act 2023 duties, valid UK court orders, and
              statutory law enforcement requests.
            </li>
            <li>
              <strong>Consent (Article 6(1)(a)):</strong> Optional Yoti identity
              verification and optional analytics cookies (which you may
              withdraw at any time).
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>4. How Information Is Shared</h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>Publicly on Villa Social:</strong> Public posts, profiles,
              and interactions are visible to other members and visitors unless
              you restrict your account privacy in Settings.
            </li>
            <li>
              <strong>Infrastructure Providers:</strong> We use trusted service
              providers—primarily Google Cloud / Firebase for hosting,
              authentication, and database storage, and Yoti if you choose
              optional ID verification—solely to operate Villa Social under
              strict data protection terms.
            </li>
            <li>
              <strong>Legal &amp; Safety Reasons:</strong> We may disclose
              information where required by valid UK legal process, court order,
              or to prevent imminent serious harm or fraud, in accordance with
              our{' '}
              <Link href='/law-enforcement'>
                <a className='text-main-accent underline'>
                  Law Enforcement &amp; Government Request Guidelines
                </a>
              </Link>
              .
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>5. International Users &amp; Transfers</h2>
          <p>
            Villa Social is open to members worldwide. Because our cloud
            infrastructure (Google Cloud / Firebase) operates across multiple
            regions, your information may be stored or processed outside your
            home country. Where personal data is transferred outside the UK or
            EEA, we rely on recognised safeguards such as{' '}
            <strong>UK adequacy regulations</strong> (Article 45, including the
            UK Extension to the EU&ndash;US Data Privacy Framework where
            applicable), the <strong>UK International Data Transfer Addendum</strong>
            , and Standard Contractual Clauses (Article 46).
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>6. How Long We Keep Data</h2>
          <p>
            We keep your account and content for as long as your account is
            active. If you delete a post or close your account, we remove it
            from active systems promptly and purge copies from rolling backups
            within up to <strong>90 days</strong>. Security logs, abuse/ban
            records, and legal hold records are retained only as long as
            necessary for fraud prevention or statutory limitation periods.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>7. Your Rights &amp; Choices</h2>
          <p>
            Under the <strong>UK GDPR</strong> and{' '}
            <strong>Data Protection Act 2018</strong> (as well as comparable
            privacy laws in other countries), providing core account details is
            necessary to enter into and perform our Terms of Service, and you
            have the right to:
          </p>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>Access and request a portable copy of your personal data.</li>
            <li>Correct inaccurate profile or account information.</li>
            <li>Request deletion of your account and personal data.</li>
            <li>
              Object to or restrict certain processing, or withdraw consent
              where processing relies on consent.
            </li>
          </ul>
          <p>
            To exercise any of these rights, email{' '}
            <a
              href='mailto:privacy@villasocial.app'
              className='text-main-accent underline'
            >
              privacy@villasocial.app
            </a>
            . Under <strong>UK GDPR Article 12(3)</strong>, we respond within{' '}
            <strong>1 calendar month</strong> (extendable by up to 2 further
            months for complex or numerous requests). You also have the right to
            complain directly to us (see <strong>Section 8A</strong> below) or
            lodge a complaint with the{' '}
            <strong>UK Information Commissioner&apos;s Office (ICO)</strong>{' '}
            under section 165(2) of the Data Protection Act 2018 (or your local
            data protection authority).
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>8. Children&apos;s Privacy</h2>
          <p>
            Villa Social is not intended for anyone under <strong>16</strong>.
            If we learn that an underage account has been created by someone
            under 16, we will remove the data and close the account. Users aged
            16&ndash;17 receive age-appropriate privacy protections under the UK
            Online Safety Act 2023 and the ICO Children&apos;s Code.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            8A. Data Protection Complaints
          </h2>
          <p>
            Under <strong>section 164A of the Data Protection Act 2018</strong>{' '}
            (inserted by section 103 of the Data (Use and Access) Act 2025), if
            you consider that there has been an infringement of the UK GDPR or
            Data Protection Act 2018 in connection with your personal data, you
            have the right to make a complaint directly to K M Records Ltd.
          </p>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>
              <strong>How to Complain:</strong> Submit a complaint
              electronically via our{' '}
              <Link href='/help-center'>
                <a className='text-main-accent underline'>
                  Help Centre Contact Form
                </a>
              </Link>{' '}
              (select <em>Privacy / Data Rights Request</em>), by emailing{' '}
              <a
                href='mailto:complaints@villasocial.app'
                className='text-main-accent underline'
              >
                complaints@villasocial.app
              </a>{' '}
              or{' '}
              <a
                href='mailto:privacy@villasocial.app'
                className='text-main-accent underline'
              >
                privacy@villasocial.app
              </a>
              , or by post to K M Records Ltd, Flat 3, Royale Court, Chyandour
              Cliff, Penzance, TR18 3LQ.
            </li>
            <li>
              <strong>Acknowledgement (30 Days):</strong> We will acknowledge
              receipt of your complaint within <strong>30 days</strong> of
              receiving it.
            </li>
            <li>
              <strong>Investigation &amp; Outcome:</strong> We will take
              appropriate steps to investigate and respond to your complaint{' '}
              <strong>without undue delay</strong>, keep you informed of
              progress, and notify you of the outcome.
            </li>
            <li>
              <strong>Escalation to the ICO:</strong> If you are dissatisfied
              with our response or believe your data protection rights have not
              been respected, you have the right to lodge a complaint with the{' '}
              <strong>UK Information Commissioner&apos;s Office (ICO)</strong>{' '}
              under section 165(2) of the Data Protection Act 2018 (
              <a
                href='https://ico.org.uk/make-a-complaint/'
                target='_blank'
                rel='noreferrer'
                className='text-main-accent underline'
              >
                ico.org.uk/make-a-complaint
              </a>
              ).
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>9. Changes to This Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. If we make
            material changes, we will give reasonable notice on Villa Social or
            by email before they take effect.
          </p>
        </section>
      </div>
    </main>
  );
}
