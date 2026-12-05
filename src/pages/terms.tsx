import Link from 'next/link';
import { SEO } from '@components/common/seo';

export default function Terms(): JSX.Element {
  return (
    <main className='mx-auto min-h-screen max-w-3xl px-6 py-12 text-light-primary dark:text-dark-primary'>
      <SEO title='Terms of Service / Villa Social' />
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <Link href='/'>
          <a className='text-sm font-bold text-main-accent hover:underline'>
            &larr; Back to Villa Social
          </a>
        </Link>
        <Link href='/help-center'>
          <a className='text-sm font-semibold text-light-secondary hover:text-main-accent hover:underline dark:text-dark-secondary'>
            Help Centre
          </a>
        </Link>
      </div>

      <h1 className='mt-6 text-3xl font-extrabold'>
        Villa Social Terms of Service
      </h1>
      <p className='mt-2 text-sm text-light-secondary dark:text-dark-secondary'>
        <strong>Last Updated:</strong> December 2026 &middot;{' '}
        <strong>K M Records Ltd</strong> (England &amp; Wales, Company No.{' '}
        <strong>17500487</strong>) &middot; Flat 3, Royale Court, Chyandour
        Cliff, Penzance, TR18 3LQ
      </p>

      <div className='mt-8 space-y-8 text-sm leading-relaxed'>
        <section className='rounded-2xl border border-light-border bg-main-sidebar-background p-5 dark:border-dark-border space-y-3'>
          <p>
            Welcome to <strong>Villa Social</strong> (<code>villasocial.app</code>),
            a social networking and microblogging service operated by{' '}
            <strong>K M Records Ltd</strong>, a company registered in England
            and Wales under company number <strong>17500487</strong>, with its
            registered office at{' '}
            <strong>
              Flat 3, Royale Court, Chyandour Cliff, Penzance, TR18 3LQ
            </strong>{' '}
            (&ldquo;Villa Social&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or
            &ldquo;our&rdquo;). We are not currently VAT-registered.
          </p>
          <p>
            You can contact us rapidly and directly by email at{' '}
            <a
              href='mailto:support@villasocial.app'
              className='text-main-accent underline'
            >
              support@villasocial.app
            </a>{' '}
            (or{' '}
            <a
              href='mailto:legal@villasocial.app'
              className='text-main-accent underline'
            >
              legal@villasocial.app
            </a>{' '}
            for legal notices and{' '}
            <a
              href='mailto:safety@villasocial.app'
              className='text-main-accent underline'
            >
              safety@villasocial.app
            </a>{' '}
            for online safety reports).
          </p>
          <p>
            By creating an account or accessing Villa Social, you agree to these
            Terms of Service (&ldquo;Terms&rdquo;) and our{' '}
            <Link href='/rules'>
              <a className='text-main-accent underline'>Community Guidelines</a>
            </Link>
            . If you do not agree to these Terms, you must not use Villa Social.
          </p>
          <p>
            <strong>Privacy &amp; Cookies:</strong> Please read our{' '}
            <Link href='/privacy'>
              <a className='text-main-accent underline'>Privacy Policy</a>
            </Link>{' '}
            and{' '}
            <Link href='/cookies'>
              <a className='text-main-accent underline'>Cookie Notice</a>
            </Link>
            , which explain how we collect, use, and protect your personal data
            in accordance with the UK GDPR and the Data Protection Act 2018.
            Where we rely on your consent (such as for non-essential
            cookies/analytics under the Privacy and Electronic Communications
            Regulations 2003, regulation 6 and Schedule A1, or optional
            marketing under regulation 22), we will ask for your separate,
            explicit opt-in consent.
          </p>
          <p>
            <strong>Consumers vs. Business Users:</strong> If you are using Villa
            Social for personal, non-commercial purposes, you are a{' '}
            <strong>consumer</strong> and benefit from mandatory UK consumer
            protection laws. If you are using Villa Social on behalf of a
            business or for commercial purposes, the business-specific
            provisions in Section 6 apply to you.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            1. Eligibility &amp; Account Registration
          </h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>Minimum Age &amp; Age Assurance:</strong> You must be at
              least <strong>16 years old</strong> to create an account on Villa
              Social. By registering, you confirm that you meet this age
              requirement. To prevent access by children under 16 and to apply
              age-appropriate protections for users aged 16&ndash;17, we use
              age-check controls in Settings (including onboarding Date of Birth
              gating, Protected Safe Mode, and optional Yoti age verification),
              reactive age-challenge checks on suspected underage accounts, and
              account suspension where an account holder is reasonably believed
              to be under 16.
            </li>
            <li>
              <strong>Users Aged 16&ndash;17:</strong> If you are aged 16 or 17,
              you are protected as a young person under the UK Online Safety Act
              2023 and the UK ICO Children&apos;s Code, and additional default
              privacy and safety protections apply to your account as set out in
              our{' '}
              <Link href='/privacy'>
                <a className='text-main-accent underline'>Privacy Policy</a>
              </Link>
              . You must also have your parent or legal guardian&apos;s
              permission to use Villa Social, and you may not purchase Paid
              Subscriptions or virtual items under Section 5 unless a parent or
              legal guardian enters into the payment obligation on your behalf
              and accepts contractual responsibility for it.
            </li>
            <li>
              <strong>Account Security:</strong> You are responsible for
              maintaining the confidentiality of your password and Two-Factor
              Authentication (2FA) credentials, and for all activity that
              occurs under your account. Notify us immediately at{' '}
              <a
                href='mailto:security@villasocial.app'
                className='text-main-accent underline'
              >
                security@villasocial.app
              </a>{' '}
              if you suspect unauthorised access.
            </li>
            <li>
              <strong>Accurate Information:</strong> You must provide accurate
              registration details and comply with our rules on impersonation,
              parody, and automated bot labelling in our{' '}
              <Link href='/rules'>
                <a className='text-main-accent underline'>Community Guidelines</a>
              </Link>
              .
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            2. Your Content, Licence &amp; Intellectual Property
          </h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>2.1 You Own Your Content:</strong> You retain full
              ownership and all intellectual property rights in all text, photos,
              videos, audio, and other content you post on Villa Social
              (&ldquo;User Content&rdquo;).
            </li>
            <li>
              <strong>2.2 Licence Grant:</strong> To operate and display the
              platform, you grant Villa Social a worldwide, non-exclusive,
              royalty-free licence to host, store, reproduce, technically format
              (such as resizing, cropping, compression, or transcoding),
              distribute, and publicly display your User Content{' '}
              <strong>
                solely as necessary to operate, secure, display, moderate, and
                promote Villa Social within the platform
              </strong>{' '}
              in accordance with your account privacy settings. This licence is:
              <ul className='mt-2 list-disc space-y-1 pl-5'>
                <li>
                  <strong>(a) sublicensable</strong> only to (i) our hosting,
                  CDN, and technical service providers as necessary to run the
                  service, and (ii) other Villa Social users solely to the
                  extent required for normal platform functionality (such as
                  reposting, quoting, or sharing within Villa Social); and
                </li>
                <li>
                  <strong>(b) transferable</strong> only in connection with a
                  merger, acquisition, or sale of all or substantially all of
                  our assets or business.
                </li>
              </ul>
            </li>
            <li>
              <strong>2.3 No Generative AI Training Without Opt-In:</strong> For
              the avoidance of doubt, the licence in Section 2.2 does{' '}
              <strong>not</strong> grant us any right to use your User Content to
              train, fine-tune, or develop generative artificial intelligence or
              third-party machine learning models, unless we expressly disclose
              this in our Privacy Policy and you give your separate, explicit
              opt-in consent (with an accessible right to object under Article
              21 of the UK GDPR).
            </li>
            <li>
              <strong>2.4 Moral Rights Consent:</strong> Without prejudice to
              your ownership, you <strong>consent</strong> for the purposes of
              section 87(1) of the Copyright, Designs and Patents Act 1988 to
              Villa Social (and its technical service providers and users
              exercising normal platform functionality) making necessary
              technical modifications (such as thumbnails, cropping, compression,
              or transcoding) and displaying your User Content without separate
              attribution where interface constraints apply (such as compact
              previews), provided this does not distort or mutilate your work in
              a manner prejudicial to your honour or reputation.
            </li>
            <li>
              <strong>2.5 Termination of Licence &amp; Backups:</strong> This
              licence ends when you delete your User Content or permanently
              delete your account (and we will erase or anonymise associated
              personal data in accordance with our Privacy Policy and Article 17
              of the UK GDPR), except to the extent that:
              <ul className='mt-2 list-disc space-y-1 pl-5'>
                <li>
                  (a) your content has been shared or reposted by other users in
                  accordance with platform functionality;
                </li>
                <li>
                  (b) copies remain temporarily in automated system caches or
                  disaster-recovery backups (which are purged on a regular
                  schedule); or
                </li>
                <li>
                  (c) limited retention is strictly required by law or
                  regulatory order.
                </li>
              </ul>
            </li>
            <li>
              <strong>2.6 Your Responsibility:</strong> You confirm that you own
              or have all necessary permissions for the User Content you upload
              and that your content does not infringe third-party copyright,
              trade mark, privacy, or other rights.{' '}
              <em>
                (If you are under 18, your statutory protections as a minor
                apply. Nothing in these Terms limits non-excludable UK
                statutory fair dealing rights under the Copyright, Designs and
                Patents Act 1988, including sections 29, 30, and 30A.)
              </em>
            </li>
            <li>
              <strong>2.7 Copyright &amp; IP Notice-and-Takedown:</strong> If
              you believe User Content infringes your copyright or other
              intellectual property rights, please send a written notice to our
              designated IP agent at{' '}
              <a
                href='mailto:copyright@villasocial.app'
                className='text-main-accent underline'
              >
                copyright@villasocial.app
              </a>{' '}
              (or{' '}
              <a
                href='mailto:trademarks@villasocial.app'
                className='text-main-accent underline'
              >
                trademarks@villasocial.app
              </a>{' '}
              for trade mark notices) containing: (a) your full name, address,
              and contact details; (b) identification of the protected work
              claimed to be infringed; (c) the exact URL(s) or location of the
              allegedly infringing material on Villa Social; and (d) a statement
              explaining why the use is unauthorised and confirming your
              good-faith belief that the information provided is accurate. Upon
              receiving a valid notice, we will act expeditiously to remove or
              disable access to the material where appropriate and notify the
              uploader (who may submit a counter-notice if the removal was in
              error). We reserve the right to suspend or terminate the accounts
              of repeat infringers.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            3. Acceptable Use, Illegal Content &amp; Safety of Young People
            (16&ndash;17)
          </h2>
          <p>
            You agree to comply with our{' '}
            <Link href='/rules'>
              <a className='text-main-accent underline'>Community Guidelines</a>
            </Link>{' '}
            at all times. Consistent with our statutory duties under the{' '}
            <strong>UK Online Safety Act 2023</strong>, we strictly prohibit and
            take swift action against the following:
          </p>

          <h3 className='pt-1 text-base font-bold'>
            3.1 Illegal Content (All Users)
          </h3>
          <p>
            You must not upload, share, or link to illegal content, including:
          </p>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>Terrorism Content:</strong> Content that encourages,
              promotes, or facilitates terrorism or terrorist offences;
            </li>
            <li>
              <strong>
                Child Sexual Exploitation and Abuse (CSEA):
              </strong>{' '}
              Any CSEA content or behaviour facilitating CSEA offences; and
            </li>
            <li>
              <strong>Other Priority &amp; General Illegal Content:</strong>{' '}
              Including non-consensual intimate image sharing, incitement to
              violence or hatred, fraud and financial crime, human trafficking,
              unlawful drugs or weapons offences, harassment/stalking offences,
              and foreign interference offences.
            </li>
          </ul>
          <p>
            <strong>Response &amp; Takedown:</strong> To minimise the length of
            time priority illegal content (including terrorism and CSEA) is
            present on Villa Social, we combine the proactive detection and
            probation controls in Section 4.2 with rapid human review. Where we
            are alerted to or become aware of illegal content, we will review
            and <strong>swiftly take down</strong> such content. For{' '}
            <strong>intimate image content reports</strong>, we will take down
            the reported content (and any substantially identical copies
            identified) as soon as reasonably practicable and{' '}
            <strong>no later than 48 hours</strong> after receiving the report
            (subject to statutory exceptions).
          </p>

          <h3 className='pt-1 text-base font-bold'>
            3.2 Protection of Users Under 18
          </h3>
          <p>
            Users aged 16&ndash;17 are protected as children under UK law.
            Accordingly:
          </p>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>
                Prohibited Across the Entire Service (Primary Priority Content):
              </strong>{' '}
              To prevent users aged 16&ndash;17 from encountering primary
              priority harmful content across the service, the following content
              is <strong>strictly prohibited for all users</strong> of Villa
              Social:
              <ol className='mt-2 list-decimal space-y-1 pl-5'>
                <li>
                  <strong>Pornographic content</strong>;
                </li>
                <li>
                  Content encouraging, promoting, or providing instructions for{' '}
                  <strong>suicide</strong>;
                </li>
                <li>
                  Content encouraging, promoting, or providing instructions for{' '}
                  <strong>deliberate self-injury</strong>; and
                </li>
                <li>
                  Content encouraging, promoting, or providing instructions for
                  an <strong>eating disorder</strong> or associated behaviours.
                </li>
              </ol>
            </li>
            <li>
              <strong>
                Protection Against Priority &amp; Other Harmful Content:
              </strong>{' '}
              To protect 16&ndash;17 year old users, we prohibit or restrict
              visibility (via age-appropriate feed defaults, content warnings,
              and moderation) of:
              <ol className='mt-2 list-decimal space-y-1 pl-5'>
                <li>
                  <strong>Abusive or hateful content</strong> targeting race,
                  religion, sex, sexual orientation, disability, or gender
                  reassignment;
                </li>
                <li>
                  <strong>Bullying content</strong>;
                </li>
                <li>
                  Content encouraging or depicting{' '}
                  <strong>serious violence</strong> against a person or{' '}
                  <strong>graphic serious injury</strong>;
                </li>
                <li>
                  Content depicting <strong>animal cruelty</strong> or graphic
                  injury to animals;
                </li>
                <li>
                  Content encouraging{' '}
                  <strong>dangerous stunts or challenges</strong>;
                </li>
                <li>
                  Content encouraging the self-administration of{' '}
                  <strong>physically harmful substances</strong>; and
                </li>
                <li>
                  Other non-designated content posing a material risk of harm to
                  16&ndash;17 year olds.
                </li>
              </ol>
            </li>
          </ul>

          <h3 className='pt-1 text-base font-bold'>3.3 Platform Integrity</h3>
          <p>
            You must not scrape data, bypass rate limits, deploy unauthorised
            bots, distribute malware, or interfere with Villa Social&apos;s
            servers or security features.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            4. Moderation, Proactive Technology, Reporting &amp; Appeals
          </h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>4.1 Our Rights &amp; Duties:</strong> We may remove or
              restrict visibility of User Content, or warn, suspend, or
              terminate accounts, where reasonably necessary to enforce these
              Terms or our Community Guidelines, protect user safety, or comply
              with our statutory duties under the UK Online Safety Act 2023 and
              other applicable laws. We apply these provisions consistently. In
              deciding on and applying safety measures, we have particular
              regard to protecting users&apos; right to{' '}
              <strong>freedom of expression within the law</strong> and{' '}
              <strong>privacy</strong>.
            </li>
            <li>
              <strong>4.2 Proactive Technology Transparency:</strong> To detect
              and prevent illegal content, scams, and content harmful to
              under-18s, we use automated scam/spam/link-safety text classifiers,
              lookalike Unicode name checks, 5-mention rate limits, and
              new-account probation posting limits. These tools operate at
              registration, post submission, and upon user report by flagging
              high-risk patterns for human moderator review in our{' '}
              <Link href='/safety'>
                <a className='text-main-accent underline'>Trust &amp; Safety</a>
              </Link>{' '}
              queue. Where solely automated decisions produce legal or similarly
              significant effects (such as account suspension), we provide
              transparency, human review, and appeal safeguards in accordance
              with Articles 22A&ndash;22C of the UK GDPR.
            </li>
            <li>
              <strong>4.3 Content Reporting:</strong> Both Villa Social users
              and <strong>affected persons in the UK</strong> (such as the
              subject of content, a parent or carer of a child, or a targeted
              group member) may report illegal content or content harmful to
              children using our in-app reporting tools or by emailing{' '}
              <a
                href='mailto:safety@villasocial.app'
                className='text-main-accent underline'
              >
                safety@villasocial.app
              </a>
              .
            </li>
            <li>
              <strong>4.4 Complaints &amp; Appeals Procedure:</strong> Our
              complaints process is free, transparent, and accessible (including
              to users aged 16&ndash;17) via our{' '}
              <Link href='/help-center'>
                <a className='text-main-accent underline'>Help Centre</a>
              </Link>{' '}
              or{' '}
              <a
                href='mailto:appeals@villasocial.app'
                className='text-main-accent underline'
              >
                appeals@villasocial.app
              </a>
              . You may submit a complaint or appeal if:
              <ul className='mt-2 list-disc space-y-1 pl-5'>
                <li>
                  (a) you (or an affected person) consider content on Villa
                  Social to be illegal or harmful to under-18s, or believe we
                  have failed to comply with our statutory safety, reporting, or
                  freedom-of-expression/privacy duties;
                </li>
                <li>
                  (b) your content was removed or restricted, or your account
                  was warned, suspended, or banned, on the basis that it was
                  illegal or harmful to under-18s;
                </li>
                <li>
                  (c) our proactive technology removed, restricted, or
                  deprioritised your content in a way not contemplated by or in
                  breach of these Terms; or
                </li>
                <li>
                  (d) you are unable to access content due to an incorrect
                  assessment of your age.
                </li>
              </ul>
              We will acknowledge complaints promptly, route appeals to a human
              reviewer not involved in the original decision (targeting 3 to 5
              business days for standard appeals), provide an{' '}
              <strong>expedited procedure</strong> for complaints linked to
              intimate image content reports, and notify you of the outcome and
              reasons where permitted by law.
            </li>
            <li>
              <strong>
                4.5 Right to Bring a Claim for Breach of Contract (Online Safety
                Act 2023, s.72(1)):
              </strong>{' '}
              If we take down or restrict access to your regulated
              user-generated content, or suspend or ban you from using Villa
              Social, <strong>in breach of these Terms</strong>, you have the
              right to bring a claim against us for breach of contract.
            </li>
            <li>
              <strong>4.6 Defamation &amp; Unlawful Content Notices:</strong> If
              you believe User Content posted by a third party is defamatory of
              you or otherwise unlawful, please submit a written Notice of
              Complaint to{' '}
              <a
                href='mailto:legal@villasocial.app'
                className='text-main-accent underline'
              >
                legal@villasocial.app
              </a>{' '}
              including: (a) your full name, address, and email address; (b) the
              exact URL(s) or location of the statement or content; (c) the
              exact wording of the statement and why it is defamatory or
              unlawful (identifying which aspects are factually inaccurate or
              opinions not supported by fact); (d) confirmation that you do not
              have sufficient information about the poster to bring proceedings
              against them; and (e) confirmation of whether you consent to us
              providing your name and email address to the poster. Upon
              receiving a valid notice, we will act expeditiously under
              Regulation 19 of the Electronic Commerce (EC Directive)
              Regulations 2002 and, for defamation complaints, follow the
              statutory procedure under section 5 of the Defamation Act 2013 and
              the Defamation (Operators of Websites) Regulations 2013 (within 48
              hours, excluding weekends, Good Friday, Christmas Day, and England
              &amp; Wales bank holidays per regulation 1(3)). You acknowledge
              that if a valid Notice of Complaint is received regarding your
              User Content, we will notify you and you must respond by{' '}
              <strong>
                midnight at the end of the 5th day after the day on which we
                send the notification
              </strong>{' '}
              (Schedule, paragraph 5), or we will remove or disable access to
              the content if you fail to respond or do not consent to your
              contact details being provided to the complainant.
            </li>
            <li>
              <strong>4.7 Effect on Paid Subscriptions:</strong> If we terminate
              your account without fault on your part (for example, if we
              discontinue a feature or the platform), we will refund any unused,
              prepaid subscription fees on a pro-rata basis. If we terminate
              your account for a serious breach of these Terms or illegal
              activity, we may retain a proportionate amount covering the period
              up to termination (together with any direct, reasonable costs we
              actually incur as a result of the breach) and will refund any
              remaining unused prepaid balance.
            </li>
            <li>
              <strong>4.8 Your Right to Leave:</strong> You may deactivate or
              permanently delete your account at any time through{' '}
              <Link href='/settings'>
                <a className='text-main-accent underline'>Account Settings</a>
              </Link>
              . If you subscribed via Apple App Store or Google Play, you must
              also cancel your subscription through your app store account to
              stop recurring billing.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            5. Paid Subscriptions &amp; Virtual Services (If Applicable)
          </h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>5.1 Pricing &amp; Billing:</strong> Paid memberships (such
              as{' '}
              <Link href='/premium'>
                <a className='text-main-accent underline'>
                  Villa+ &amp; Villa Pro
                </a>
              </Link>
              ) are billed in advance on a recurring monthly or annual basis.
              All prices displayed at checkout are stated in GBP (&pound;) and
              include any applicable VAT and mandatory fees.
            </li>
            <li>
              <strong>
                5.2 14-Day Cooling-Off Right (Paid Memberships &mdash; Digital
                Services):
              </strong>{' '}
              Under the Consumer Contracts (Information, Cancellation and
              Additional Charges) Regulations 2013, UK consumers have a{' '}
              <strong>14-day right to cancel</strong> a paid membership starting
              the day after subscribing. If you expressly request immediate
              access to paid membership features during checkout and then cancel
              within the 14-day period, we will refund your payment{' '}
              <strong>minus a proportional (pro-rata) amount</strong> for the
              days of service supplied before you notified us of cancellation.
            </li>
            <li>
              <strong>
                5.3 14-Day Cooling-Off Right (One-Off Virtual Items &mdash;
                Digital Content):
              </strong>{' '}
              For one-off virtual items or digital downloads (not ongoing
              memberships), if you expressly consent at checkout to immediate
              delivery and acknowledge that you will lose your right to cancel
              once download or access begins, your 14-day cancellation right
              ends when supply starts.
            </li>
            <li>
              <strong>
                5.4 Renewal Cooling-Off Rights &amp; Reminder Notices (Effective
                1 January 2027):
              </strong>{' '}
              In addition to your initial 14-day cooling-off period, under the
              Digital Markets, Competition and Consumers Act 2024 you have a{' '}
              <strong>14-day renewal cooling-off right</strong> following the
              end of any free or discounted trial period, and upon any relevant
              renewal that commits you for 12 months or more (such as an annual
              membership). We will send you reminder notices before relevant
              renewals (and every 6 months for ongoing subscriptions) in
              accordance with statutory requirements.
            </li>
            <li>
              <strong>5.5 How to Cancel:</strong> You may cancel your
              subscription easily online at any time via{' '}
              <Link href='/settings'>
                <a className='text-main-accent underline'>
                  Account Settings &gt; Subscriptions
                </a>
              </Link>{' '}
              (or by emailing{' '}
              <a
                href='mailto:support@villasocial.app'
                className='text-main-accent underline'
              >
                support@villasocial.app
              </a>{' '}
              with a clear statement that you wish to cancel). Cancellation
              takes effect from the time you submit it online or send your
              notice to us. We will send you a confirmation notice on a durable
              medium (such as email) and refund any overpayment promptly.
            </li>
            <li>
              <strong>
                5.6 Your Statutory Rights (Consumer Rights Act 2015):
              </strong>{' '}
              Paid memberships and virtual items must be provided with
              reasonable care and skill, be of satisfactory quality, fit for
              purpose, and as described. If paid digital content or services are
              faulty or not as described, you are entitled to statutory remedies
              under the Consumer Rights Act 2015 (including repair, replacement,
              repeat performance, or a price reduction/refund). If digital
              content we supply damages your device or other digital content
              because we failed to use reasonable care and skill, you have the
              right to require us to repair the damage or pay reasonable
              compensation.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            5A. Changes to These Terms or the Service
          </h2>
          <p>
            We may update these Terms, our Community Guidelines, or paid
            features from time to time for valid reasons (such as to reflect
            legal or regulatory changes, security improvements, or new
            functionality). For material changes that negatively affect you, we
            will give you at least <strong>30 days&apos; advance notice</strong>{' '}
            by email or in-app notification. If you do not agree to a material
            change, you may stop using Villa Social and cancel any paid
            subscription before the change takes effect, and receive a pro-rata
            refund of any unused prepaid fees.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            6. Disclaimers &amp; Limitation of Liability
          </h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>6.1 Free Features &amp; Neutral Host Status:</strong> To
              the fullest extent permitted by law, free features of Villa Social
              are provided on an &ldquo;as available&rdquo; basis without
              warranties of uninterrupted availability. Villa Social acts solely
              as a neutral technical host and intermediary for User Content
              posted by third parties, and does not author, verify, or endorse
              User Content (nor does moderation of content make us its author or
              publisher).
            </li>
            <li>
              <strong>6.2 What We Never Exclude:</strong> Nothing in these
              Terms excludes or limits our liability for: (a) death or personal
              injury caused by our negligence; (b) fraud or fraudulent
              misrepresentation; or (c) any other liability that cannot be
              excluded under the laws of England and Wales, including your
              non-excludable statutory rights under the Consumer Rights Act
              2015.
            </li>
            <li>
              <strong>6.3 If You Are a Consumer:</strong> Subject to Section
              6.2, we are responsible for loss or damage you suffer that is a{' '}
              <strong>foreseeable result</strong> of our breaking these Terms or
              failing to use reasonable care and skill. We are not responsible
              for any loss or damage that is not foreseeable, nor for any{' '}
              <strong>business losses</strong> (such as loss of profit, loss of
              business, or business interruption), as consumer accounts are
              provided for personal use only.
            </li>
            <li>
              <strong>6.4 If You Are a Business User:</strong> Subject to
              Section 6.2, we shall not be liable for any indirect or
              consequential loss, loss of profit, loss of revenue, loss of data,
              or business interruption, and our total aggregate liability to you
              in any 12-month period shall not exceed the greater of{' '}
              <strong>&pound;100</strong> or the total fees paid by you to Villa
              Social in the preceding 12 months.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-lg font-extrabold'>
            7. Governing Law, Complaints &amp; Dispute Resolution
          </h2>
          <ul className='list-disc space-y-2 pl-5'>
            <li>
              <strong>7.1 Complaints:</strong> If you have a complaint, please
              contact us first at{' '}
              <a
                href='mailto:complaints@villasocial.app'
                className='text-main-accent underline'
              >
                complaints@villasocial.app
              </a>{' '}
              so we can try to resolve it informally.
            </li>
            <li>
              <strong>7.2 Alternative Dispute Resolution (ADR):</strong> If we
              cannot resolve your complaint directly, Villa Social is not
              currently required to use a specific Alternative Dispute
              Resolution (ADR) scheme, but we will consider an approved ADR
              provider if both parties agree.
            </li>
            <li>
              <strong>7.3 Governing Law &amp; Jurisdiction:</strong> These Terms
              and any dispute or claim arising out of or in connection with them
              are governed by the laws of England and Wales. The courts of
              England and Wales shall have non-exclusive jurisdiction (and if
              you reside in Scotland or Northern Ireland, or are a consumer
              habitually resident in another jurisdiction with mandatory local
              consumer laws, nothing in these Terms affects your mandatory local
              consumer protections or non-waivable right to bring proceedings in
              your local courts).
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
