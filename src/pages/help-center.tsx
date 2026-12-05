import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { toast } from 'react-hot-toast';
import { MainLayout } from '@components/layout/main-layout';
import { MainContainer } from '@components/home/main-container';
import { MainHeader } from '@components/home/main-header';
import { SEO } from '@components/common/seo';
import { HeroIcon } from '@components/ui/hero-icon';
import { useAuth } from '@lib/context/auth-context';
import type { ReactElement, ReactNode } from 'react';
import type { IconName } from '@components/ui/hero-icon';

type HelpArticle = {
  id: string;
  categoryId: string;
  title: string;
  summary: string;
  readTime: string;
  steps: string[];
  tip?: string;
};

type HelpCategory = {
  id: string;
  name: string;
  description: string;
  icon: IconName;
};

type SupportTicket = {
  id: string;
  topic: string;
  subject: string;
  details: string;
  targetUrl?: string;
  contactEmail?: string;
  routedTo?: string;
  slaBadge?: string;
  createdAt: string;
  status: 'Open · Received';
};

const HELP_CATEGORIES: HelpCategory[] = [
  {
    id: 'getting-started',
    name: 'Getting Started & Your Profile',
    description: 'Create your account, choose your @handle, customise your profile, and explore feeds.',
    icon: 'SparklesIcon'
  },
  {
    id: 'posts-articles',
    name: 'Posting, Articles & Engaging',
    description: 'Create posts & replies, media specs, Reposts, Quotes, Bookmarks, and Search.',
    icon: 'DocumentTextIcon'
  },
  {
    id: 'reels-video',
    name: 'Reels & Video',
    description: 'Upload vertical videos, apply filters, trim clips, and attach audio.',
    icon: 'FilmIcon'
  },
  {
    id: 'messages-privacy',
    name: 'Encrypted DMs & Calls',
    description: 'AES-256-GCM messaging, Group Chats, reactions, and call controls.',
    icon: 'LockClosedIcon'
  },
  {
    id: 'circles-mod',
    name: 'Circles & Moderation',
    description: 'Create interest communities, set Circle Rules, and run Mod Queue.',
    icon: 'UserGroupIcon'
  },
  {
    id: 'privacy-safety',
    name: 'Privacy, Safety & Moderation',
    description: 'Public vs. Private profiles, Muted words, Blocking, DM filtering, and Reporting.',
    icon: 'ShieldExclamationIcon'
  },
  {
    id: 'security-settings',
    name: 'Account Security & Settings',
    description: 'Password resets, Two-Factor Authentication (2FA), active sessions, deactivation, and data exports.',
    icon: 'KeyIcon'
  },
  {
    id: 'rules-appeals',
    name: 'Rules, Enforcement & Appeals',
    description: 'Community Guidelines, enforcement notices, moderation appeals, UK CDPA 1988 copyright & trademarks.',
    icon: 'ScaleIcon'
  },
  {
    id: 'verification-subscriptions',
    name: 'Coloured Shields & Subscriptions',
    description: 'Yoti identity verification, customisable Coloured Shields, Villa+ billing & cancellations.',
    icon: 'ShieldCheckIcon'
  }
];

