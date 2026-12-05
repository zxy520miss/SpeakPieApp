import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="zh-CN">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <meta name="theme-color" content="#FF6B35" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="SpeakPie" />
        <link rel="manifest" href="/SpeakPieApp/manifest.json" />
        <link rel="icon" type="image/svg+xml" href="/SpeakPieApp/icon.svg" />
        <link rel="apple-touch-icon" href="/SpeakPieApp/icon.svg" />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                height: 100%;
                width: 100%;
                margin: 0;
                padding: 0;
                background-color: #F8FAFC;
                display: flex;
                flex-direction: column;
              }
            `,
          }}
        />
      </head>
      <body style={{ backgroundColor: '#F8FAFC', margin: 0, height: '100%' }}>
        {children}
      </body>
    </html>
  );
}
