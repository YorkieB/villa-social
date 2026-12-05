import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function LawEnforcement(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Law Enforcement & Government Request Guidelines / Villa Social' />
      <Link href='/'>
        <a className='text-sm font-bold text-main-accent hover:underline'>
          &larr; Back to Villa Social
        </a>
      </Link>

      <h1 className='mt-6 text-3xl font-extrabold'>
        Law Enforcement &amp; Government Request Guidelines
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
                UK Jurisdiction:
              </strong>{' '}
              Villa Social is operated by K M Records Ltd in England and Wales.
              All requests are assessed under UK law, including the{' '}
              <strong>UK GDPR</strong>,{' '}
              <strong>Data Protection Act 2018</strong>,{' '}
              <strong>Data (Use and Access) Act 2025</strong>, and{' '}
              <strong>Investigatory Powers Act 2016</strong>.
            </li>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                Valid Legal Process Required:
              </strong>{' '}
              We do not disclose non-public user data without valid statutory
              authority, a UK court order, or a verified imminent emergency.
            </li>
            <li>
              <strong className='text-light-primary dark:text-dark-primary'>
                Dedicated Contact:
              </strong>{' '}
              Official requests must be sent from a verifiable government or
              law-enforcement domain to{' '}
              <a
                href='mailto:legal@villasocial.app'
                className='text-main-accent underline'
              >
                legal@villasocial.app
              </a>
              .
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>1. Scope &amp; Operator</h2>
          <p>
            These guidelines explain how <strong>K M Records Ltd</strong>{' '}
            (Company No. <strong>17500487</strong>, Registered Office: Flat 3,
            Royale Court, Chyandour Cliff, Penzance, TR18 3LQ) responds to
            requests for user data from UK and international law enforcement
            agencies, regulators, and government authorities regarding Villa
            Social (<code>villasocial.app</code>).
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            2. UK Legal Framework &amp; Required Process
          </h2>
          <p>
            We require appropriate, narrowly tailored legal process before
            disclosing non-public personal data:
          </p>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>
                Communications Data (Investigatory Powers Act 2016, Part 3):
              </strong>{' '}
              Requests for subscriber/account metadata or connection logs (such
              as IP addresses or timestamps) must be supported by a valid
              authorisation or notice under Part 3 of the{' '}
              <strong>Investigatory Powers Act 2016</strong> (including
              authorisations by the Investigatory Powers Commissioner under{' '}
              <strong>section 60A</strong>, or by a designated senior officer
              under <strong>sections 61 or 61A</strong> where applicable).
            </li>
            <li>
              <strong>
                Content &amp; Interception (Investigatory Powers Act 2016, Part
                2 / Court Orders):
              </strong>{' '}
              Stored non-public content (such as private posts or direct
              messages) requires a valid UK court production order (for example,
              under Schedule 1 to the Police and Criminal Evidence Act 1984) or
              an applicable warrant under the Investigatory Powers Act 2016.
            </li>
            <li>
              <strong>
                Data Protection Exemptions (UK GDPR &amp; Data Protection Act
                2018):
              </strong>{' '}
              Where a UK authority requests voluntary disclosure for the
              prevention, investigation, or detection of crime, or the
              apprehension or prosecution of offenders, we assess the request
              strictly on a case-by-case basis under{' '}
              <strong>
                Schedule 2, Part 1, paragraph 2 of the Data Protection Act 2018
              </strong>{' '}
              (and UK GDPR Article 6(1)(c) or (f)) to verify necessity and
              proportionality.
            </li>
            <li>
              <strong>Online Safety &amp; Statutory Reporting:</strong> We
              comply with mandatory statutory reporting and information notices
              issued by competent UK regulators (such as Ofcom) under the{' '}
              <strong>Online Safety Act 2023</strong>.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            3. International Law Enforcement Requests
          </h2>
          <p>
            Although Villa Social serves members globally, K M Records Ltd is a
            UK company. Authorities outside the United Kingdom must use
            established cross-border legal mechanisms, such as a{' '}
            <strong>Mutual Legal Assistance Treaty (MLAT)</strong> request
            routed through the UK Home Office (UK Central Authority), a valid
            order under the{' '}
            <strong>Crime (Overseas Production Orders) Act 2019</strong> (where
            an applicable bilateral agreement is in force), or an enforceable UK
            court order.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            4. Preservation Requests
          </h2>
          <p>
            We accept formal requests from law enforcement to preserve existing
            account records for up to <strong>90 days</strong> (renewable upon
            written request) while formal legal process is obtained. Preservation
            requests must specify the exact account identifier (username or
            email), the specific data categories to preserve, and the legal
            authority making the request.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            5. Emergency Disclosure Requests
          </h2>
          <p>
            In exceptional circumstances involving an{' '}
            <strong>
              imminent threat of death, serious physical injury, or child sexual
              exploitation and abuse
            </strong>
            , we may disclose limited necessary data without prior court order.
            Emergency requests must be sent to{' '}
            <a
              href='mailto:safety@villasocial.app'
              className='text-main-accent underline'
            >
              safety@villasocial.app
            </a>{' '}
            (copied to{' '}
            <a
              href='mailto:legal@villasocial.app'
              className='text-main-accent underline'
            >
              legal@villasocial.app
            </a>
            ) from an official law-enforcement email address, stating the
            officer&apos;s name, badge/collar number, agency, the nature of the
            emergency, and why standard legal process cannot be awaited.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>6. User Notification</h2>
          <p>
            Our policy is to notify affected Villa Social members when their
            data is requested by a third party or government authority, unless
            we are legally prohibited from doing so (for example, by a court
            non-disclosure order or statutory restriction), where notification
            would be likely to prejudice an ongoing criminal investigation
            (under Schedule 2, Part 1, paragraph 2 of the Data Protection Act
            2018), or where notification would create an imminent risk of harm.
            Where data protection rights are restricted, any complaint or review
            rights are handled in accordance with the Data Protection Act 2018
            (including sections 45, 164A, and 165 where applicable).
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            7. Information We Hold &amp; Do Not Hold
          </h2>
          <ul className='list-disc space-y-1.5 pl-5'>
            <li>
              <strong>What we may hold:</strong> Account registration details
              (username, display name, email address), profile information,
              posts, direct messages, and limited technical/IP security logs.
            </li>
            <li>
              <strong>What we do not hold:</strong> Plaintext passwords,
              government ID documents, or biometric verification data (optional
              identity verification is handled directly by Yoti, and Villa
              Social only stores a pass/fail verification status).
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            8. How to Submit a Request
          </h2>
          <p>
            All formal legal requests, preservation notices, and verification
            enquiries should be addressed to{' '}
            <strong>K M Records Ltd (Legal &amp; Trust Team)</strong> and sent
            from an official government, police, or court domain to{' '}
            <a
              href='mailto:legal@villasocial.app'
              className='text-main-accent underline'
            >
              legal@villasocial.app
            </a>
            , or by post to Flat 3, Royale Court, Chyandour Cliff, Penzance,
            TR18 3LQ. For general privacy or data protection complaints, please
            see our{' '}
            <Link href='/privacy'>
              <a className='text-main-accent underline'>Privacy Policy</a>
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
