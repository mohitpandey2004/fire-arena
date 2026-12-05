import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { InstallPwaPrompt } from '@/components/InstallPwaPrompt';
import { SupportButton } from '@/components/SupportButton';
import { VoiceProvider } from '@/components/VoiceProvider';
import { VoiceMiniBar } from '@/components/VoiceMiniBar';
import { ThemeApplier } from '@/components/ThemeApplier';
import { PushPrompt } from '@/components/PushPrompt';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0B0E14',
};

export const metadata: Metadata = {
  title: 'FIRE ARENA - Free Fire Esports Tournaments & PvP',
  description: 'Join Solo, Duo, Squad Tournaments, 1v1 PvP Challenges & Win Coins',
  manifest: '/manifest.json',
  icons: {
    icon: [{ url: '/icons/favicon-48.png', sizes: '48x48', type: 'image/png' }, { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "try{var t=JSON.parse(localStorage.getItem('fa_theme')||'null');if(t&&t.theme&&t.until>Date.now())document.documentElement.setAttribute('data-theme',t.theme)}catch(e){}",
          }}
        />
      </head>
      <body className="bg-[#0B0E14] text-white min-h-screen pb-20 lg:pb-8 selection:bg-[#FF4D00] selection:text-black">
        <VoiceProvider>
          <ThemeApplier />
          <Header />
          <main className="max-w-7xl mx-auto px-4 lg:px-8 py-4">
            {children}
          </main>
          <InstallPwaPrompt />
          <SupportButton />
          <VoiceMiniBar />
          <PushPrompt />
          <BottomNav />
        </VoiceProvider>
      </body>
    </html>
  );
}
