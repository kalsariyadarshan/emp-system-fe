import Head from "next/head";
import Image from "next/image";
import React from "react";

export default function ApkPage() {
  const apkHref = "https://www.dropbox.com/scl/fi/l3ss1rx72k8tmsw64wyle/ISB1.apk?rlkey=8sj71esdvpwg5l6ysnpl23oxs&st=tp309eqw&dl=1";

  return (
    <>
      <Head>
        <title>Download ISB1 APK</title>
        <meta name="description" content="Download the latest ISB1 Android APK." />
      </Head>
      <main className="min-h-screen bg-gray-50 text-gray-900">
        <div className="mx-auto max-w-xl px-4 py-10 sm:py-16">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-gray-200">
              <div className="mb-4 flex items-center justify-center">
                <Image src="/logo.png" alt="ISB1" width={72} height={72} className="h-18 w-18 rounded" />
              </div>
              <h1 className="mb-2 text-2xl font-bold">Download ISB1 Android App</h1>
              <p className="mb-6 text-sm text-gray-600">Get the latest APK and install it on your Android device.</p>

              <div className="flex flex-col items-center gap-3">
                <a
                  href={apkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-green-600 px-5 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                    <path fillRule="evenodd" d="M12 2.25a.75.75 0 01.75.75v9.19l2.47-2.47a.75.75 0 111.06 1.06l-3.75 3.75a.75.75 0 01-1.06 0L7.78 10.78a.75.75 0 111.06-1.06l2.41 2.41V3a.75.75 0 01.75-.75z" clipRule="evenodd" />
                    <path d="M3.75 15a.75.75 0 01.75.75v1.5A2.25 2.25 0 006.75 19.5h10.5A2.25 2.25 0 0019.5 17.25v-1.5a.75.75 0 011.5 0v1.5a3.75 3.75 0 01-3.75 3.75H6.75A3.75 3.75 0 013 16.5v-1.5A.75.75 0 013.75 15z" />
                  </svg>
                  Download APK
                </a>
                <p className="text-xs text-gray-500">File: ISB1.apk • Platform: Android • Version: 1.6.0</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

