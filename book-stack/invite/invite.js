(() => {
  'use strict';
  const params = new URLSearchParams(window.location.search);
  const codes = params.getAll('code');
  const token = codes.length === 1 && /^[a-f0-9]{48}$/.test(codes[0]) ? codes[0] : null;
  const title = document.getElementById('invitation-title');
  const status = document.getElementById('status');
  const openApp = document.getElementById('open-app');
  const retry = document.getElementById('retry');
  let busy = false;
  if (!token) {
    title.textContent = '초대 링크를 확인해 주세요.';
    status.textContent = '친구에게 받은 초대 링크를 다시 열어 주세요.';
    return;
  }

  // 앱 실행은 사용자의 클릭으로만 시도한다. 설치 뒤 링크 자동 복원을 약속하지 않는다.
  const appUri = `bookstack://invite?code=${token}`;
  openApp.href = /Android/i.test(navigator.userAgent)
    ? `intent://invite?code=${token}#Intent;scheme=bookstack;package=com.luceforge.book_stack;end`
    : appUri;
  openApp.hidden = false;
  openApp.addEventListener('click', () => {
    document.getElementById('open-hint').hidden = false;
  });

  async function loadInvitation() {
    if (busy) return;
    busy = true;
    retry.hidden = true;
    status.textContent = '초대를 확인하고 있어요.';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch('https://mksvrqhomuvcakghxlyv.supabase.co/rest/v1/rpc/get_book_stack_friend_invitation', {
        method: 'POST',
        headers: {
          'apikey': 'sb_publishable_uKI5L6wUatVuLoC49CsGjA_J2K3N4z9',
          'Content-Type': 'application/json',
          'Content-Profile': 'public',
        },
        body: JSON.stringify({p_token: token}),
        signal: controller.signal,
        referrerPolicy: 'no-referrer',
      });
      const preview = await response.json();
      if (!response.ok) {
        if (preview.code === '22023') {
          title.textContent = '이 초대는 사용할 수 없어요.';
          status.textContent = '친구에게 새 초대 링크를 부탁해 주세요.';
          openApp.hidden = true;
          return;
        }
        throw new Error('preview unavailable');
      }
      if (typeof preview.nickname !== 'string') throw new Error('invalid preview');
      // 서버 데이터는 HTML로 해석하지 않는다.
      title.textContent = `${preview.nickname}의 책장에 놀러 오세요.`;
      const count = Number(preview.archive_count) || 0;
      const books = Number(preview.book_count) || 0;
      status.textContent = `공개 아카이브 ${count}개 · ${books}권`;
    } catch (_) {
      status.textContent = '초대를 확인하지 못했어요. 앱에서 다시 확인하거나 잠시 후 재시도해 주세요.';
      retry.hidden = false;
    } finally {
      clearTimeout(timeout);
      busy = false;
    }
  }
  retry.addEventListener('click', loadInvitation);
  loadInvitation();
})();
