//파일 내려받기가 안 되는 앱 안의 브라우저(네이버, 카카오톡, 인스타그램, 페이스북, 라인)
const IN_APP_BROWSER = /NAVER\(inapp|KAKAOTALK|Instagram|FBAN|FBAV|\bLine\//i;

export function isInAppBrowser(): boolean {
  return IN_APP_BROWSER.test(navigator.userAgent);
}

/**
 * 앱 안에서 옮겨 갈 브라우저: 안드로이드는 크롬, 아이폰은 사파리
 * openUrl은 그 브라우저로 url을 여는 주소
 */
export function getExternalBrowser(url:URL): { name: string; openUrl: string } {
  if (/Android/i.test(navigator.userAgent)) {
    const scheme = url.protocol.replace(':', '');
    const address = url.href.slice(url.protocol.length + 2);

    return { name: 'Chrome', openUrl: `intent://${address}#Intent;scheme=${scheme};package=com.android.chrome;end` };
  }

  //x-safari- 는 애플 문서에 없는 방식이라 iOS 버전이나 앱에 따라 동작하지 않을 수 있다
  return { name: 'Safari', openUrl: `x-safari-${url.href}` };
}
