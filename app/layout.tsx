import type { Metadata, Viewport } from "next";
import "./styles/base.css";
import "./styles/tokens.css";

import InAppGate from "./components/InAppGate/InAppGate";

export const metadata: Metadata = {
  title: "우리 집 입주",
  description: "입주까지의 일정과 할일 관리",
  appleWebApp: { capable: true, title: "우리 집 입주", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff'
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
          <div className="appShell">
            <InAppGate>{children}</InAppGate>
          </div>
      </body>
    </html>
  );
}
