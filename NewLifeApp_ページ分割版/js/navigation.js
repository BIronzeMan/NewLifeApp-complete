const routes = {
  homePage:"index.html", taskPage:"tasks.html", costPage:"cost.html",
  schedulePage:"schedule.html", sharePage:"share.html", sharePostPage:"post.html",
  adminPage:"admin.html", onboardingPage:"onboarding.html"
};
const viewCache=new Map();
let shellInitialized=false;
let navigationVersion=0;

function showOnboarding(){
  if(document.body.dataset.page!=="onboardingPage"){location.href=routes.onboardingPage;return}
  document.getElementById("onboardingPage").classList.remove("hidden");
  bindOnboarding();
  if(data.profile)fillQuestions(data.profile);
  showOnboardingStep(0);
}

function initializeView(page){
  document.body.dataset.page=page;
  const active=page==="sharePostPage"?"sharePage":page;
  document.querySelectorAll(".bottom-nav button").forEach(button=>{
    button.classList.toggle("active",button.dataset.page===active);
    if(button.dataset.page===active)button.setAttribute("aria-current","page");
    else button.removeAttribute("aria-current");
  });
  if(page==="homePage")initHome();
  if(page==="taskPage")initTasks();
  if(page==="costPage")initCost();
  if(page==="schedulePage")initSchedule();
  if(["sharePage","sharePostPage","adminPage"].includes(page)){
    initShare();
    window.restoreSharePage();
  }
  renderAll();
  if(page==="sharePage")window.renderSharePosts();
  if(page==="adminPage")window.renderAdminReports();
}

function showMain(){
  const page=document.body.dataset.page;
  if(page==="onboardingPage"||page==="authPage"){location.replace(routes.homePage);return}
  if(page==="adminPage"&&!window.isAdmin){location.replace(routes.homePage);return}
  document.getElementById("mainApp").classList.remove("hidden");
  document.getElementById("adminNavBtn")?.classList.toggle("hidden",!window.isAdmin);
  if(!shellInitialized){
    shellInitialized=true;
    bindShellActions();
    initializeView(page);
    history.replaceState({appPage:page},"",location.href);
    const warm=()=>Object.entries(routes).forEach(([id,file])=>{
      if(id!=="onboardingPage"&&(id!=="adminPage"||window.isAdmin))loadViewDocument(file).catch(()=>{});
    });
    if("requestIdleCallback" in window)requestIdleCallback(warm,{timeout:2000});
    else setTimeout(warm,700);
  }
}

function bindShellActions(){
  document.addEventListener("click",event=>{
    const button=event.target.closest("button[data-page]");
    if(button){event.preventDefault();showPage(button.dataset.page);return}
    if(event.target.closest("#editProfileBtn"))location.href="onboarding.html?edit=1";
  });
  document.getElementById("resetProfileBtn")?.addEventListener("click",async()=>{
    if(confirm("初期設定をやり直しますか？現在の保存データもリセットされます。")){
      data=defaultData();if(await saveData())showOnboarding();
    }
  });
  window.addEventListener("popstate",()=>{
    const file=location.pathname.split("/").pop()||"index.html";
    const entry=Object.entries(routes).find(([,route])=>route===file);
    if(!entry||entry[0]==="onboardingPage"){location.reload();return}
    navigateView(entry[0],location.search,{historyMode:"none"});
  });
}

function loadViewDocument(file){
  if(!viewCache.has(file)){
    const request=fetch(file,{credentials:"same-origin"}).then(response=>{
      if(!response.ok)throw new Error("画面を読み込めませんでした。");
      return response.text();
    }).then(html=>new DOMParser().parseFromString(html,"text/html"));
    viewCache.set(file,request);
    request.catch(()=>viewCache.delete(file));
  }
  return viewCache.get(file);
}

async function showPage(page,query=""){
  if(!routes[page])return;
  if(page==="adminPage"&&!window.isAdmin){toast("管理者専用の画面です");return}
  if(page==="onboardingPage"){location.href=routes[page]+query;return}
  return navigateView(page,query,{historyMode:"push"});
}

async function navigateView(page,query="",{historyMode="push"}={}){
  if(page==="adminPage"&&!window.isAdmin){
    if(historyMode==="none")location.replace(routes.homePage);
    else toast("管理者専用の画面です");
    return;
  }
  const version=++navigationVersion;
  const url=new URL(routes[page]+query,location.href);
  if(historyMode==="push"&&url.href===location.href){
    document.getElementById("mainApp")?.removeAttribute("aria-busy");
    window.scrollTo({top:0,behavior:"smooth"});return;
  }
  const main=document.getElementById("mainApp");
  main?.setAttribute("aria-busy","true");
  try{
    if(historyMode!=="none"&&!await pendingSave&&!await saveData())return;
    const doc=await loadViewDocument(routes[page]);
    if(version!==navigationVersion)return;
    const incoming=doc.querySelector(".main-page");
    const current=main?.querySelector(".main-page");
    if(!incoming||incoming.id!==page||!current)throw new Error("画面の構成を確認できませんでした。");
    const view=document.importNode(incoming,true);
    view.classList.add("view-enter");
    if(historyMode==="push")history.pushState({appPage:page},"",url);
    current.replaceWith(view);
    document.title=doc.title;
    initializeView(page);
    window.scrollTo({top:0,behavior:"auto"});
  }catch(error){
    if(version!==navigationVersion)return;
    console.error("画面遷移エラー:",error);
    if(historyMode==="none")location.reload();
    else location.assign(url.href);
  }finally{
    if(version===navigationVersion)main?.removeAttribute("aria-busy");
  }
}




