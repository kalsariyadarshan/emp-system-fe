import React from 'react';
import Head from 'next/head';
import Link from 'next/link';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <>
      <Head>
        <title>Privacy Policy - Employee System</title>
        <meta name="description" content="Privacy Policy for Employee Management System" />
      </Head>
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-lg bg-white shadow-sm">
            <div className="border-b border-gray-200 px-6 py-6">
              <h1 className="text-3xl font-bold text-gray-900">Privacy Policy</h1>
              <p className="mt-2 text-sm text-gray-600">
                Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>

            <div className="px-6 py-8 prose prose-lg max-w-none">
              <div className="space-y-6 text-gray-700">
                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">1. Introduction</h2>
                  <p className="leading-relaxed">
                    Welcome to our Employee Management System. We are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our system.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">2. Information We Collect</h2>
                  <p className="leading-relaxed mb-3">
                    We collect information that you provide directly to us, including:
                  </p>
                  <ul className="list-disc pl-6 space-y-2 mb-4">
                    <li>Personal identification information (name, email address, phone number)</li>
                    <li>Employee identification numbers and documents</li>
                    <li>Biometric and identification documents (Aadhar, photos)</li>
                    <li>Employment information (post, unit, area)</li>
                    <li>Financial information (banking details, PF/ESIC numbers)</li>
                    <li>Account credentials and authentication information</li>
                  </ul>
                  <p className="leading-relaxed">
                    We also automatically collect certain information when you use our system, such as IP addresses, browser type, device information, and usage patterns.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">3. How We Use Your Information</h2>
                  <p className="leading-relaxed mb-3">
                    We use the information we collect to:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>Provide, maintain, and improve our services</li>
                    <li>Process and manage employee records and biodata</li>
                    <li>Generate reports and documents (PDFs, CSV exports)</li>
                    <li>Authenticate users and manage access to the system</li>
                    <li>Communicate with you about your account and our services</li>
                    <li>Comply with legal obligations and enforce our terms</li>
                    <li>Detect, prevent, and address technical issues and security threats</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">4. Information Sharing and Disclosure</h2>
                  <p className="leading-relaxed mb-3">
                    We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>With authorized administrators and personnel who need access to perform their duties</li>
                    <li>When required by law or to comply with legal processes</li>
                    <li>To protect our rights, privacy, safety, or property</li>
                    <li>With service providers who assist us in operating our system (under strict confidentiality agreements)</li>
                    <li>In connection with a business transfer or merger (with notice to users)</li>
                  </ul>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">5. Data Security</h2>
                  <p className="leading-relaxed">
                    We implement appropriate technical and organizational security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. These measures include encryption, secure authentication, access controls, and regular security assessments. However, no method of transmission over the internet or electronic storage is 100% secure.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">6. Data Retention</h2>
                  <p className="leading-relaxed">
                    We retain your personal information for as long as necessary to fulfill the purposes outlined in this Privacy Policy, unless a longer retention period is required or permitted by law. When we no longer need your information, we will securely delete or anonymize it.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">7. Your Rights</h2>
                  <p className="leading-relaxed mb-3">
                    Depending on your jurisdiction, you may have certain rights regarding your personal information, including:
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>The right to access and receive a copy of your personal information</li>
                    <li>The right to rectify inaccurate or incomplete information</li>
                    <li>The right to request deletion of your personal information</li>
                    <li>The right to object to or restrict certain processing activities</li>
                    <li>The right to data portability</li>
                    <li>The right to withdraw consent where processing is based on consent</li>
                  </ul>
                  <p className="leading-relaxed mt-4">
                    To exercise these rights, please contact us using the information provided in the Contact section below.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">8. Cookies and Tracking Technologies</h2>
                  <p className="leading-relaxed">
                    We use cookies and similar tracking technologies to track activity on our system and store certain information. You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However, if you do not accept cookies, you may not be able to use some portions of our system.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">9. Third-Party Links</h2>
                  <p className="leading-relaxed">
                    Our system may contain links to third-party websites or services. We are not responsible for the privacy practices or content of these third-party sites. We encourage you to review the privacy policies of any third-party sites you visit.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">10. Children's Privacy</h2>
                  <p className="leading-relaxed">
                    Our system is not intended for individuals under the age of 18. We do not knowingly collect personal information from children. If you believe we have collected information from a child, please contact us immediately.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">11. Changes to This Privacy Policy</h2>
                  <p className="leading-relaxed">
                    We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date. You are advised to review this Privacy Policy periodically for any changes.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-semibold text-gray-900 mb-4">12. Contact Us</h2>
                  <p className="leading-relaxed mb-3">
                    If you have any questions about this Privacy Policy or our privacy practices, please contact us:
                  </p>
                  <div className="bg-gray-50 p-4 rounded-md">
                    <p className="font-medium">Email: privacy@employeesystem.com</p>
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

export default PrivacyPolicyPage;

