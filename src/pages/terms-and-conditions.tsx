import React from 'react';
import Head from 'next/head';
import Link from 'next/link';

const TermsAndConditionsPage: React.FC = () => {
  return (
    <>
      <Head>
        <title>Terms and Conditions - Employee System</title>
        <meta name="description" content="Terms and Conditions for Employee Management System" />
      </Head>
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-lg bg-white shadow-sm">
            <div className="border-b border-gray-200 px-6 py-6">
              <h1 className="text-3xl font-bold text-gray-900">Terms and Conditions</h1>
              <p className="mt-2 text-sm text-gray-600">
                Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>

            <div className="px-6 py-8 prose prose-lg max-w-none">
              <div className="space-y-6 text-gray-700">
                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">1. Acceptance of Terms</h2>
                  <p className="leading-relaxed">
                    By accessing and using this Employee Management System, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Use License</h2>
                  <p className="leading-relaxed mb-3">
                    Permission is granted to temporarily access the materials on the Employee Management System for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>Modify or copy the materials</li>
                    <li>Use the materials for any commercial purpose or for any public display</li>
                    <li>Attempt to reverse engineer any software contained on the system</li>
                    <li>Remove any copyright or other proprietary notations from the materials</li>
                    <li>Transfer the materials to another person or "mirror" the materials on any other server</li>
                  </ul>
                  <p className="leading-relaxed mt-4">
                    This license shall automatically terminate if you violate any of these restrictions and may be terminated by us at any time.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">3. User Accounts</h2>
                  <p className="leading-relaxed mb-3">
                    To access certain features of the system, you must register for an account. When you register, you agree to:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>Provide accurate, current, and complete information</li>
                    <li>Maintain and promptly update your account information</li>
                    <li>Maintain the security of your password and identification</li>
                    <li>Accept all responsibility for activities that occur under your account</li>
                    <li>Notify us immediately of any unauthorized use of your account</li>
                  </ul>
                  <p className="leading-relaxed mt-4">
                    We reserve the right to suspend or terminate accounts that violate these terms or engage in fraudulent, abusive, or illegal activity.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">4. User Responsibilities</h2>
                  <p className="leading-relaxed mb-3">
                    You are responsible for:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>Ensuring the accuracy and completeness of all information you provide</li>
                    <li>Maintaining the confidentiality of your account credentials</li>
                    <li>All activities that occur under your account</li>
                    <li>Complying with all applicable laws and regulations</li>
                    <li>Not using the system for any unlawful or prohibited purpose</li>
                    <li>Not interfering with or disrupting the system or servers</li>
                    <li>Not attempting to gain unauthorized access to any part of the system</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">5. Data and Content</h2>
                  <p className="leading-relaxed mb-3">
                    You retain ownership of any data you submit to the system. However, by submitting data, you grant us:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>A worldwide, non-exclusive, royalty-free license to use, store, and process your data to provide our services</li>
                    <li>The right to use aggregated and anonymized data for system improvement and analytics</li>
                    <li>Permission to generate reports and documents based on your data</li>
                  </ul>
                  <p className="leading-relaxed mt-4">
                    You are solely responsible for the content you submit and warrant that you have all necessary rights and permissions to submit such content.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">6. Prohibited Uses</h2>
                  <p className="leading-relaxed mb-3">
                    You may not use the system:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>In any way that violates any applicable law or regulation</li>
                    <li>To transmit, or procure the sending of, any advertising or promotional material without our prior written consent</li>
                    <li>To impersonate or attempt to impersonate the company, an employee, another user, or any other person or entity</li>
                    <li>In any way that infringes upon the rights of others</li>
                    <li>To engage in any other conduct that restricts or inhibits anyone's use or enjoyment of the system</li>
                    <li>To introduce any viruses, trojan horses, worms, logic bombs, or other harmful material</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">7. Intellectual Property</h2>
                  <p className="leading-relaxed">
                    The system and its original content, features, and functionality are owned by us and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws. You may not use our trademarks, service marks, or logos without our prior written consent.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">8. Service Availability</h2>
                  <p className="leading-relaxed">
                    We strive to ensure the system is available 24/7, but we do not guarantee uninterrupted access. The system may be unavailable due to maintenance, updates, technical issues, or circumstances beyond our control. We are not liable for any loss or damage resulting from system unavailability.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">9. Limitation of Liability</h2>
                  <p className="leading-relaxed">
                    In no event shall we, our directors, employees, or agents be liable for any indirect, incidental, special, consequential, or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your use of the system. Our total liability shall not exceed the amount you paid to us in the past 12 months, if any.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">10. Indemnification</h2>
                  <p className="leading-relaxed">
                    You agree to defend, indemnify, and hold harmless us and our officers, directors, employees, and agents from and against any claims, liabilities, damages, losses, and expenses, including without limitation, reasonable attorney's fees, arising out of or in any way connected with your access to or use of the system, your violation of these terms, or your violation of any rights of another.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">11. Termination</h2>
                  <p className="leading-relaxed">
                    We may terminate or suspend your account and access to the system immediately, without prior notice or liability, for any reason, including if you breach these Terms and Conditions. Upon termination, your right to use the system will cease immediately. All provisions of these terms that by their nature should survive termination shall survive termination.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">12. Governing Law</h2>
                  <p className="leading-relaxed">
                    These Terms and Conditions shall be governed by and construed in accordance with the laws of [Your Jurisdiction], without regard to its conflict of law provisions. Any disputes arising under or in connection with these terms shall be subject to the exclusive jurisdiction of the courts of [Your Jurisdiction].
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">13. Changes to Terms</h2>
                  <p className="leading-relaxed">
                    We reserve the right, at our sole discretion, to modify or replace these Terms and Conditions at any time. If a revision is material, we will provide at least 30 days notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion. By continuing to access or use our system after any revisions become effective, you agree to be bound by the revised terms.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">14. Severability</h2>
                  <p className="leading-relaxed">
                    If any provision of these Terms and Conditions is held to be invalid or unenforceable by a court, the remaining provisions will remain in effect. These Terms and Conditions constitute the entire agreement between us regarding our system and supersede and replace any prior agreements.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">15. Contact Information</h2>
                  <p className="leading-relaxed mb-3">
                    If you have any questions about these Terms and Conditions, please contact us:
                  </p>
                  <div className="bg-gray-50 p-4 rounded-md">
                    <p className="font-medium">Email: legal@employeesystem.com</p>
                    <p className="font-medium mt-2">Address: [Your Company Address]</p>
                    <p className="font-medium mt-2">Phone: [Your Contact Number]</p>
                  </div>
                </section>
              </div>
            </div>

            <div className="border-t border-gray-200 px-6 py-6">
              <Link
                href="/"
                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
              >
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TermsAndConditionsPage;


