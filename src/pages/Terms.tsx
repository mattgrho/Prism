import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const Terms = () => {
  const effectiveDate = 'March 12, 2026';

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-card py-4 px-6 flex items-center gap-4">
        <Link to="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </Link>
        <h1 className="text-lg font-display font-bold text-primary">Prism Legal</h1>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-16">
        {/* ─── Terms of Service ─── */}
        <section id="terms">
          <h2 className="text-2xl font-display font-bold text-foreground mb-2">Terms of Service</h2>
          <p className="text-sm text-muted-foreground mb-6">Effective Date: {effectiveDate}</p>

          <div className="prose prose-sm max-w-none space-y-5 text-muted-foreground">
             <p>
               Welcome to Prism Intelligence ("Company", "we", "us", or "our"). By accessing or using our platform
               at <strong>arcaneprism.lovable.app</strong> (the "Service"), you agree to be bound by these
               Terms of Service ("Terms"). If you do not agree, do not use the Service.
            </p>

            <h3 className="text-base font-semibold text-foreground">1. Eligibility</h3>
            <p>
              You must be at least 18 years old and have the legal capacity to enter into a binding
              agreement. By using the Service, you represent that you meet these requirements.
            </p>

            <h3 className="text-base font-semibold text-foreground">2. Accounts</h3>
            <p>
              You are responsible for maintaining the confidentiality of your account credentials and for
              all activity under your account. You agree to notify us immediately of any unauthorized use.
            </p>

            <h3 className="text-base font-semibold text-foreground">3. Subscriptions & Billing</h3>
             <p>
               Prism offers subscription plans that may include a 7-day free trial. When you start a
               free trial, you must provide a valid payment method. <strong>You will not be charged during
               the trial period.</strong> After the 7-day trial ends, your subscription will automatically
               convert to a paid plan at the then-current rate unless you cancel before the trial expires.
            </p>
            <p>
              Subscriptions renew automatically each billing cycle. You may cancel at any time from your
              billing settings. Cancellation takes effect at the end of the current billing period. No
              partial refunds are provided for unused time within a billing period.
            </p>

            <h3 className="text-base font-semibold text-foreground">4. Acceptable Use</h3>
            <p>
              You agree not to: (a) use the Service for any unlawful purpose; (b) attempt to gain
              unauthorized access to any part of the Service; (c) interfere with or disrupt the Service;
              (d) upload malicious code; or (e) use the Service to infringe on the rights of others.
            </p>

            <h3 className="text-base font-semibold text-foreground">5. Intellectual Property</h3>
             <p>
               All content, trademarks, and technology provided through the Service are owned by Prism Intelligence LLC
               or its licensors. You may not copy, modify, or distribute any part of the Service without
              prior written consent.
            </p>

            <h3 className="text-base font-semibold text-foreground">6. Disclaimer of Warranties</h3>
            <p>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS
              OR IMPLIED. ARCANE DOES NOT WARRANT THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE,
               OR SECURE. THE PLATFORM IS AN INDEPENDENT TOOL AND DOES NOT PROVIDE LEGAL, INSURANCE, OR
              COVERAGE ADVICE. ALWAYS VERIFY NUMBERS AGAINST CARRIER DOCUMENTATION.
            </p>

            <h3 className="text-base font-semibold text-foreground">7. Limitation of Liability</h3>
             <p>
               TO THE MAXIMUM EXTENT PERMITTED BY LAW, PRISM INTELLIGENCE LLC SHALL NOT BE LIABLE FOR ANY INDIRECT,
               INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING OUT OF OR RELATED TO YOUR
              USE OF THE SERVICE, REGARDLESS OF THE THEORY OF LIABILITY.
            </p>

            <h3 className="text-base font-semibold text-foreground">8. Termination</h3>
            <p>
              We may suspend or terminate your access to the Service at any time, with or without cause,
              and with or without notice. Upon termination, your right to use the Service ceases immediately.
            </p>

            <h3 className="text-base font-semibold text-foreground">9. Changes to Terms</h3>
            <p>
              We reserve the right to modify these Terms at any time. We will notify users of material
              changes via the Service or email. Continued use after changes constitutes acceptance of the
              revised Terms.
            </p>

            <h3 className="text-base font-semibold text-foreground">10. Contact</h3>
            <p>
              For questions about these Terms, please contact us through the platform or at the email
              address provided in your account settings.
            </p>
          </div>
        </section>

        {/* ─── Privacy Policy ─── */}
        <section id="privacy">
          <h2 className="text-2xl font-display font-bold text-foreground mb-2">Privacy Policy</h2>
          <p className="text-sm text-muted-foreground mb-6">Effective Date: {effectiveDate}</p>

          <div className="prose prose-sm max-w-none space-y-5 text-muted-foreground">
             <p>
               Prism Intelligence LLC ("we", "us", or "our") is committed to protecting your privacy. This Privacy
              Policy describes how we collect, use, and share information when you use our Service.
            </p>

            <h3 className="text-base font-semibold text-foreground">1. Information We Collect</h3>
            <p><strong>Account Information:</strong> When you create an account, we collect your email
              address, name, and other profile information you provide.</p>
            <p><strong>Usage Data:</strong> We collect information about how you use the Service,
              including pages visited, features used, and interaction patterns.</p>
            <p><strong>Payment Information:</strong> Payment details are collected and processed by our
              third-party payment processor (Stripe). We do not store your full credit card number.</p>
            <p><strong>Uploaded Content:</strong> Documents, estimates, and other files you upload are
              stored securely and processed to provide the Service.</p>

            <h3 className="text-base font-semibold text-foreground">2. How We Use Your Information</h3>
            <p>We use collected information to: (a) provide and maintain the Service; (b) process
              transactions; (c) send important notices and updates; (d) improve and personalize the
              Service; and (e) comply with legal obligations.</p>

            <h3 className="text-base font-semibold text-foreground">3. Data Sharing</h3>
            <p>
              We do not sell your personal information. We may share data with: (a) service providers who
              help us operate the platform (e.g., hosting, payment processing); (b) law enforcement when
              required by law; or (c) in connection with a business transfer such as a merger or acquisition.
            </p>

            <h3 className="text-base font-semibold text-foreground">4. Data Retention & Deletion</h3>
            <p>
              We retain your data for as long as your account is active or as needed to provide services.
              Prism follows a PII-minimization philosophy and provides in-app tools (Data Purge) to
              allow you to delete your data. You may request full account deletion by contacting us.
            </p>

            <h3 className="text-base font-semibold text-foreground">5. Security</h3>
            <p>
              We use industry-standard measures to protect your data, including encryption in transit and
              at rest, row-level security policies, and secure authentication. However, no method of
              transmission or storage is 100% secure.
            </p>

            <h3 className="text-base font-semibold text-foreground">6. Cookies</h3>
            <p>
              We use essential cookies and local storage for authentication and session management. We do
              not use third-party advertising cookies.
            </p>

            <h3 className="text-base font-semibold text-foreground">7. Your Rights</h3>
            <p>
              Depending on your jurisdiction, you may have the right to: (a) access the personal data we
              hold about you; (b) request correction of inaccurate data; (c) request deletion of your
              data; and (d) object to or restrict processing. Contact us to exercise these rights.
            </p>

            <h3 className="text-base font-semibold text-foreground">8. Children's Privacy</h3>
            <p>
              The Service is not directed at children under 18. We do not knowingly collect information
              from children. If we learn that we have collected data from a child, we will take steps to
              delete it promptly.
            </p>

            <h3 className="text-base font-semibold text-foreground">9. Changes to This Policy</h3>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of material changes
              via the Service or email. Your continued use constitutes acceptance of the updated policy.
            </p>

            <h3 className="text-base font-semibold text-foreground">10. Contact</h3>
            <p>
              For questions or concerns about this Privacy Policy, please contact us through the platform
              or at the email address provided in your account settings.
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-muted border-t border-border py-4 px-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Prism Intelligence LLC. All rights reserved.
      </footer>
    </div>
  );
};

export default Terms;