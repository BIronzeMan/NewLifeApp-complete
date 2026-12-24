(() => {
  const header=`<header class="topbar shared-date-header">
    <div><div class="eyebrow">NEW LIFE SUPPORT</div><h1 id="welcomeTitle"></h1></div>
    <button id="sharedSettingsBtn" class="home-settings" data-page="settingsPage" type="button" aria-label="設定" title="設定">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 3-.6 2.2-1.7 1-2.2-.6-2.5 4.3 1.6 1.6v2l-1.6 1.6L5 19.4l2.2-.6 1.7 1 .6 2.2h5l.6-2.2 1.7-1 2.2.6 2.5-4.3-1.6-1.6v-2l1.6-1.6L19 5.6l-2.2.6-1.7-1-.6-2.2z" transform="translate(0 -1)"/><circle cx="12" cy="11.5" r="3.1"/></svg>
    </button>
  </header>
`;
  const nav=`<nav class="bottom-nav" aria-label="メインメニュー">
    <button data-page="taskPage"><span>✓</span><small>手続き</small></button>
    <button data-page="costPage"><span>￥</span><small>費用</small></button>
    <button data-page="homePage"><span>⌂</span><small>ホーム</small></button>
    <button data-page="schedulePage"><span>▦</span><small>予定</small></button>
    <button data-page="sharePage"><span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block"><path d="M9 15H7l-4 3v-4a5 5 0 0 1-1-3V9a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1"/><path d="M13 11h4a5 5 0 0 1 5 5v1a4 4 0 0 1-1 2.5V21l-3-2h-5a4 4 0 0 1-4-4v0a4 4 0 0 1 4-4z"/></svg></span><small>交流</small></button>
    <button id="adminNavBtn" data-page="adminPage" class="hidden"><span>⚑</span><small>管理</small></button>
  </nav>`;
  document.querySelector("[data-app-header]").outerHTML=header;
  document.querySelector("[data-app-nav]").outerHTML=nav;
  const updateDate=() => {
    const today=new Date();
    const weekday=["日","月","火","水","木","金","土"][today.getDay()];
    document.getElementById("welcomeTitle").textContent=(today.getMonth()+1)+"月"+today.getDate()+"日（"+weekday+"）";
  };
  updateDate();
  setInterval(updateDate,60000);
  const page=document.body.dataset.page==="sharePostPage"? "sharePage":document.body.dataset.page;
  document.querySelectorAll(".bottom-nav button").forEach(button => button.classList.toggle("active",button.dataset.page===page));
})();
