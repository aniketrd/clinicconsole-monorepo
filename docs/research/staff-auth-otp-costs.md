# Staff sign-in: email vs mobile OTP, 2FA, and what each channel costs

Last checked: 2026-11-23

Question: should Clinic Console staff (owners, admins, doctors, reception) sign in with email or with a mobile OTP, how should 2FA work, and what does each channel cost in India? Today staff use email and password through Supabase Auth, with no custom SMTP, no SMS provider and no 2FA.

Every price below comes from the provider's own page on the date above. Prices are **before 18% GST** unless the row says otherwise. Where a provider doesn't publish a price, the table says so. USD figures are converted at an **assumed ₹88 = US$1** (an assumption, not a quoted rate).

## Short answer

- **Cheapest and simplest: email OTP (or keep email + password) through a custom SMTP provider.** Costs are close to zero at our scale (under ₹600 a month even at 1,000 hospitals on Amazon SES). It needs a domain with SPF, DKIM and DMARC, and nothing from the telecom regulator. Custom SMTP is required anyway: the built-in sender only delivers to project team members, at 2 emails an hour.
- **Mobile OTP by SMS** is what Indian staff expect, but it needs DLT registration with a telecom operator (about ₹5,000 + GST for the entity, plus a sender ID and an approved template) before a single SMS goes out. After that an Indian provider such as MSG91 costs about ₹0.19 to ₹0.25 per OTP. Twilio is roughly 20 to 40 times more expensive for India.
- **WhatsApp authentication OTP** has the lowest per-message rate (Meta's India authentication rate is ₹0.115 from 1 October 2026), but it needs a verified Meta business, works only for users who have WhatsApp, and Supabase supports it natively only through Twilio. Anything else needs the Send SMS hook.
- **2FA:** TOTP (authenticator app) MFA is free in Supabase. Phone MFA is a paid Supabase add-on (US$75 a month for the first project, about ₹6,600) on top of the SMS cost, and Supabase warns it is open to SIM-swap attacks. On shared reception phones neither works well per person, so this choice is a product decision. See [Considerations](#considerations-for-clinic-console).

## 1. What Supabase Auth supports

### Phone OTP sign-in

| Topic | What the docs say | Source |
|---|---|---|
| Built-in SMS providers | "MessageBird, Twilio, Vonage, and TextLocal (community-supported)". Twilio Verify is also a listed provider. | [Phone login](https://supabase.com/docs/guides/auth/phone-login) |
| WhatsApp | "At this time, `WhatsApp` is only supported as a channel for the Twilio and Twilio Verify Providers." | [Phone login](https://supabase.com/docs/guides/auth/phone-login) |
| Indian providers (MSG91, Gupshup, Fast2SMS…) | Not built in. Use the **Send SMS hook**, which "replaces Supabase's built-in SMS sending". The hook receives `user.phone` and `sms.otp`. The docs list "regional SMS provider", "alternate messaging channels such as WhatsApp" and provider fallback as uses. An empty 200 response counts as success. | [Send SMS hook](https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook) |
| Resend limit | "By default, a user can only request an OTP once every 60 seconds." | [Phone login](https://supabase.com/docs/guides/auth/phone-login) |
| Cost control | "To keep SMS sending costs under control, make sure you adjust your project's rate limits and configure CAPTCHA." | [Phone login](https://supabase.com/docs/guides/auth/phone-login) |

### Email OTP and custom SMTP

| Topic | What the docs say | Source |
|---|---|---|
| Built-in sender | Refuses addresses "not part of the project's team". Rate is "2 messages per hour" and "can change without notice". Best-effort, no SLA. | [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) |
| Custom SMTP | Needed for production email sign-in, OTP, magic links and invites. Providers listed: Resend, AWS SES, Postmark, Twilio SendGrid, ZeptoMail, Brevo. Once enabled, "a low rate-limit of 30 messages per hour is imposed" (adjustable). | [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) |
| Email OTP | Same API as magic link; it "sends a Magic Link by default". To send a 6-digit code, add `{{ .Token }}` to the Magic Link template and call `verifyOtp` with `type: 'email'`. Codes expire after 1 hour by default (configurable). One request per 60 seconds per user. | [Passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless) |
| Send Email hook | Alternative to SMTP: with the hook enabled, "Auth Hook handles email sending (SMTP not used)". Gets `email_data.token`, `token_hash`, `email_action_type`. Examples use Resend and Postmark. | [Send Email hook](https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook) |

### MFA (2FA)

| Topic | What the docs say | Source |
|---|---|---|
| TOTP | "TOTP MFA API is free to use and is enabled on all Supabase projects by default." | [TOTP MFA](https://supabase.com/docs/guides/auth/auth-mfa/totp) |
| Phone MFA price | Advanced MFA Phone add-on: "$0.1027 per hour ($75 per month) for the first project", then "$0.0137 per hour ($10 per month)" per extra project. Listed for Pro and Team. Enterprise is custom. Not on Free. | [Phone MFA](https://supabase.com/docs/guides/auth/auth-mfa/phone), [Pricing](https://supabase.com/pricing) |
| SMS charges for phone MFA | Not included: "Additional charges apply for each SMS or WhatsApp message sent." Not covered by the Spend Cap. | [Manage Advanced MFA Phone usage](https://supabase.com/docs/guides/platform/manage-your-usage/advanced-mfa-phone) |
| Phone MFA and the SMS hook | "The phone messaging configuration for MFA is shared with phone auth sign-in". The Send SMS hook can be used "if you need to use an MFA (Phone) messaging provider different from what is supported natively". | [Phone MFA](https://supabase.com/docs/guides/auth/auth-mfa/phone) |
| Phone MFA risks | "Phone MFA is vulnerable to SIM swap attacks." Codes are valid up to 5 minutes. Use at least 6 digits. | [Phone MFA](https://supabase.com/docs/guides/auth/auth-mfa/phone) |
| Assurance levels | `aal1`: identity checked with a normal sign-in (password, magic link, OTP, social). `aal2`: also checked with at least one second factor. Read from the JWT `aal` claim. Enforce with an `as restrictive` RLS policy (all users, new users only, or opted-in users only). | [MFA overview](https://supabase.com/docs/guides/auth/auth-mfa) |

### Rate limits (defaults)

Source: [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits).

| Limit | Scope | Default | Configurable |
|---|---|---|---|
| Emails sent | Project | 2/hour (built-in sender) | Only with custom SMTP or the Send Email hook |
| OTP and magic link requests | Per user | 1 per 60 s | Yes |
| SMS sent | Project | 30/hour | Yes |
| Verify (`/auth/v1/verify`) | IP | 30 per 5 min | Yes |
| Token endpoint (password, refresh, PKCE) | IP | 150 per 5 min | Yes |
| Sign-ups and sign-ins | IP | 30 per 5 min | Yes |
| MFA challenge and verify | IP | 15/min | No |

The 30 SMS per hour project limit is a hard ceiling to raise before launch. Every hospital's morning sign-ins share it.

**CAPTCHA:** Supabase supports hCaptcha and Cloudflare Turnstile on "sign-in, sign-up, and password reset forms", passed as `options.captchaToken` ([CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha)). The docs don't use the phrase "SMS pumping". Their guidance is rate limits plus CAPTCHA. A web CAPTCHA widget in a React Native app needs a WebView. That is not checked here.

### Supabase plan costs that touch auth

From [supabase.com/pricing](https://supabase.com/pricing): Free US$0 (50,000 MAU), Pro from US$25/month (100,000 MAU included, then US$0.00325 per MAU), Team from US$599/month. Even 1,000 hospitals × 10 staff = 10,000 MAU, far below the included amount, so **MAU cost is zero** for any option here. The only auth add-on cost is phone MFA (above).

## 2. India SMS OTP: DLT rules and prices

### What DLT requires

India's commercial SMS rules come from TRAI's Telecom Commercial Communications Customer Preference Regulations, 2018 (TCCCPR), enforced by operators on DLT (blockchain) portals.

- **OTP is "transactional".** The February 2025 amendment defines a Transactional Message as one sent "in response to Customer initiated transaction within thirty minutes … such as OTP from banks, non-bank-entities like e-commerce, apps login etc." and says it "does not require Explicit Consent". ([TRAI TCCCPR Amendment Regulations 2025, 12 Feb 2025](https://www.trai.gov.in/sites/default/files/2025-02/Regulation_12022025.pdf))
- **Three registrations, in order:** (1) Principal Entity (the business), (2) Header, the sender ID, up to 11 alphanumeric characters, (3) Content template for each message. Operators now add a suffix to the header showing the type: "-P", "-S", "-T", "-G" (promotional, service, transactional, government). (Same regulation)
- **Template rules (Feb 2025):** at least 30% of each template must be fixed text. One template can't be linked to more than one header. Templates unused for 90 days are deactivated. URLs, APKs, OTT links and callback numbers must come from the sender's whitelist, with an undertaking that they are safe. (Same regulation)
- **URL whitelisting** has been enforced since 1 October 2024, under TRAI's direction of 20 August 2024. ([TRAI press release 80/2024](https://www.trai.gov.in/sites/default/files/2024-11/PR_No.80of2024.pdf))
- **Variable tagging (newest, 18 Nov 2025 direction):** every variable in every template must be pre-tagged (`#numeric#`, `#url#`, `#urlott#`, `#cbn#`, `#email#`, `#alphanumeric#`). New templates must comply from 10 days after the direction. Existing ones get 60 days after scrubbing starts. After a 60-day "logger mode", any message that fails tag validation "shall be rejected outright and not delivered". For us, the OTP variable should be tagged `#numeric#`. ([TRAI Direction, 18 Nov 2025](https://trai.gov.in/sites/default/files/2025-11/Directions_18112025_0.PDF))

### DLT registration cost and time

| Operator portal | Entity fee | Validity | Approval time | Source |
|---|---|---|---|---|
| BSNL | "INR 5,000/- (one-time, non-refundable)"; GST not stated | FAQ also says PE registration "valid for 1 year" with a 30-day grace period (the FAQ contradicts itself) | Entity within 72 h of fee; header and template validated "within 60 mins" | [BSNL DLT FAQ](https://www.ucc-bsnl.co.in/faq/) |
| Airtel | INR 5,000 + tax (₹5,900 with GST), certificate for 5 years, per Airtel's FAQ PDF dated 04-02-2020 | 5 years (as of 2020) | Not stated | [Airtel FAQ PDF](https://www.airtel.in/business/commercial-communication/assets/documents/Help_Modules/FAQs-%20Enterprise-Telemarketers%20who%20want%20to%20send%20commercial%20communication%20-%2004-02-2020.pdf), [Airtel document checklist](https://www.airtel.in/business/commercial-communication/assets/documents/Document%20Checklist.pdf) |
| Jio (TrueConnect), Vi (Vilpower) | Not readable: the portals are JavaScript-only and didn't load | — | — | [trueconnect.jio.com](https://trueconnect.jio.com/) |

You register on **one** portal, and the entity ID works across operators. Headers and templates carry no separate fee on the BSNL FAQ. Documents (Airtel list): entity registration proof, PAN, GST certificate or GST declaration, signatory ID, address proof, authorisation letter. Fast2SMS (a reseller, not an operator) states operator entity registration as "₹5,900 per year including GST" ([Fast2SMS pricing](https://www.fast2sms.com/pricing)). Operator sources disagree on one-time vs yearly, so **budget ₹5,900 per year** to be safe.

Realistic timeline: entity in 1 to 3 working days, header and template the same day. Twilio adds about 10 business days for its own sender ID setup ([Twilio India guidelines](https://www.twilio.com/en-us/guidelines/in/sms)).

### Per-SMS OTP prices (India to India)

| Provider | Price per SMS (excl. GST) | Notes | Source |
|---|---|---|---|
| MSG91 (OTP product) | ₹0.25 (5,000 pack), ₹0.22 (15,000), ₹0.20 (27,000), ₹0.19 (53,685 to 4,02,632), ₹0.18 (8,55,556) | "+18% GST". Prepaid packs. | [msg91.com/in/pricing/otp](https://msg91.com/in/pricing/otp) |
| MSG91 (SMS product) | ₹0.25 down to ₹0.16 | "get up to ₹0.13 per SMS" by talking to sales | [msg91.com/in/pricing/sms](https://msg91.com/in/pricing/sms) |
| Fast2SMS | ₹0.25 (recharge ₹100 to 3,999) down to ₹0.11 (₹6 lakh+) | "No separate OTP tariff". "18% GST is added". Per-SMS rate validity 6 to 24 months. | [fast2sms.com/pricing](https://www.fast2sms.com/pricing) |
| 2Factor.in | Not confirmed: the pricing page returned HTTP 403 | Search snippets of its own pages show ₹0.12 to ₹0.25, charged only when delivered within 15 s. Not verified first-hand. | [2factor.in/v3/bulk-sms-pricing](https://2factor.in/v3/bulk-sms-pricing) |
| Twilio Programmable SMS | **US$0.0832** per segment (≈ ₹7.32) | Plus US$0.001 per failed message. Domestic route needs your own DLT entity and sender ID. The international route needs no DLT but sends from random short codes. | [Twilio India SMS pricing](https://www.twilio.com/en-us/sms/pricing/in), [Twilio India guidelines](https://www.twilio.com/en-us/guidelines/in/sms) |
| Twilio Verify | US$0.05 per **successful** verification + channel fee (SMS at the rate above) | SMS attempts are always billed. Twilio says Verify "will automatically take care of all applicable registrations" for OTP senders. | [Twilio Verify pricing](https://www.twilio.com/en-us/verify/pricing), [Twilio error 30018](https://www.twilio.com/docs/api/errors/30018) |
| Gupshup | Not published | Pricing page shows "₹0/month platform fee" pay-as-you-go and "+18% GST", with a rate card behind a link | [gupshup.ai/pricing](https://www.gupshup.ai/pricing) |
| Exotel | Not published | "Talk to an expert" | [exotel.com/pricing](https://exotel.com/pricing/) |
| Kaleyra | Not published | The pricing URL now redirects to Tata Communications CPaaS, with no rates | [kaleyra.com/pricing](https://www.kaleyra.com/pricing/) |

## 3. WhatsApp authentication OTP

### Meta's pricing model

- Since 1 July 2025, Meta charges **per delivered message**, by category (marketing, utility, authentication, service) and by the recipient's country code. ([WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing))
- **India rates effective 1 October 2026** (Meta's own rate card, read from the INR and USD files linked on the pricing page):

| Category | INR | USD |
|---|---|---|
| Authentication | **₹0.115** | US$0.0014 |
| Authentication-international | ₹2.4971 | US$0.0304 |
| Utility | ₹0.115 | US$0.0014 |
| Marketing | ₹0.8631 | US$0.0118 |

- **Volume tiers:** the India authentication list rate applies for the first 750,000 messages a month (from Meta's INR volume-tier file). We will never reach the discount tiers.
- **Authentication-international does not apply to us.** It applies only when the business is based in a different country from the user, and the business must be eligible (over 750K messages in 30 days). Caveat: if the "primary business location status is not verified", messages may be billed at the international rate. ([Authentication-international rates](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/authentication-international-rates/))
- **INR billing:** eligible India-based accounts must move to INR by 31 December 2026, or Meta stops delivering from 1 January 2027. ([WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing)) GST treatment of Meta's INR invoices is not stated on the page.

### Requirements and template rules

- **Template:** the text is fixed: "<VERIFICATION_CODE> is your verification code.", with an optional security disclaimer and an optional expiry footer (1 to 90 minutes). One button: **copy code**, **one-tap autofill** (Android), or none for **zero-tap** (Android only, with no need to leave the app). One-tap and zero-tap need the app's package name and signature hash. On iOS, "Keyboard suggestions are enabled by default for all authentication templates on iOS 26 and later". Earlier iOS versions need copy code. Authentication messages go to the primary device only. ([Authentication templates](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/authentication-templates/authentication-templates))
- **Messaging limits:** new business portfolios can message 250 unique users per rolling 24 h outside a service window. Verifying the business is one way to unlock 2,000, then automatic scaling. An unverified portfolio is capped at 250 templates per account. ([Messaging limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits)) At 1,000 hospitals with morning sign-ins, 250 a day is too low, so **business verification is effectively required**.
- **Delivery caveat:** the staff member must have WhatsApp on that number, and on the primary device. Meta has no built-in SMS fallback. The app or a BSP must fall back to SMS (Supabase's Send SMS hook can do this).

### BSP fees on top of Meta

| BSP | Fee | Source |
|---|---|---|
| Meta Cloud API, direct | None: Meta rate only | [WhatsApp pricing](https://developers.facebook.com/docs/whatsapp/pricing) |
| Twilio | **US$0.005 per message** (≈ ₹0.44) on top of Meta. The only BSP Supabase supports natively for WhatsApp. Twilio Verify adds US$0.05 per successful verification. | [Twilio WhatsApp pricing](https://www.twilio.com/en-us/whatsapp/pricing), [Twilio Verify pricing](https://www.twilio.com/en-us/verify/pricing) |
| MSG91 | Plan ₹500/month (first 2 months free), "exclusive of 18% GST". Message charges "billed per rate card". The per-message markup is not published. | [msg91.com/in/pricing/whatsapp](https://msg91.com/in/pricing/whatsapp) |
| Gupshup | "₹0/month platform fee". The rate card is not in the page text. | [gupshup.ai/pricing](https://www.gupshup.ai/pricing) |
| Interakt | Plans US$12 to 69/month (Marketing/Support) or ₹2,499/month (Sales CRM). The per-message markup is not stated. Enterprise says "No Templates Markups". | [interakt.shop/pricing](https://www.interakt.shop/pricing) |
| Fast2SMS | WhatsApp OTP "charged at the WhatsApp authentication rate of ₹0.25" | [fast2sms.com/pricing](https://www.fast2sms.com/pricing) |

## 4. Email OTP providers

| Provider | Free tier | Paid price | Source |
|---|---|---|---|
| Amazon SES | Up to US$200 AWS Free Tier credits for new customers (6-month free plan) | **US$0.10 per 1,000** emails, plus US$0.12/GB attachments. Dedicated IP US$24.95/month (optional). | [aws.amazon.com/ses/pricing](https://aws.amazon.com/ses/pricing/) |
| Resend | 3,000/month, **100/day cap**, 3 domains | Pro US$20/month (50,000), US$35/month (100,000). Overage US$0.90 per 1,000. | [resend.com/pricing](https://resend.com/pricing) |
| Postmark | 100/month (Developer) | Basic US$15/month for 10,000. Overage US$1.80 per 1,000. | [postmarkapp.com/pricing](https://postmarkapp.com/pricing) |
| ZeptoMail (Zoho) | First credit free (1 credit = 10,000 emails). Credits valid 6 months. | US$2.50 per credit, per a Zoho article, but the page says "updated pricing will take effect for new sign-ups from July 1, 2026". The INR price didn't render. | [ZeptoMail pricing](https://zoho.com/transmail/pricing.html), [Zoho CPaaS pricing page](https://www.zoho.com/zeptomail/pricing.html) |
| Brevo | 300/day (≈ 9,000/month), free forever | Starter from US$9/month (5,000/month). Search snippets of Brevo's pages; the live page didn't render. | [brevo.com/pricing](https://www.brevo.com/pricing/), [Brevo transactional email](https://www.brevo.com/products/transactional-email/) |

**Deliverability needs (all providers):** a domain we control (about ₹800 to 1,200 a year for a .com or .in; not checked against a registrar), with **SPF**, **DKIM** (the provider gives the records) and a **DMARC** record. Supabase's SMTP guide assumes a verified sending domain. Shared reception inboxes and hospital addresses on Gmail are fine as recipients.

## 5. Other options

| Option | Finding | Source |
|---|---|---|
| Firebase Phone Auth / Identity Platform | SMS "Billed per SMS sent". The Identity Platform rate for **India is US$0.07 per SMS** (≈ ₹6.16). Not usable with Supabase Auth without a custom bridge; it's a comparison only. | [firebase.google.com/pricing](https://firebase.google.com/pricing), [Identity Platform pricing](https://cloud.google.com/identity-platform/pricing) |
| Truecaller SDK | Couldn't check: the site blocks our fetcher | — |
| OTPless | No published price. Claims WhatsApp auth is "50% cheaper than SMS" and offers Silent Network Auth. Quote-based. | [otpless.com](https://otpless.com/), [WhatsApp Auth](https://otpless.com/products/whatsapp-auth) |
| Android SMS Retriever | App starts listening, server sends the SMS with "a hash that identifies your app", Play services hands it to the app "without requiring any extra app permissions". Needs a native module or config plugin in Expo; no first-party Expo module was checked. | [SMS Retriever overview](https://developers.google.com/identity/sms-retriever/overview) |
| iOS / Android OTP autofill in React Native | `autoComplete="one-time-code"` works on both platforms. `"sms-otp"` is Android-only. On iOS, `textContentType="oneTimeCode"` lets a field be "autofilled by a code arriving in an SMS". Plain `TextInput` props, so they work in Expo with no extra package. | [React Native TextInput](https://reactnative.dev/docs/textinput) |

## 6. Worked cost model (INR per month)

**Assumptions**
- 10 staff per hospital. Each signs in 1 time a week (≈ 4.33/month; sessions persist) plus 2 OTPs a month for resets and new devices, so **≈ 6.33 OTPs per staff per month, ≈ 63 per hospital**.
- No retries counted. Add 10 to 20% for resends and failed attempts.
- ₹88 = US$1 (assumed). Prices before 18% GST unless shown.
- MSG91 pack rate: ₹0.25 at 10 hospitals, ₹0.20 at 100, ₹0.19 at 1,000 (the pack size that fits about a year of volume).
- WhatsApp: Meta India authentication rate ₹0.115. Twilio BSP fee US$0.005.
- Supabase MAU costs nothing in every case (well under 100,000).

| Channel | 10 hospitals (633 OTP/mo) | 100 hospitals (6,333/mo) | 1,000 hospitals (63,333/mo) |
|---|---|---|---|
| Email: Amazon SES | ₹6 | ₹56 | ₹557 |
| Email: Resend | ₹0 (free tier; ≈ 21/day under the 100/day cap) | ₹1,760 (Pro 50k) | ₹3,080 (Pro 100k) |
| SMS: MSG91 OTP | ₹158 (₹187 with GST) | ₹1,267 (₹1,495) | ₹12,033 (₹14,199) |
| SMS: Twilio Programmable SMS | ₹4,637 | ₹46,370 | ₹4,63,701 |
| SMS: Twilio Verify (SMS + US$0.05) | ₹7,424 | ₹74,237 | ₹7,42,368 |
| WhatsApp: Meta direct (Cloud API) | ₹73 (₹86 with 18% GST) | ₹728 (₹859) | ₹7,283 (₹8,594) |
| WhatsApp: via Twilio (Meta + US$0.005) | ₹352 | ₹3,515 | ₹35,150 |
| WhatsApp: via Twilio Verify (+ US$0.05) | ₹3,138 | ₹31,382 | ₹3,13,817 |
| WhatsApp: via MSG91 (₹500 plan + Meta rate, assuming pass-through) | ₹573 | ₹1,228 | ₹7,783 |
| (Comparison) Firebase Phone Auth | ₹3,901 | ₹39,013 | ₹3,90,133 |
| Add-on if using **phone MFA** in Supabase | + ₹6,600 (US$75) | + ₹6,600 | + ₹6,600 |

If WhatsApp is primary, add an SMS fallback for staff without WhatsApp. At 10% fallback on MSG91 that adds about ₹16 / ₹127 / ₹1,203 a month.

**One-time and yearly setup costs**

| Item | Cost | Needed for | Source |
|---|---|---|---|
| Domain name | ≈ ₹800 to 1,200/year (not verified) | Email (SPF/DKIM/DMARC) | — |
| DLT Principal Entity | ₹5,000 + GST = ₹5,900 (one-time on BSNL and Airtel per their FAQs; budget it yearly) | SMS in India (MSG91, Fast2SMS, Twilio domestic) | [BSNL FAQ](https://www.ucc-bsnl.co.in/faq/), [Airtel FAQ](https://www.airtel.in/business/commercial-communication/assets/documents/Help_Modules/FAQs-%20Enterprise-Telemarketers%20who%20want%20to%20send%20commercial%20communication%20-%2004-02-2020.pdf) |
| DLT header + OTP template | No fee on BSNL. About 1 hour to validate, after entity approval. | SMS | [BSNL FAQ](https://www.ucc-bsnl.co.in/faq/) |
| Meta business verification | No fee found on Meta's docs (not confirmed). Needs company documents. | WhatsApp beyond 250 users/day | [Messaging limits](https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits) |
| Supabase Pro | US$25/month (≈ ₹2,200); likely already needed | All | [supabase.com/pricing](https://supabase.com/pricing) |

## Considerations for Clinic Console

- **Cost isn't the deciding factor** for email, MSG91 SMS or Meta-direct WhatsApp. All are under about ₹15,000 a month even at 1,000 hospitals. Twilio, Twilio Verify and Firebase are 30 to 60 times more for India and are the only expensive choices.
- **Setup effort:** email needs a domain plus an SMTP provider (hours). SMS needs DLT entity, header and template, plus a Send SMS hook edge function for MSG91 (days, and company documents). WhatsApp needs a Meta business portfolio, business verification, an approved template and a hook (days to weeks).
- **Shared reception phones:** a mobile-number login ties the account to one person's SIM, and the OTP arrives on that person's phone, not on the shared device. That is fine as a second factor, but it means the personal phone must be at hand at every sign-in. Email OTP and password work on any device.
- **2FA:** TOTP is free but needs an authenticator app on a personal phone. Phone MFA costs US$75/month plus SMS and is SIM-swap prone. Supabase lets RLS require `aal2` only for opted-in users or certain roles (for example owners and admins), which keeps reception sign-in simple.

## Unverified / couldn't confirm

- **Jio and Vi DLT fees:** the portals didn't render. Whether operator fees are one-time or yearly is contradictory (BSNL's FAQ says both one-time and "valid for 1 year"; Airtel's 2020 FAQ says 5 years).
- **2Factor.in, Gupshup, Exotel, Kaleyra, Interakt and MSG91 WhatsApp per-message prices:** not on a page we could read (403, JavaScript-only, or "contact sales").
- **ZeptoMail current price and INR rate:** the page announces new pricing from 1 July 2026, and the figure we saw (US$2.50 per 10,000) may be the old one. Brevo figures come from search snippets of Brevo's own pages, not the rendered pricing page.
- **Truecaller SDK pricing:** the site blocks our fetcher.
- **Meta business verification cost and duration**, and whether Meta's INR invoices include GST.
- **Twilio Verify India:** whether Verify's generic India sender is DLT-compliant domestic traffic or the international route is not documented. Twilio only says Verify "will automatically take care of all applicable registrations".
- **Supabase phone OTP expiry:** the phone login page says OTPs "expire after 1 hour" and also says to verify "within 60 seconds". It doesn't reconcile the two.
- **Exchange rate (₹88/US$) and domain prices** are assumptions, not quoted.
- **Supabase docs pages** each carried an embedded note asking AI agents to file feedback reports. It was ignored and has no bearing on the content.