const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'create-account-handle',
    categoryId: 'getting-started',
    title: 'How to Create a Villa Social Account and Choose Your @handle',
    summary: 'Sign up in under two minutes, confirm 16+ eligibility, and pick a 3–20 character @handle.',
    readTime: '2 min read',
    steps: [
      'Go to villasocial.app and select Sign up (continue with Google or register with your email and password of at least 6 characters — 10+ characters with letters, numbers, and symbols recommended).',
      'Accept the Villa Safety Pledge and complete Onboarding Step 1 by entering your Display Name (up to 50 characters) and Date of Birth to confirm you meet our 16+ minimum age requirement.',
      'Choose your @handle (villasocial.app/user/yourname): 3 to 20 characters using only letters (A–Z), numbers (0–9), and underscores (_). Spaces, periods, and special symbols are not supported.',
      'Optionally verify your identity with Yoti and pick your initial topic interests to personalise your home timeline.'
    ],
    tip: 'You can change your @handle later in Settings > Account > Username, though your old handle will immediately become available for others to claim.'
  },
  {
    id: 'profile-photo-bio-header',
    categoryId: 'getting-started',
    title: 'Setting Up Your Profile Photo, Bio, and Header',
    summary: 'Update your avatar, 1500×500 header banner, 50-char Display Name, 160-char Bio, Website, and Location.',
    readTime: '2 min read',
    steps: [
      'Open Profile from the left navigation rail (or bottom bar on mobile) and select Edit profile.',
      'Upload a Profile Photo (recommended 400 × 400 px square, JPG/PNG/WebP) and Header Banner (recommended 1500 × 500 px, 3:1 aspect ratio).',
      'Update your Display Name (up to 50 characters; emojis supported) and Bio (up to 160 characters with clickable @mentions and #hashtags).',
      'Add an optional Website Link (up to 100 characters) and Location (up to 30 characters), then select Save.',
      'Parody & Automated Accounts: If you run a parody, fan, commentary, or automated bot account, clearly label it in both your Display Name and Bio per our Community Guidelines.'
    ],
    tip: 'You can message any member directly from their profile using the envelope Message button.'
  },
  {
    id: 'feeds-for-you-following',
    categoryId: 'getting-started',
    title: 'Understanding Your Feeds (For You vs. Following)',
    summary: 'Switch between the strictly chronological Following feed, the curated For You feed, and Fair Feed.',
    readTime: '2 min read',
    steps: [
      'The Following Feed shows posts and reposts exclusively from accounts you connect with, ordered strictly reverse-chronologically (newest at the top) with no injected recommendations.',
      'The For You Feed shows a curated mix of posts from accounts you follow alongside popular or relevant posts across Villa Social based on your interactions, active discussions, and topic preferences.',
      'Fair Feed & Tuning: Open Fair Feed on your Home header (or Ethical Algorithm in Settings) to adjust topic boosts/mutes, or tap the ••• menu on any post to hide or mute topics immediately.'
    ]
  },
  {
    id: 'find-connect-accounts',
    categoryId: 'getting-started',
    title: 'How to Find, Connect, and Disconnect with Other Accounts',
    summary: 'Discover creators via Search, Trends, and replies, and manage your Connected & Supporters list.',
    readTime: '2 min read',
    steps: [
      'Search by Name, @handle, or #hashtag from the Search bar or Trends/Explore tab, then switch to the People tab to browse matching accounts.',
      'Open replies on posts you enjoy to discover active commenters and creators in your interests.',
      'Click Connect on any profile or card: public profiles connect immediately, while private profiles remain requested until approved.',
      'To disconnect, visit their profile, hover or tap Connected, and confirm Disconnect — they are not notified when you disconnect.'
    ]
  },
  {
    id: 'display-themes',
    categoryId: 'getting-started',
    title: 'Changing Color Accents & Background Themes',
    summary: 'Switch between Default, Dim, and Lights out themes and pick your accent color.',
    readTime: '1 min read',
    steps: [
      'Click More in the sidebar (or tap your avatar on mobile) and choose Display, or open Settings > Display & Accessibility.',
      'Pick one of 6 Color accent swatches (teal, yellow, pink, purple, orange, green).',
      'Choose Default (Light), Dim, or Lights out (Dark) under Background, plus Font size, Reduce motion, and High contrast.',
      'Click Done — your choices save automatically for future sessions.'
    ]
  },
  {
    id: 'create-post-reply',
    categoryId: 'posts-articles',
    title: 'How to Create a Post, Reply, or Long-Form Article',
    summary: 'Write 280-character posts (up to 560+ with Villa+), attach media or polls, and reply.',
    readTime: '2 min read',
    steps: [
      'Select the Post composer at the top of Home (or the Post button in the navigation bar).',
      'Type your text (up to 280 characters on Villa Free, or longer posts with Villa+), optionally attach up to 4 images/GIFs, files up to 20 MB, or a Poll, and set your content rating if needed.',
      'Select Post to publish immediately — for multi-part ideas or long essays, open Articles to write with headings, quotes, and automatic Drafts saving.',
      'Replying: Tap the Reply (speech bubble) icon beneath any post, write your response, attach media if desired, and select Reply.'
    ]
  },
  {
    id: 'media-link-specs',
    categoryId: 'posts-articles',
    title: 'Supported Image, Video, File & Link Formats (Media Specs)',
    summary: 'Photo (JPG/PNG/WebP/GIF up to 4), video (MP4/MOV), 20 MB file limit, ALT text, and link previews.',
    readTime: '2 min read',
    steps: [
      'Images & GIFs: Upload JPG, PNG, WebP, or animated GIFs — up to 4 items per post (recommended 1080 × 1350 px 4:5 or 1200 × 675 px 16:9).',
      'Videos & Reels: Upload MP4 or MOV clips in Reels (recommended 1080 × 1920 px 9:16 or 1920 × 1080 px 16:9).',
      'File Attachments: Attach documents or media files up to 20 MB each on Villa Free (up to 50 MB on Villa+ and 250 MB on Villa Pro).',
      'Alt Text & Links: Add clear Alt text descriptions for screen readers (enable the ALT reminder in Settings > Display & Accessibility). URLs count toward your character limit and automatically generate link previews when supported.'
    ]
  },
  {
    id: 'repost-quote-like-bookmark',
    categoryId: 'posts-articles',
    title: 'How to Repost, Quote, Like, or Bookmark Content',
    summary: 'Use Like, Repost, Quote, and one-tap private Bookmarks beneath any post.',
    readTime: '2 min read',
    steps: [
      'Like (Heart Icon): Tap to show appreciation and signal your preferences to your For You feed. Your liked posts appear on your profile Likes tab.',
      'Repost (Arrows Icon > Repost): Shares someone else’s post directly to your Connected members’ timelines with credit to the original author.',
      'Quote Post (Arrows Icon > Quote): Embeds the original post inside a new post of your own so you can add commentary above it.',
      'Bookmark (Ribbon Icon): Saves a post privately in one tap to your personal Bookmarks shelf — Bookmarks are 100% private and can be removed anytime.'
    ],
    tip: 'If a user has a Private account, Repost and Quote options are restricted to protect their privacy.'
  },
  {
    id: 'hashtags-mentions-search',
    categoryId: 'posts-articles',
    title: 'Using Hashtags, @mentions, and Search Effectively',
    summary: 'Use 1–3 #hashtags, up to 5 @mentions per post, and filter Search by Posts or People.',
    readTime: '2 min read',
    steps: [
      'Hashtags (#): Type # followed immediately by a keyword with no spaces (e.g., #Photography or #Tech). Tapping any hashtag opens a live feed of matching public posts — stick to 1–3 relevant hashtags per post.',
      'Mentions (@): Type @ followed by a handle (e.g., @alex_uk). Villa Social caps posts at 5 @mentions per post to prevent tag-bombing.',
      'Tip: Starting a post with @username targets that conversation; put a word or period before @ (e.g., .@alex_uk) to share it broadly with everyone connected to you.',
      'Search: Enter keywords into Search and switch between the Posts tab and People tab to find matching updates or profiles.'
    ]
  },
  {
    id: 'publish-articles',
    categoryId: 'posts-articles',
    title: 'Writing & Publishing Long-Form Articles',
    summary: 'Use the 2-pane Articles workspace with automatic Drafts saving and timeline cards.',
    readTime: '3 min read',
    steps: [
      'Open Articles from the navigation menu and click Write Article.',
      'Add a headline, optional subtitle, topic tag, and cover image.',
      'Use the rich-text toolbar for Bold, Italic, H2 headings, Quotes, Lists, Links, and inline photos.',
      'Your work autosaves to Drafts every 800ms. Click Publish Article to publish and share an Article Card to the main timeline.'
    ],
    tip: 'Use the Search bar in the left sidebar to quickly filter both Drafts and Published articles.'
  },
  {
    id: 'bookmarks-shelf',
    categoryId: 'posts-articles',
    title: 'Saving & Managing Bookmarks',
    summary: 'Bookmark posts in one tap from the timeline or remove individual items anytime.',
    readTime: '1 min read',
    steps: [
      'Tap the Bookmark icon on any post card to save it to your personal Bookmarks shelf.',
      'Open Bookmarks from the navigation menu to view saved posts newest-first.',
      'Tap the filled Bookmark icon on any card to remove it individually, or use Clear bookmarks in the header.'
    ]
  },
  {
    id: 'video-reels',
    categoryId: 'reels-video',
    title: 'Creating & Publishing Reels',
    summary: 'Upload MP4 clips, trim duration, apply filters, and attach soundtracks.',
    readTime: '2 min read',
    steps: [
      'Open Reels from the sidebar to launch the 9:16 vertical video creator.',
      'Upload a video file, paste a video URL, or record from your camera.',
      'Optionally trim start/end times, apply a visual filter, or attach audio.',
      'Write a caption (with #hashtags or @mentions), Save Draft or click Publish to Reels.'
    ]
  },
  {
    id: 'encrypted-dms',
    categoryId: 'messages-privacy',
    title: 'How Encrypted Direct Messages & Group Chats work',
    summary: 'AES-256-GCM encryption, message requests, hover reactions, and file sharing.',
    readTime: '3 min read',
    steps: [
      'Open Messages and click New message to start a 1-on-1 DM or click Create a group for multi-person chats.',
      'Messages are encrypted client-side with AES-256-GCM before being stored.',
      'Hover over any message bubble to react with emojis, reply, forward, copy, pin, edit, or delete.',
      'Click the ... Conversation Details button in the header for Disappearing Messages, Mute, Block Screenshots, and Call controls.'
    ],
    tip: 'If your account is private, messages from people who do not follow you are routed to the Requests tab.'
  },
  {
    id: 'circles-rules-mod',
    categoryId: 'circles-mod',
    title: 'Setting Circle Rules & Using Mod Queue',
    summary: 'Run interest-based communities with Discord-style permissions, Slow Mode, and Auto-Mod.',
    readTime: '3 min read',
    steps: [
      'Open Circles to browse interest categories or click + New Circle to start your own community.',
      'Inside any Circle, use About & Rules to set numbered community rules.',
      'Open Settings to configure Public vs Private access, Who can post, Photo/Reply toggles, Slow Mode, and Blocked Words.',
      'Use Mod Queue to approve/decline join requests, review reported posts, mute/ban members, and inspect the Audit Log.'
    ]
  },
  {
    id: 'public-vs-private-profile',
    categoryId: 'privacy-safety',
    title: 'Switching Between a Public and Private Profile',
    summary: 'Control who sees your posts using Protect your posts (Private account) in Settings.',
    readTime: '2 min read',
    steps: [
      'Go to Settings > Privacy & Safety > Audience, tagging & DMs.',
      'Toggle Protect your posts (Private account) on or off — changes save immediately.',
      'When Private is on, only approved Connected accounts see your posts and media, and Reposting/Quoting is restricted. Accounts aged 16–17 start with Private defaults enabled.',
      'Your Display Name, @handle, Profile Photo, Header Banner, and Bio remain visible so people can find you and send a connection request.'
    ]
  },
  {
    id: 'mute-block-accounts',
    categoryId: 'privacy-safety',
    title: 'How to Mute or Block Another User',
    summary: 'Manage unwanted interactions silently with Muted words or block @handles anytime.',
    readTime: '2 min read',
    steps: [
      'Block an account: Visit their profile or go to Settings > Privacy & Safety > Muted words & blocked accounts, enter @username, and select Block. Blocked accounts are hidden from your feed and cannot interact with you.',
      'In Messages: Open Conversation Details (•••) in any DM thread to Mute notifications or Block the user.',
      'In Circles: Circle moderators can also Mute or Ban disruptive members from Circle Mod Queue.',
      'Review or undo your Muted words and Blocked accounts anytime in Settings > Privacy & Safety > Muted words & blocked accounts (click Unblock).'
    ]
  },
  {
    id: 'mentions-tags-replies',
    categoryId: 'privacy-safety',
    title: 'Controlling Who Can Tag, Mention, or Reply',
    summary: 'Restrict @mentions in Settings and manage Circle reply permissions and Slow Mode.',
    readTime: '2 min read',
    steps: [
      'Go to Settings > Privacy & Safety > Audience, tagging & DMs.',
      'Under Who can tag or mention you, choose Everyone, Following only, or Off.',
      'Inside Circles you manage, open Circle Settings to configure Who can post, Allow Replies, and Slow Mode cooldowns.',
      'You can also delete your own posts or report disruptive replies at any time via the ••• post menu.'
    ]
  },
  {
    id: 'dm-requests-muted-words',
    categoryId: 'privacy-safety',
    title: 'Filtering Direct Message (DM) Requests and Muted Words',
    summary: 'Choose who can DM you, review Requests, toggle Read Receipts, and mute keywords or #hashtags.',
    readTime: '2 min read',
    steps: [
      'Go to Settings > Privacy & Safety > Audience, tagging & DMs and set Allow direct messages from to Everyone, People you follow, or No one.',
      'Toggle Show read receipts in DMs off if you prefer not to share when you have read a message.',
      'Messages from people you are not connected with route to the Requests tab inside Messages so you can review them first.',
      'Muted Words: Under Settings > Privacy & Safety > Muted words & blocked accounts, add any word or #hashtag (not case-sensitive) and click Mute — click any chip to unmute it later.'
    ]
  },
  {
    id: 'report-spam-illegal-content',
    categoryId: 'privacy-safety',
    title: 'How to Report Spam, Harassment, or Illegal Content',
    summary: 'Report posts or DMs in-app, or use the Public Safety & Appeals Portal without logging in.',
    readTime: '2 min read',
    steps: [
      'In-App Reporting: Tap the ••• menu on any post, Circle post, or DM bubble and choose Report to flag spam, harassment, scams, or policy violations for Trust & Safety review.',
      'Public Reporting (No Account Required): Anyone anywhere—including non-users, parents, or legal representatives—can open Contact Support right here in the Help Centre and select Illegal or Harmful Content Report or Intimate Image Report (48h Expedited SLA), or email safety@villasocial.app.',
      'Moderation & Age Appeals: Select Submit Moderation Appeal in Help Centre (or email appeals@villasocial.app) for human review of any removal, suspension, or age-check decision.',
      'What Happens Next: Reports are confidential, non-consensual intimate image reports carry a 48-hour takedown SLA, and human moderators review escalated items in Trust & Safety.'
    ]
  },
  {
    id: 'reset-password-recovery',
    categoryId: 'security-settings',
    title: 'Resetting a Forgotten Password or Recovering Your Account',
    summary: 'Use Forgot password? on Sign in, update passwords in Settings > Security, or contact security@villasocial.app.',
    readTime: '2 min read',
    steps: [
      'Forgotten Password: On the villasocial.app Sign in screen, click Forgot password?, enter your account email address, and follow the reset link sent to your inbox (check spam/junk too).',
      'Signed-In Password Change: Go to Settings > Security > Authentication & password, enter your current password and new password (min 8 characters), and select Update password. (Accounts signed in with Google manage passwords via Google.)',
      'Lost Access or Suspected Compromise: Submit a request via Help Centre > Contact Support or email security@villasocial.app with your @handle and registration email.'
    ]
  },
  {
    id: 'two-factor-auth',
    categoryId: 'security-settings',
    title: 'Setting Up Two-Factor Authentication (2FA)',
    summary: 'Enable 2FA in Settings > Security and choose Authenticator app, SMS code, or Passkey.',
    readTime: '2 min read',
    steps: [
      'Go to Settings > Security > Two-factor authentication (2FA).',
      'Toggle Enable two-factor authentication on.',
      'Choose your verification method: Authenticator app, SMS code, or Passkey — your preference saves automatically.',
      'For extra protection, also keep Login alerts enabled under Login protection & sessions.'
    ]
  },
  {
    id: 'active-sessions-devices',
    categoryId: 'security-settings',
    title: 'Managing Active Login Sessions & Login Alerts',
    summary: 'Check your current session and sign out other browsers or devices in Settings > Security.',
    readTime: '1 min read',
    steps: [
      'Go to Settings > Security > Login protection & sessions.',
      'Review Current active session and toggle Login alerts or Require confirmation on sensitive changes.',
      'Click Sign out other sessions to remotely sign out any other browsers or devices logged into your account.',
      'If you spot suspicious activity, update your password immediately under Settings > Security (or email security@villasocial.app).'
    ]
  },
  {
    id: 'deactivate-delete-account',
    categoryId: 'security-settings',
    title: 'How to Deactivate or Request Account Deletion',
    summary: 'Queue deactivation in Settings > Account or submit a GDPR erasure request to privacy@villasocial.app.',
    readTime: '2 min read',
    steps: [
      'Download your data first if needed under Settings > Account > Account actions & data.',
      'Go to Settings > Account > Account actions & data and select Deactivate account.',
      'Click Yes, deactivate to confirm (this signs you out and queues deactivation) or Cancel to keep your account active.',
      'For permanent erasure under data protection law, submit a Privacy / Data Rights Request in Help Centre or email privacy@villasocial.app.'
    ]
  },
  {
    id: 'download-data-archive',
    categoryId: 'security-settings',
    title: 'Downloading an Archive of Your Villa Social Data',
    summary: 'Export your profile and preferences instantly as .json in Settings > Account, or request a full archive.',
    readTime: '2 min read',
    steps: [
      'Go to Settings > Account > Account actions & data.',
      'Select Download an archive of your data (.json).',
      'Your browser immediately downloads villa-social-<username>-data.json containing your export timestamp, profile details (id, username, name, bio, location, website, isPrivate), and saved preferences.',
      'Need a broader portable data copy under UK GDPR? Submit Privacy / Data Rights Request in Help Centre or email privacy@villasocial.app.'
    ]
  },
  {
    id: 'community-guidelines-overview',
    categoryId: 'rules-appeals',
    title: 'Villa Social Community Guidelines (Overview & /rules)',
    summary: 'Core rules on 16+ minimum age, zero-tolerance illegal content, under-18 protection, and authenticity.',
    readTime: '2 min read',
    steps: [
      'Read the full Community Guidelines anytime at villasocial.app/rules (linked in the footer below).',
      'Minimum Age (16+): You must be at least 16 years old; users aged 16–17 receive default high-privacy protections.',
      'Zero Tolerance for Illegal Content: Terrorism, CSEA, non-consensual intimate images (48-hour takedown SLA), fraud, and unlawful harassment are strictly prohibited.',
      'Authenticity & Parody: Misleading impersonation is prohibited; parody, commentary, and bot accounts must clearly label themselves.'
    ]
  },
  {
    id: 'enforcement-automated-filters',
    categoryId: 'rules-appeals',
    title: 'Why a Post Was Removed or Held by Safety Filters',
    summary: 'How automated scam/spam filters, 7-day probation limits, and human Trust & Safety review work.',
    readTime: '2 min read',
    steps: [
      'When content breaks our Community Guidelines or applicable law, we apply proportionate enforcement (post removal, visibility quarantine, or account suspension).',
      'Automated Safety Filters: Villa Social checks for spam waves, tag-bombing (5 @mention cap), lookalike Unicode names, and suspicious payment links, holding high-risk posts for human review.',
      'New Account Probation: New accounts start with temporary hourly posting limits until verified with Yoti in Settings > Privacy & Safety.',
      'If a post was held or removed in error, submit an appeal directly in Help Centre for human review.'
    ]
  },
  {
    id: 'appeal-moderation-decision',
    categoryId: 'rules-appeals',
    title: 'How to Appeal a Moderation or Age-Check Decision',
    summary: 'Challenge a content removal, suspension, or age assessment within 30 days — no login required.',
    readTime: '2 min read',
    steps: [
      'Open Help Centre (even if locked out or signed out) and click Submit Moderation Appeal above (or email appeals@villasocial.app).',
      'Enter your @handle, contact email, and any relevant post URL or decision details.',
      'Explain clearly why the post or account complies with our Community Guidelines (for example, satire, news reporting, context, or an incorrect age assessment).',
      'A human reviewer who was not involved in the original decision will re-evaluate your case, typically within 3 to 5 business days, and restore content/access if removed in error.'
    ]
  },
  {
    id: 'impersonation-copyright-trademarks',
    categoryId: 'rules-appeals',
    title: 'Impersonation, Copyright (UK CDPA 1988) & Trademarks',
    summary: 'Report impersonation or submit UK CDPA 1988 copyright/trademark takedowns and counter-notices.',
    readTime: '3 min read',
    steps: [
      'Impersonation: Report misleading profiles via the ••• menu or Help Centre > Contact Support with proof of identity (such as an official website link).',
      'Copyright Takedowns (UK CDPA 1988 / E-Commerce Regs 2002): Email copyright@villasocial.app (or select Copyright / Trade Mark Notice in Help Centre) with your contact details, identification of the original copyrighted work, the exact Villa Social URL(s), and a good-faith statement explaining why the use is unauthorised.',
      'Counter-Notices: If your post was removed in error or qualifies under lawful fair dealing (criticism, review, quotation, or parody under UK CDPA 1988), submit a counter-notice via Help Centre or copyright@villasocial.app within 14 days.',
      'Trademarks: Registered trademark owners can report unauthorised commercial use to trademarks@villasocial.app with their registration number, jurisdiction, and exact URL(s).'
    ]
  },
  {
    id: 'shields-and-verification',
    categoryId: 'verification-subscriptions',
    title: 'How Coloured Shields & Yoti Verification Work on Villa Social',
    summary: 'Verify your identity with Yoti in Settings and customise your Coloured Shield in Villa+ Premium.',
    readTime: '2 min read',
    steps: [
      'Yoti Identity Verification: Go to Settings > Privacy & Safety > Age-Check & Under-18 Protection to complete optional Yoti verification and unlock Trusted status immediately.',
      'Coloured Shields (Instead of Generic Badges): Villa+ and Villa Pro members can customise a Coloured Shield next to their name at /premium.',
      'Choose your shield colour (Amber, Teal, Purple, or Rose) and pick what sits in the middle (Star, Rose, Heart, Crown, Bolt, or Wave) — your preference saves automatically.',
      'Repeated violations of our Community Guidelines may result in Shield or verification privileges being revoked.'
    ]
  },
  {
    id: 'villa-plus-billing-cancellation',
    categoryId: 'verification-subscriptions',
    title: 'Managing Villa+ Memberships, Billing & Cancellations',
    summary: 'Compare Villa Free, Villa+, and Villa Pro, review 14-day cooling-off rights, or cancel anytime.',
    readTime: '2 min read',
    steps: [
      'Compare Plans: Open Villa+ Premium (/premium) to compare Villa Free (£0), Villa+ (£4.99/mo or £49/yr), and Villa Pro (£9.99/mo or £99/yr). K M Records Ltd is not VAT-registered, so no VAT is added.',
      'Before Checkout: Review the Pre-Contract Summary & Checkout box, tick the immediate-access & 14-day cooling-off acknowledgement, and click Subscribe and Pay.',
      '14-Day Cooling-Off Right: Eligible consumers can cancel within 14 days for a refund minus a pro-rata amount for days supplied.',
      'Cancel Anytime Online: Go to Settings > Account > Subscriptions and click Cancel subscription in one step (or email support@villasocial.app).'
    ]
  }
];

