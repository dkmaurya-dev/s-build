// 📁 middleware.ts
import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
    const token = req.cookies.get('token')?.value;
    const roleId = req.cookies.get('role_id')?.value;
    const isEducator = roleId === '3';
    const { pathname } = req.nextUrl;

    // Handle root path and /educator redirect
    if (pathname === '/' || pathname === '/educator') {
        if (token) {
            return NextResponse.redirect(new URL('/admin', req.url));
        } else {
            return NextResponse.redirect(new URL('/educator/login', req.url));
        }
    }

    // Handle Admin routes
    if (pathname.startsWith('/admin')) {
        // Allow login page if not authenticated
        if (pathname === '/admin/login') {
            if (token) {
                return NextResponse.redirect(new URL('/admin', req.url));
            }
            return NextResponse.next();
        }

        // Not logged in → go to login page
        if (!token) {
            return NextResponse.redirect(new URL('/admin/login', req.url));
        }

        // Educator trying to access any admin route → redirect back to /admin
        // (their sidebar shows only their allowed pages; this prevents direct URL access)
        // if (isEducator) {
        //     // Allow educators to access their permitted pages under /admin
        //     // Block access to restricted admin-only pages
        //     const educatorBlockedPaths = [
        //         '/admin/reboot',
        //         '/admin/users',
        //         '/admin/roles',
        //         '/admin/universities',
        //     ];
        //     const isBlocked = educatorBlockedPaths.some((blocked) =>
        //         pathname.startsWith(blocked)
        //     );
        //     if (isBlocked) {
        //         return NextResponse.redirect(new URL('/admin', req.url));
        //     }
        // }

        return NextResponse.next();
    }

    // Protect dashboard and all subroutes
    if (!token && pathname.startsWith('/dashboard')) {
        return NextResponse.redirect(new URL('/educator/login', req.url));
    }

    // If logged in and trying to access educator login, redirect to admin
    if (token && pathname === '/educator/login') {
        return NextResponse.redirect(new URL('/admin', req.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/', '/educator', '/dashboard/:path*', '/admin/:path*', '/educator/login'],
};
