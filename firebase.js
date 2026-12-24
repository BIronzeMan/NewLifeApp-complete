// Firebase SDKを読み込む
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-app.js";
import { getAuth,createUserWithEmailAndPassword,signInWithEmailAndPassword,onAuthStateChanged,signOut,sendEmailVerification,sendPasswordResetEmail,reload } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-auth.js";
import { getFirestore,doc,getDoc,getDocFromServer,setDoc,addDoc,collection,serverTimestamp,getDocs,query,orderBy,limit,where,updateDoc,deleteDoc } from "https://www.gstatic.com/firebasejs/12.3.0/firebase-firestore.js";

// Firebaseの設定
const firebaseConfig={
  apiKey: "AIzaSyB37eHXkfnjgXfQcRy6EMOKrwY9bwd2oHM",
  authDomain: "apptest-6ad42.firebaseapp.com",
  projectId: "apptest-6ad42",
  storageBucket: "apptest-6ad42.firebasestorage.app",
  messagingSenderId: "936977983936",
  appId: "1:936977983936:web:1cf0f10ef095295f19c025"
};

// Firebaseを起動
const app=initializeApp(firebaseConfig);

const auth=getAuth(app);

const db=getFirestore(app);

async function assertAdmin() {
  const user=auth.currentUser;
  if(!user) {
    throw new Error("ログインが必要です。");
  }
  const adminDoc=await getDoc(doc(db,"admins",user.uid));
  if(!adminDoc.exists()||adminDoc.data().enabled!==true) {
    throw new Error("管理者権限がありません。");
  }
  return user;
}

window.refreshAdminAccess=async function() {
  try {
    const user=auth.currentUser;
    if(!user) {
      console.info("[管理者権限チェック] ログインユーザーなし");
      return false;
    }
    const adminRef=doc(db,"admins",user.uid),adminDoc=await getDocFromServer(adminRef),adminData=adminDoc.exists()? adminDoc.data():null;
    console.info("[管理者権限チェック]",{
      projectId: app.options.projectId,
      database: "(default)",
      path: adminRef.path,
      uid: user.uid,
      documentFound: adminDoc.exists(),
      enabled: adminData?.enabled,
      enabledType: typeof adminData?.enabled,
      fromCache: adminDoc.metadata.fromCache
    });
    return adminDoc.exists()&&adminData.enabled===true;
  }
  catch(error) {
    console.warn("[管理者権限チェック] Firestore読取エラー:",error);
    return false;
  }
};

window.firebaseAuth=auth;

window.logoutFirebase=() => signOut(auth);

const emailInput=document.getElementById("authEmail"),passwordInput=document.getElementById("authPassword"),authMessage=document.getElementById("authMessage");

let registrationInProgress=false;

const authForm=document.getElementById("authForm");

