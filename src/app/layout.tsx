import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0f172a',
};

export const metadata: Metadata = {
  title: 'CV ANDHARA GROUP ERP - Konveksi & Garment Management System',
  description: 'Enterprise Resource Planning untuk Jasa Konveksi CV ANDHARA GROUP',
  manifest: '/manifest.json?v=10.0',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'ANDHARA ERP',
  },
  icons: {
    icon: [
      { url: '/favicon.ico?v=10.0', sizes: 'any' },
      { url: '/favicon.png?v=10.0', sizes: '64x64', type: 'image/png' },
      { url: '/andhara-icon-192.png?v=10.0', sizes: '192x192', type: 'image/png' },
      { url: '/andhara-icon-512.png?v=10.0', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico?v=10.0',
    apple: [
      { url: '/apple-touch-icon.png?v=10.0', sizes: '180x180', type: 'image/png' },
      { url: '/apple-touch-icon-152x152.png?v=10.0', sizes: '152x152', type: 'image/png' },
      { url: '/apple-touch-icon-120x120.png?v=10.0', sizes: '120x120', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="icon" href="/favicon.ico?v=10.0" sizes="any" />
        <link rel="icon" href="/favicon.png?v=10.0" sizes="64x64" type="image/png" />
        <link rel="icon" href="/andhara-icon-192.png?v=10.0" sizes="192x192" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=10.0" sizes="180x180" />
        <link rel="apple-touch-icon" sizes="152x152" href="/apple-touch-icon-152x152.png?v=10.0" />
        <link rel="apple-touch-icon" sizes="120x120" href="/apple-touch-icon-120x120.png?v=10.0" />
        <link rel="apple-touch-icon-precomposed" href="/apple-touch-icon.png?v=10.0" />
        <link rel="manifest" href="/manifest.json?v=10.0" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="ANDHARA ERP" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,300;0,400;0,700;0,900;1,400&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // 1. Matikan gesture zoom iOS & Android agar terasa seperti aplikasi native murni
              document.addEventListener('gesturestart', function(e) { e.preventDefault(); }, { passive: false });
              document.addEventListener('gesturechange', function(e) { e.preventDefault(); }, { passive: false });
              document.addEventListener('gestureend', function(e) { e.preventDefault(); }, { passive: false });

              // 2. Matikan pinch zoom (sentuhan 2 jari atau lebih)
              document.addEventListener('touchstart', function(event) {
                if (event.touches.length > 1) {
                  event.preventDefault();
                }
              }, { passive: false });

              document.addEventListener('touchmove', function(event) {
                if (event.touches.length > 1) {
                  event.preventDefault();
                }
              }, { passive: false });

              // 3. Matikan double-tap to zoom hanya pada area non-interaktif (tidak memblokir tombol/link)
              var lastTouchEnd = 0;
              document.addEventListener('touchend', function(event) {
                var now = (new Date()).getTime();
                if (now - lastTouchEnd <= 300) {
                  var target = event.target;
                  var isInteractive = target && (target.closest ? target.closest('button, a, input, select, textarea, [role="button"], label') : null);
                  if (!isInteractive) {
                    event.preventDefault();
                  }
                }
                lastTouchEnd = now;
              }, { passive: false });

              // Bersihkan seluruh cache Service Worker lama untuk menerapkan logo & manifest baru
              if (typeof window !== 'undefined' && 'caches' in window) {
                caches.keys().then(function(names) {
                  names.forEach(function(name) {
                    if (name !== 'andhara-erp-cache-v10.0') {
                      caches.delete(name);
                    }
                  });
                });
              }

              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(reg) {
                    reg.update().catch(function() {});

                    if (reg.waiting) {
                      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                    }

                    reg.addEventListener('updatefound', function() {
                      var newWorker = reg.installing;
                      if (newWorker) {
                        newWorker.addEventListener('statechange', function() {
                          if (newWorker.state === 'installed') {
                            newWorker.postMessage({ type: 'SKIP_WAITING' });
                          }
                        });
                      }
                    });

                    // Cek pembaruan berkala setiap 5 menit
                    setInterval(function() {
                      reg.update().catch(function() {});
                    }, 5 * 60 * 1000);
                  }).catch(function(err) {
                    console.log('SW registration error:', err);
                  });

                  // Safeguard agar tidak terjadi reload loop di Safari iOS
                  var reloading = false;
                  navigator.serviceWorker.addEventListener('controllerchange', function() {
                    if (!reloading) {
                      var lastReload = sessionStorage.getItem('armey_sw_last_reload');
                      var now = Date.now();
                      if (!lastReload || now - parseInt(lastReload, 10) > 15000) {
                        reloading = true;
                        sessionStorage.setItem('armey_sw_last_reload', String(now));
                        window.location.reload();
                      }
                    }
                  });
                });
              }
            `,
          }}
        />
      </head>
      <body className="min-h-full antialiased bg-slate-50 selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
