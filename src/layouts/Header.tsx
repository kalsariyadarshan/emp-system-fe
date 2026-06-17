import Link from 'next/link';
import { useRouter } from 'next/router';
import React from 'react';

import { useAuth } from '../context/auth-context';
import Container from './Container';

const Header = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  // Check if user is admin
  const isAdmin = user?.role?.id === "1";

  const navigation = [
    { name: 'Dashboard', href: '/' },
    { name: 'Biodata', href: '/biodata' },
    ...(isAuthenticated && isAdmin
      ? [{ name: 'Company', href: '/company' }]
      : []),
  ];

  return (
    <header className="z-30 flex h-20 items-center border-b border-gray-50 bg-white md:h-[83px]">
      <Container>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold text-gray-800">
              ISB1 System
            </Link>
          </div>

          <nav className="hidden space-x-8 md:flex">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  router.pathname === item.href
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>
         
        </div>
      </Container>
    </header>
  );
};

export default Header;