if(authForm) {
  const title=document.getElementById("authTitle"),passwordField=document.getElementById("authPasswordField");
  const submit=document.getElementById("authSubmitBtn"),links=document.getElementById("authLinks");
  const back=document.getElementById("backToLoginBtn");
  let mode="login";
  function setAuthMode(next) {
    mode=next;
    title.textContent={ login: "ログイン",register: "新規登録",reset: "パスワードの再設定" }[mode];
    document.getElementById("authDescription").textContent={
      login: "メールアドレスとパスワードを入力してください。",
      register: "登録するメールアドレスとパスワードを入力してください。",
      reset: "登録したメールアドレスを入力してください。"
    }[mode];
    title.classList.toggle("visible",mode!=="login");
    passwordField.classList.toggle("hidden",mode==="reset");
    passwordInput.required=mode!=="reset";
    passwordInput.autocomplete=mode==="register"? "new-password":"current-password";
    passwordInput.value="";
    submit.textContent={ login: "ログイン",register: "確認メールを送信",reset: "再設定メールを送信" }[mode];
    links.classList.toggle("hidden",mode!=="login");
    back.classList.toggle("hidden",mode==="login");
    authMessage.textContent="";
    emailInput.focus();
  }
  document.getElementById("registerBtn").addEventListener("click",() => setAuthMode("register"));
  document.getElementById("resetPasswordBtn").addEventListener("click",() => setAuthMode("reset"));
  back.addEventListener("click",() => setAuthMode("login"));
  authForm.addEventListener("submit",async (event) => {
    event.preventDefault();
    const email=emailInput.value.trim(),password=passwordInput.value;
    if(!email||(mode!=="reset"&&!password)) {
      return;
    }
    submit.disabled=true;
    authMessage.textContent="";
    let createdUser=false;
    try {
      if(mode==="login") {
        await signInWithEmailAndPassword(auth,email,password);
      }
      else if(mode==="register") {
        registrationInProgress=true;
        const credential=await createUserWithEmailAndPassword(auth,email,password);
        createdUser=true;
        await sendEmailVerification(credential.user);
        setAuthMode("login");
        authMessage.textContent="確認メールを送信しました。メール内のリンクを押してください。";
      }
      else {
        await sendPasswordResetEmail(auth,email);
        authMessage.textContent="登録済みのメールアドレスの場合、再設定用メールが届きます。";
      }
    }
    catch(error) {
      console.error(error);
      if(error.code==="auth/email-already-in-use") {
        authMessage.textContent="このメールアドレスは既に登録されています。";
      }
      else if(error.code==="auth/weak-password") {
        authMessage.textContent="パスワードは6文字以上にしてください。";
      }
      else if(mode==="login") {
        authMessage.textContent="メールアドレスまたはパスワードを確認してください。";
      }
      else {
        authMessage.textContent="処理できませんでした。入力内容と接続を確認してください。";
      }
    }
    finally {
      if(createdUser) {
        await signOut(auth).catch(console.error);
      }
      registrationInProgress=false;
      submit.disabled=false;
    }
  });
}

document.getElementById("logoutBtn")?.addEventListener("click",async () => {
  if(!await pendingSave&&!await saveData()) {
    return;
  }
  await signOut(auth).catch(console.error);
});

const allowedPages=["index.html","tasks.html","cost.html","schedule.html","share.html","post.html","admin.html","onboarding.html","settings.html"];

function requestedPage() {
  const next=new URLSearchParams(location.search).get("next");
  return next&&allowedPages.includes(next.split("?")[0])&&!next.includes("/")&&!next.includes("\\")? next:"index.html";
}

onAuthStateChanged(auth,async (user) => {
  if(registrationInProgress) {
    return;
  }
  const page=document.body.dataset.page;
  if(!user) {
    if(window.intentionalLogout) {
      location.replace("login.html");
      return;
    }
    if(page!=="authPage") {
      const current=location.pathname.split("/").pop()||"index.html";
      location.replace("login.html?next="+encodeURIComponent(current+location.search));
    }
    return;
  }
  try {
    await reload(user);
    if(!user.emailVerified) {
      if(page==="authPage"&&authMessage) {
        authMessage.textContent="メール認証を完了してからログインしてください。";
      }
      await signOut(auth);
      return;
    }
    window.isAdmin=await window.refreshAdminAccess();
    const cloudData=await window.loadFromFirestore();
    const saved=cloudData||window.loadUserLocalData();
    if(saved) {
      window.setAppData(saved);
    }
    else {
      window.resetAppData();
    }
    if(page==="authPage") {
      location.replace(window.getAppData().profile? requestedPage():"onboarding.html");
      return;
    }
    if(!window.getAppData().profile&&page!=="onboardingPage") {
      location.replace("onboarding.html");
      return;
    }
    if(page==="onboardingPage") {
      if(window.getAppData().profile&&!new URLSearchParams(location.search).has("edit")) {
        location.replace("index.html");
        return;
      }
      showOnboarding();
      return;
    }
    try {
      showMain();
    }
    catch(error) {
      console.error("画面の初期表示エラー:",error);
      const panel=document.createElement("div");
      panel.className="card";
      const message=document.createElement("p");
      message.textContent="画面の表示に失敗しました。保存データは削除されていません。";
      const retry=document.createElement("button");
      retry.textContent="再読み込み";
      retry.onclick=() => location.reload();
      panel.append(message,retry);
      document.getElementById("app").append(panel);
    }
  }
  catch(error) {
    console.error("ログイン状態の読み込みエラー",error);
    if(authMessage) {
      authMessage.textContent="ログイン状態を確認できませんでした。";
      return;
    }
    const panel=document.createElement("div");
    panel.className="card";
    panel.style.maxWidth="480px";
    panel.style.margin="40px auto";
    const message=document.createElement("p");
    message.textContent="保存データを読み込めませんでした。接続を確認して再読み込みしてください。";
    const retry=document.createElement("button");
    retry.className="primary";
    retry.textContent="再読み込み";
    retry.onclick=() => location.reload();
    const logout=document.createElement("button");
    logout.className="secondary";
    logout.textContent="ログアウト";
    logout.onclick=() => signOut(auth);
    panel.append(message,retry,logout);
    document.getElementById("app").append(panel);
  }
});

