'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    console.log(token, pathname, checked, "mmmmmmmm==m");
    // 👇 Avoid redirect loop if already on /admin/login
    if ((token == '' || token == 'undefined' || token == null || token == undefined || token == 'null') && pathname !== '/admin/login') {

      router.push('/admin/login');
    } else {
      setChecked(true);
    }
  }, [pathname, router, checked]);

  if (!checked) {
    return null; // or a loading spinner
  }

  return <>{children}</>;
}