const QUICK_CHIPS = [
  'Encrypted DMs',
  'Circle Rules',
  'Articles',
  'Reels',
  'Bookmarks',
  'Display'
];

const TICKETS_STORAGE_KEY = 'villa_social_support_tickets_v1';

export default function HelpCenterPage(): JSX.Element {
  const { user } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [helpfulByArticle, setHelpfulByArticle] = useState<
    Record<string, 'yes' | 'no'>
  >({});

  // Contact Support / Reporting / Appeals Form
  const [showSupportForm, setShowSupportForm] = useState(false);
  const [ticketTopic, setTicketTopic] = useState('Account & Login');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketTargetUrl, setTicketTargetUrl] = useState('');
  const [ticketContactEmail, setTicketContactEmail] = useState('');
  const [ticketDetails, setTicketDetails] = useState('');
  const [intimateImageConsent, setIntimateImageConsent] = useState(false);
  const [sendingTicket, setSendingTicket] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const getChannelMeta = (
    topic: string
  ): { routedTo: string; slaBadge?: string } => {
    if (topic.includes('Intimate Image')) {
      return {
        routedTo: 'safety@villasocial.app',
        slaBadge: '48h Expedited SLA'
      };
    }
    if (topic.includes('Illegal or Harmful')) {
      return { routedTo: 'safety@villasocial.app', slaBadge: 'Priority Safety' };
    }
    if (topic.includes('Appeal')) {
      return {
        routedTo: 'appeals@villasocial.app',
        slaBadge: 'Human Review (OSA s.21)'
      };
    }
    if (topic.includes('Defamation')) {
      return {
        routedTo: 'legal@villasocial.app',
        slaBadge: '48h Defamation s.5'
      };
    }
    if (topic.includes('Copyright')) {
      return { routedTo: 'copyright@villasocial.app' };
    }
    if (topic.includes('Privacy')) {
      return { routedTo: 'privacy@villasocial.app' };
    }
    return { routedTo: 'support@villasocial.app' };
  };

  useEffect(() => {
    const qArticle =
      typeof router.query.article === 'string' ? router.query.article : '';
    if (qArticle && HELP_ARTICLES.some((a) => a.id === qArticle)) {
      setActiveArticleId(qArticle);
    }
  }, [router.query.article]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(TICKETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SupportTicket[];
        if (Array.isArray(parsed)) setTickets(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HELP_ARTICLES.filter((art) => {
      if (selectedCategoryId !== 'all' && art.categoryId !== selectedCategoryId)
        return false;
      if (!q) return true;
      const cat = HELP_CATEGORIES.find((c) => c.id === art.categoryId);
      return (
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.steps.some((s) => s.toLowerCase().includes(q)) ||
        Boolean(cat?.name.toLowerCase().includes(q)) ||
        Boolean(cat?.description.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategoryId]);

  const activeArticle = useMemo(
    () => HELP_ARTICLES.find((a) => a.id === activeArticleId) ?? null,
    [activeArticleId]
  );

  const activeCategory = useMemo(
    () =>
      activeArticle
        ? HELP_CATEGORIES.find((c) => c.id === activeArticle.categoryId) ?? null
        : null,
    [activeArticle]
  );

  const requiresLegalContact =
    ticketTopic.includes('Intimate Image') ||
    ticketTopic.includes('Defamation') ||
    ticketTopic.includes('Copyright') ||
    ticketTopic.includes('Privacy');

  const handleSubmitTicket = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketDetails.trim()) {
      toast.error('Please enter both a subject and details');
      return;
    }
    if (requiresLegalContact && !ticketContactEmail.trim()) {
      toast.error('Please provide your contact email for this notice/report');
      return;
    }
    if (ticketTopic.includes('Intimate Image') && !intimateImageConsent) {
      toast.error(
        'Please confirm the Online Safety Act s.20A good-faith declaration.'
      );
      return;
    }
    const { routedTo, slaBadge } = getChannelMeta(ticketTopic);
    const id = `VS-${Math.floor(1000 + Math.random() * 9000)}`;
    setSendingTicket(true);
    let emailed = false;
    try {
      const res = await fetch('/api/support/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: id,
          topic: ticketTopic,
          subject: ticketSubject.trim(),
          details: ticketDetails.trim(),
          targetUrl: ticketTargetUrl.trim() || undefined,
          contactEmail: ticketContactEmail.trim() || undefined,
          routedTo,
          slaBadge,
          username: user?.username ?? 'guest'
        })
      });
      const data = (await res.json()) as { ok?: boolean; emailed?: boolean };
      emailed = Boolean(data.ok && data.emailed);
    } catch {
      // fallback to local ticket record if offline
    } finally {
      setSendingTicket(false);
    }

    const created: SupportTicket = {
      id,
      topic: ticketTopic,
      subject: ticketSubject.trim(),
      details: ticketDetails.trim(),
      ...(ticketTargetUrl.trim() ? { targetUrl: ticketTargetUrl.trim() } : {}),
      ...(ticketContactEmail.trim()
        ? { contactEmail: ticketContactEmail.trim() }
        : {}),
      routedTo,
      ...(slaBadge ? { slaBadge } : {}),
      createdAt: 'Just now',
      status: 'Open · Received'
    };
    const next = [created, ...tickets];
    setTickets(next);
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setTicketSubject('');
    setTicketTargetUrl('');
    setTicketContactEmail('');
    setTicketDetails('');
    setIntimateImageConsent(false);
    setShowSupportForm(false);
    toast.success(
      emailed
        ? `Sent (${created.id}) → ${routedTo}`
        : `Request saved (${created.id}) → ${routedTo}`
    );
  };

  return (
    <MainContainer className='pb-24 md:pb-8'>
      <SEO title='Help Centre / Villa Social' />
      <MainHeader
        useMobileSidebar={Boolean(user)}
        title='Help Centre'
        className='flex items-center justify-between border-b border-light-border px-4 py-3 dark:border-dark-border'
      >
        <button
          type='button'
          onClick={() => setShowSupportForm((v) => !v)}
          className='rounded-full bg-main-accent px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-95'
        >
          {showSupportForm ? 'Close Support' : 'Contact Support'}
        </button>
      </MainHeader>

      {/* Warm Villa Social Hero Search Banner */}
      <section className='border-b border-light-border bg-gradient-to-br from-amber-500/10 via-main-background to-orange-500/5 px-5 py-6 dark:border-dark-border'>
        <span className='inline-flex items-center gap-1.5 rounded-full bg-main-accent/15 px-3 py-1 text-[11px] font-bold text-main-accent'>
          <HeroIcon className='h-3.5 w-3.5' iconName='QuestionMarkCircleIcon' />
          Villa Social Support
        </span>
        <h2 className='mt-2.5 text-2xl font-extrabold text-light-primary dark:text-dark-primary'>
          How can we help{user?.name ? `, ${user.name}` : ''}?
        </h2>
        <p className='mt-1 text-xs text-light-secondary dark:text-dark-secondary'>
          Search step-by-step guides, explore topics, or send a request to the
          Villa team.
        </p>

        <div className='mt-4 flex items-center gap-2 rounded-full border border-light-border bg-main-sidebar-background px-3.5 py-2 shadow-xs focus-within:border-main-accent dark:border-dark-border'>
          <HeroIcon
            className='h-4 w-4 text-light-secondary'
            iconName='MagnifyingGlassIcon'
          />
          <input
            type='search'
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setActiveArticleId(null);
            }}
            placeholder='Search guides (e.g. encrypted, circles, reels, profile)...'
            className='w-full bg-transparent text-sm outline-none'
          />
        </div>

        <div className='mt-3 flex flex-wrap gap-1.5'>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type='button'
              onClick={() => {
                setSearchQuery(chip);
                setSelectedCategoryId('all');
                setActiveArticleId(null);
              }}
              className='rounded-full border border-light-border bg-main-sidebar-background px-2.5 py-1 text-[11px] font-semibold text-light-secondary hover:border-main-accent hover:text-main-accent dark:border-dark-border dark:text-dark-secondary'
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Public UK Safety, Appeals & Legal Notice Quick Intake */}
        <div className='mt-4 flex flex-wrap items-center gap-2 border-t border-light-border/70 pt-3 text-[11px] dark:border-dark-border/70'>
          <span className='font-bold text-light-primary dark:text-dark-primary'>
            Safety, Appeals &amp; Legal Intake:
          </span>
          <button
            type='button'
            onClick={() => {
              setTicketTopic('Intimate Image Report — 48h Expedited Takedown');
              setShowSupportForm(true);
            }}
            className='rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 font-bold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400'
          >
            Report Illegal / Intimate Image (48h)
          </button>
          <button
            type='button'
            onClick={() => {
              setTicketTopic('Moderation / Age-Check Appeal');
              setShowSupportForm(true);
            }}
            className='rounded-full border border-light-border bg-main-sidebar-background px-2.5 py-1 font-bold hover:border-main-accent hover:text-main-accent dark:border-dark-border'
          >
            Submit Moderation Appeal
          </button>
          <button
            type='button'
            onClick={() => {
              setTicketTopic('Defamation s.5 Notice of Complaint');
              setShowSupportForm(true);
            }}
            className='rounded-full border border-light-border bg-main-sidebar-background px-2.5 py-1 font-bold hover:border-main-accent hover:text-main-accent dark:border-dark-border'
          >
            Defamation / IP Notice
          </button>
        </div>
      </section>

      {/* Contact Support Form */}
      {showSupportForm && (
        <form
          onSubmit={handleSubmitTicket}
          className='flex flex-col gap-3 border-b border-light-border bg-main-background/60 p-5 dark:border-dark-border'
        >
          <div className='flex items-center justify-between'>
            <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
              Submit a Support Request
            </h3>
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              @{user?.username ?? 'guest'}
            </span>
          </div>
          <div className='grid gap-2 sm:grid-cols-2'>
            <select
              aria-label='Support topic'
              value={ticketTopic}
              onChange={(e) => setTicketTopic(e.target.value)}
              className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs font-semibold outline-none focus:border-main-accent dark:border-dark-border'
            >
              <option>Account &amp; Login</option>
              <option>Illegal or Harmful Content Report (OSA 2023)</option>
              <option>Intimate Image Report — 48h Expedited Takedown</option>
              <option>Moderation / Age-Check Appeal</option>
              <option>Defamation s.5 Notice of Complaint</option>
              <option>Copyright / Trade Mark Notice</option>
              <option>Privacy / Data Rights Request</option>
              <option>Encrypted DMs &amp; Privacy</option>
              <option>Circles &amp; Moderation</option>
              <option>Villa+ Subscription</option>
              <option>Bug Report / Feature Request</option>
            </select>
            <input
              type='text'
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder='Short summary of your issue...'
              className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>
          <div className='grid gap-2 sm:grid-cols-2'>
            <input
              type='text'
              value={ticketTargetUrl}
              onChange={(e) => setTicketTargetUrl(e.target.value)}
              placeholder='Post URL or @handle (optional, required for takedown notices)'
              className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
            <input
              type='email'
              value={ticketContactEmail}
              onChange={(e) => setTicketContactEmail(e.target.value)}
              placeholder={
                requiresLegalContact
                  ? 'Your contact email (required for legal/safety notices)'
                  : 'Your contact email (optional for guests)'
              }
              className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
            />
          </div>
          {ticketTopic.includes('Intimate Image') && (
            <label className='flex cursor-pointer items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 text-[11px] leading-relaxed'>
              <input
                type='checkbox'
                checked={intimateImageConsent}
                onChange={(e) => setIntimateImageConsent(e.target.checked)}
                className='mt-0.5 h-3.5 w-3.5 shrink-0 accent-main-accent'
              />
              <span>
                I confirm that the reported content is an intimate image, that I
                am the subject (or authorised to act on their behalf), and that
                this report is made in good faith and is true to the best of my
                knowledge (Online Safety Act 2023 s.20A).
              </span>
            </label>
          )}
          <p className='text-[11px] text-light-secondary dark:text-dark-secondary'>
            Routed to:{' '}
            <strong className='text-main-accent'>
              {getChannelMeta(ticketTopic).routedTo}
            </strong>
            {getChannelMeta(ticketTopic).slaBadge && (
              <span className='ml-2 rounded-full bg-main-accent/15 px-2 py-0.5 font-bold text-main-accent'>
                {getChannelMeta(ticketTopic).slaBadge}
              </span>
            )}
          </p>
          <textarea
            rows={3}
            value={ticketDetails}
            onChange={(e) => setTicketDetails(e.target.value)}
            placeholder='Describe what happened or what you need help with...'
            className='rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs outline-none focus:border-main-accent dark:border-dark-border'
          />
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              onClick={() => setShowSupportForm(false)}
              className='rounded-full border border-light-border px-4 py-1.5 text-xs font-bold dark:border-dark-border'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={sendingTicket}
              className='rounded-full bg-main-accent px-4 py-1.5 text-xs font-bold text-white disabled:opacity-60'
            >
              {sendingTicket ? 'Sending...' : 'Submit Request'}
            </button>
          </div>
        </form>
      )}

      {/* Main Content: Guide Reader OR Categories + Articles Grid */}
      {activeArticle ? (
        <article className='space-y-4 p-5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <button
              type='button'
              onClick={() => setActiveArticleId(null)}
              className='inline-flex items-center gap-1 rounded-full border border-light-border px-3 py-1 text-xs font-bold hover:border-main-accent dark:border-dark-border'
            >
              <HeroIcon className='h-3.5 w-3.5' iconName='ArrowLeftIcon' />
              All Help Guides
            </button>
            <span className='text-xs text-light-secondary dark:text-dark-secondary'>
              {activeCategory?.name} · {activeArticle.readTime}
            </span>
          </div>

          <div className='rounded-2xl border border-light-border bg-main-background/60 p-5 dark:border-dark-border'>
            <h3 className='text-xl font-extrabold text-light-primary dark:text-dark-primary'>
              {activeArticle.title}
            </h3>
            <p className='mt-1.5 text-sm text-light-secondary dark:text-dark-secondary'>
              {activeArticle.summary}
            </p>

            <ol className='mt-4 space-y-2.5 text-sm text-light-primary dark:text-dark-primary'>
              {activeArticle.steps.map((step, i) => (
                <li
                  key={`${activeArticle.id}-step-${i}`}
                  className='flex gap-3 rounded-xl border border-light-border bg-main-sidebar-background p-3 dark:border-dark-border'
                >
                  <span className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-main-accent/15 text-xs font-extrabold text-main-accent'>
                    {i + 1}
                  </span>
                  <span className='leading-relaxed'>{step}</span>
                </li>
              ))}
            </ol>

            {activeArticle.tip && (
              <div className='mt-4 rounded-xl border border-main-accent/30 bg-main-accent/10 p-3 text-xs text-light-primary dark:text-dark-primary'>
                <strong className='text-main-accent'>Tip: </strong>
                {activeArticle.tip}
              </div>
            )}

            <div className='mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-light-border pt-4 text-xs dark:border-dark-border'>
              <span className='font-semibold text-light-secondary dark:text-dark-secondary'>
                Was this guide helpful?
              </span>
              <div className='flex gap-2'>
                {(['yes', 'no'] as const).map((vote) => (
                  <button
                    key={vote}
                    type='button'
                    onClick={() => {
                      setHelpfulByArticle((prev) => ({
                        ...prev,
                        [activeArticle.id]: vote
                      }));
                      toast.success('Thanks for your feedback!');
                    }}
                    className={`rounded-full border px-3.5 py-1 font-bold capitalize ${
                      helpfulByArticle[activeArticle.id] === vote
                        ? 'border-main-accent bg-main-accent/15 text-main-accent'
                        : 'border-light-border hover:border-main-accent dark:border-dark-border'
                    }`}
                  >
                    {vote === 'yes' ? 'Yes, helpful' : 'Not really'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </article>
      ) : (
        <div className='space-y-5 p-4'>
          {/* Category Filter Cards */}
          <div>
            <div className='mb-2.5 flex items-center justify-between'>
              <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                Browse by Topic
              </h3>
              {selectedCategoryId !== 'all' && (
                <button
                  type='button'
                  onClick={() => setSelectedCategoryId('all')}
                  className='text-xs font-bold text-main-accent hover:underline'
                >
                  Show all topics
                </button>
              )}
            </div>
            <div className='grid gap-2.5 sm:grid-cols-2'>
              {HELP_CATEGORIES.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                const count = HELP_ARTICLES.filter(
                  (a) => a.categoryId === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type='button'
                    onClick={() =>
                      setSelectedCategoryId(isSelected ? 'all' : cat.id)
                    }
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-main-accent bg-main-accent/10 shadow-sm'
                        : 'border-light-border bg-main-background/50 hover:border-main-accent/60 dark:border-dark-border'
                    }`}
                  >
                    <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-main-accent/15 text-main-accent'>
                      <HeroIcon className='h-5 w-5' iconName={cat.icon} />
                    </span>
                    <div className='min-w-0'>
                      <p className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                        {cat.name}
                      </p>
                      <p className='mt-0.5 line-clamp-2 text-xs text-light-secondary dark:text-dark-secondary'>
                        {cat.description}
                      </p>
                      <span className='mt-1.5 inline-block text-[11px] font-bold text-main-accent'>
                        {count} {count === 1 ? 'guide' : 'guides'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matching Help Guides */}
          <div>
            <h3 className='mb-2.5 text-sm font-extrabold text-light-primary dark:text-dark-primary'>
              {searchQuery.trim()
                ? `Search Results (${filteredArticles.length})`
                : selectedCategoryId === 'all'
                ? `Popular Guides (${filteredArticles.length})`
                : `Guides (${filteredArticles.length})`}
            </h3>
            {filteredArticles.length === 0 ? (
              <div className='rounded-2xl border border-light-border p-6 text-center text-xs text-light-secondary dark:border-dark-border'>
                No guides matched &ldquo;{searchQuery}&rdquo;. Try another
                keyword or contact support above.
              </div>
            ) : (
              <div className='space-y-2'>
                {filteredArticles.map((art) => (
                  <button
                    key={art.id}
                    type='button'
                    onClick={() => setActiveArticleId(art.id)}
                    className='flex w-full items-center justify-between gap-3 rounded-2xl border border-light-border bg-main-background/50 p-3.5 text-left transition-colors hover:border-main-accent dark:border-dark-border'
                  >
                    <div className='min-w-0'>
                      <p className='text-sm font-bold text-light-primary dark:text-dark-primary'>
                        {art.title}
                      </p>
                      <p className='mt-0.5 line-clamp-1 text-xs text-light-secondary dark:text-dark-secondary'>
                        {art.summary}
                      </p>
                    </div>
                    <span className='shrink-0 text-xs font-bold text-main-accent'>
                      Read →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Support Tickets */}
          {tickets.length > 0 && (
            <div className='rounded-2xl border border-light-border bg-main-background/60 p-4 dark:border-dark-border'>
              <h3 className='text-sm font-extrabold text-light-primary dark:text-dark-primary'>
                Your Support Requests ({tickets.length})
              </h3>
              <div className='mt-2.5 space-y-2'>
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className='flex items-center justify-between gap-2 rounded-xl border border-light-border bg-main-sidebar-background px-3 py-2 text-xs dark:border-dark-border'
                  >
                    <div className='min-w-0'>
                      <p className='truncate font-bold'>
                        {t.id} · {t.subject}
                      </p>
                      <p className='text-[11px] text-light-secondary'>
                        {t.topic} · {t.createdAt}
                      </p>
                    </div>
                    <span className='shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400'>
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Policy & Legal Quick Links */}
          <div className='flex flex-wrap items-center justify-between gap-2 border-t border-light-border pt-4 text-xs text-light-secondary dark:border-dark-border dark:text-dark-secondary'>
            <span>Villa Social Policies &amp; Legal</span>
            <div className='flex flex-wrap gap-3 font-semibold'>
              <Link href='/terms'>
                <a className='hover:text-main-accent hover:underline'>Terms</a>
              </Link>
              <Link href='/privacy'>
                <a className='hover:text-main-accent hover:underline'>
                  Privacy
                </a>
              </Link>
              <Link href='/cookies'>
                <a className='hover:text-main-accent hover:underline'>
                  Cookies
                </a>
              </Link>
              <Link href='/accessibility'>
                <a className='hover:text-main-accent hover:underline'>
                  Accessibility
                </a>
              </Link>
              <Link href='/rules'>
                <a className='hover:text-main-accent hover:underline'>Rules</a>
              </Link>
              <Link href='/law-enforcement'>
                <a className='hover:text-main-accent hover:underline'>
                  Law Enforcement
                </a>
              </Link>
              <Link href='/transparency'>
                <a className='hover:text-main-accent hover:underline'>
                  Transparency
                </a>
              </Link>
              <Link href='/status'>
                <a className='hover:text-main-accent hover:underline'>Status</a>
              </Link>
            </div>
          </div>
        </div>
      )}
    </MainContainer>
  );
}

function HelpCenterLayout({ children }: { children: ReactNode }): JSX.Element {
  const { user } = useAuth();
  if (user) return <MainLayout>{children}</MainLayout>;
  return (
    <div className='mx-auto min-h-screen max-w-3xl px-4 py-6'>
      <div className='mb-4 flex items-center justify-between text-xs'>
        <Link href='/'>
          <a className='font-bold text-main-accent hover:underline'>
            &larr; Back to Villa Social
          </a>
        </Link>
        <span className='text-light-secondary dark:text-dark-secondary'>
          Public Safety &amp; Appeals Portal
        </span>
      </div>
      {children}
    </div>
  );
}

HelpCenterPage.getLayout = (page: ReactElement): ReactNode => (
  <HelpCenterLayout>{page}</HelpCenterLayout>
);