window.saveToFirestore=async function(appData) {
  const user=auth.currentUser;
  if(!user) {
    console.log("ログインしていないためFirestoreには保存しません");
    return false;
  }
  try {
    await setDoc(doc(db,"users",user.uid),appData);
    console.log("Firestoreへの保存成功");
    return true;
  }
  catch(error) {
    console.error("Firestore保存エラー:",error);
    return false;
  }
};

window.loadFromFirestore=async function() {
  const user=auth.currentUser;
  if(!user) {
    console.log("ログインしていません");
    return null;
  }
  try {
    const docRef=doc(db,"users",user.uid);
    const docSnap=await getDoc(docRef);
    if(docSnap.exists()) {
      console.log("Firestoreから読み込み成功");
      return docSnap.data();
    }
    else {
      console.log("Firestoreにデータがありません");
      return null;
    }
  }
  catch(error) {
    console.error("Firestore読み込みエラー:",error);
    throw error;
  }
};

// ================================
// 交流投稿をFirestoreに保存
// ================================
function currentShareNickname() {
  const name=String(window.getAppData()?.profile?.name||"").trim().slice(0,30);
  if(!name) {
    throw new Error("初期登録でニックネームを設定してください。");
  }
  return name;
}

window.createSharePost=async function(postData) {
  const user=auth.currentUser;
  if(!user) {
    throw new Error("ログインが必要です。");
  }
  const post={
    userId: user.uid,
    nickname: currentShareNickname(),
    category: postData.category,
    title: postData.title,
    body: postData.body,
    region: postData.region||"",
    initialCost: Number(postData.initialCost||0),
    monthlyRent: Number(postData.monthlyRent||0),
    managementFee: Number(postData.managementFee||0),
    movingCost: Number(postData.movingCost||0),
    furnitureCost: Number(postData.furnitureCost||0),
    deposit: Number(postData.deposit||0),
    keyMoney: Number(postData.keyMoney||0),
    brokerage: Number(postData.brokerage||0),
    otherInitialCost: Number(postData.otherInitialCost||0),
    autoInitialCost: postData.autoInitialCost===true,
    household: postData.household||"",
    status: "published",
    likeCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const postRef=await addDoc(collection(db,"posts"),post);
  console.log("投稿保存成功:",postRef.id);
  return postRef.id;
};

window.updateSharePost=async function(postId,postData) {
  const user=auth.currentUser;
  if(!user) {
    throw new Error("ログインが必要です。");
  }
  const postRef=doc(db,"posts",postId),snapshot=await getDoc(postRef);
  if(!snapshot.exists()||snapshot.data().userId!==user.uid) {
    throw new Error("自分の投稿のみ編集できます。");
  }
  await updateDoc(postRef,{
    nickname: currentShareNickname(),
    category: postData.category,
    title: postData.title,
    body: postData.body,
    region: postData.region||"",
    initialCost: Number(postData.initialCost||0),
    monthlyRent: Number(postData.monthlyRent||0),
    managementFee: Number(postData.managementFee||0),
    movingCost: Number(postData.movingCost||0),
    furnitureCost: Number(postData.furnitureCost||0),
    deposit: Number(postData.deposit||0),
    keyMoney: Number(postData.keyMoney||0),
    brokerage: Number(postData.brokerage||0),
    otherInitialCost: Number(postData.otherInitialCost||0),
    autoInitialCost: postData.autoInitialCost===true,
    household: postData.household||"",
    updatedAt: serverTimestamp()
  });
};

window.deleteOwnSharePost=async function(postId) {
  const user=auth.currentUser;
  if(!user) throw new Error("ログインが必要です。");
  const postRef=doc(db,"posts",postId);
  const snapshot=await getDoc(postRef);
  if(!snapshot.exists()||snapshot.data().userId!==user.uid) {
    throw new Error("自分の投稿のみ削除できます。");
  }
  await deleteDoc(postRef);
};

window.deleteSharePost=async function(postId,reportId="") {
  const user=await assertAdmin();
  const postRef=doc(db,"posts",postId),snapshot=await getDoc(postRef);
  if(!snapshot.exists()) {
    throw new Error("投稿が見つかりません。");
  }
  await deleteDoc(postRef);
  if(reportId) {
    await updateDoc(doc(db,"reports",reportId),{ status: "resolved",reviewerId: user.uid,reviewedAt: serverTimestamp() });
  }
};

window.reportSharePost=async function(postId,reason,details="") {
  const user=auth.currentUser;
  if(!user) {
    throw new Error("ログインが必要です。");
  }
  const postSnapshot=await getDoc(doc(db,"posts",postId));
  if(!postSnapshot.exists()) {
    throw new Error("対象の投稿が見つかりません。");
  }
  if(postSnapshot.data().userId===user.uid) {
    throw new Error("自分の投稿は報告できません。");
  }
  if(!["misinformation","spam","inappropriate","privacy","other"].includes(reason)) {
    throw new Error("報告理由を選択してください。");
  }
  await addDoc(collection(db,"reports"),{
    postId,
    postOwnerId: postSnapshot.data().userId,
    reporterId: user.uid,
    reason,
    details: String(details).slice(0,300),
    status: "open",
    createdAt: serverTimestamp()
  });
};

window.loadShareReports=async function(status="open") {
  await assertAdmin();
  const reportsQuery=query(collection(db,"reports"),orderBy("createdAt","desc"),limit(100));
  const snapshot=await getDocs(reportsQuery);
  const reports=await Promise.all(snapshot.docs.map(async (reportDoc) => {
    const report={ id: reportDoc.id,...reportDoc.data() };
    if(report.status==="open"||status==="all"||report.status===status) {
      const postSnapshot=await getDoc(doc(db,"posts",report.postId));
      report.post=postSnapshot.exists()? postSnapshot.data():null;
    }
    return report;
  }));
  return status==="all"? reports:reports.filter(report => report.status===status);
};

window.updateShareReportStatus=async function(reportId,status) {
  const user=await assertAdmin();
  if(!["open","reviewing","resolved","dismissed"].includes(status)) {
    throw new Error("対応状況が不正です。");
  }
  await updateDoc(doc(db,"reports",reportId),{ status,reviewerId: user.uid,reviewedAt: serverTimestamp() });
};

window.hideReportedPost=async function(reportId) {
  const user=await assertAdmin(),reportRef=doc(db,"reports",reportId),reportSnapshot=await getDoc(reportRef);
  if(!reportSnapshot.exists()) {
    throw new Error("報告が見つかりません。");
  }
  const postRef=doc(db,"posts",reportSnapshot.data().postId),postSnapshot=await getDoc(postRef);
  if(postSnapshot.exists()) {
    await updateDoc(postRef,{ status: "hidden",moderatedAt: serverTimestamp() });
  }
  await updateDoc(reportRef,{ status: "resolved",reviewerId: user.uid,reviewedAt: serverTimestamp() });
};

// ================================
// 交流投稿一覧を取得
// ================================
window.loadSharePosts=async function() {
  const user=auth.currentUser;
  if(!user) {
    console.log("ログインしていません");
    return [];
  }
  try {
    const postsQuery=query(collection(db,"posts"),where("status","==","published"),orderBy("createdAt","desc"));
    const snapshot=await getDocs(postsQuery);
    const posts=snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    console.log("投稿一覧を取得しました:",posts);
    return posts;
  }
  catch(error) {
    console.error("投稿一覧取得エラー:",error);
    return [];
  }
};
