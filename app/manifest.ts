import type { MetadataRoute } from 'next';

//홈 화면에 추가했을 때의 앱 정보
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '우리 집 입주',
    short_name: '우리 집 입주',
    description: '입주까지의 일정과 할일 관리',
    lang: 'ko',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#18181b',
    theme_color: '#ffffff',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
