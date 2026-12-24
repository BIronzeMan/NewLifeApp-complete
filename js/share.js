function initShare() {
  // ================================
  // 新生活支援アプリ 交流機能
  // ================================
  let editingSharePostId=null;
  let pendingAdminDeletePost=null;
  let pendingOwnDeleteId=null;
  const sharePageSize=5;
  let sharePage=1, shareFilter="all", sharePosts=[];
  const shareBreakdownFields=["shareMonthlyRent","shareManagementFee","shareMovingCost","shareFurnitureCost","shareDeposit","shareKeyMoney","shareBrokerage","shareOtherInitialCost"];
  function updateShareInitialCost() {
    const total=document.getElementById("shareInitialCost");
    if(!total) return;
    total.readOnly=true;
    total.value=shareBreakdownFields.reduce((n,id) => n+Math.max(0,Number(document.getElementById(id)?.value||0)),0);
  }
  shareBreakdownFields.forEach(id => document.getElementById(id)?.addEventListener("input",updateShareInitialCost));
  updateShareInitialCost();
  function readSharePostForm() {
    return {
      category: document.getElementById("shareCategory").value,
      title: document.getElementById("shareTitle").value.trim(),
      body: document.getElementById("shareBody").value.trim(),
      region: document.getElementById("shareRegion").value,
      initialCost: Number(document.getElementById("shareInitialCost").value||0),
      monthlyRent: Number(document.getElementById("shareMonthlyRent").value||0),
      managementFee: Number(document.getElementById("shareManagementFee").value||0),
      movingCost: Number(document.getElementById("shareMovingCost").value||0),
      furnitureCost: Number(document.getElementById("shareFurnitureCost").value||0),
      deposit: Number(document.getElementById("shareDeposit").value||0),
      keyMoney: Number(document.getElementById("shareKeyMoney").value||0),
      brokerage: Number(document.getElementById("shareBrokerage").value||0),
      otherInitialCost: Number(document.getElementById("shareOtherInitialCost").value||0),
      autoInitialCost: true,
      household: document.getElementById("shareHousehold").value
    };
  }
  function resetSharePostForm() {
    sessionStorage.removeItem("newLifeEditPost");
    editingSharePostId=null;
    document.getElementById("shareCategory").value="";
    document.getElementById("shareTitle").value="";
    document.getElementById("shareBody").value="";
    ["shareInitialCost",...shareBreakdownFields].forEach(id => document.getElementById(id).value="");
    updateShareInitialCost();
    document.getElementById("shareRegion").value="";
    document.getElementById("shareHousehold").value="";
    document.getElementById("sharePublishBtn").textContent="この内容で投稿する";
    document.getElementById("shareCostFields").classList.add("hidden");
  }
  // ================================
  // カテゴリー選択
  // ================================
  document.querySelectorAll(".share-category").forEach(category => {
    category.addEventListener("click",() => {
      const selectedCategory=category.dataset.category;
      console.log("選択したカテゴリー:",selectedCategory);
    });
  });
  // ================================
  // カテゴリー選択
  // ================================
  document.querySelectorAll(".share-category").forEach(category => {
    category.addEventListener("click",() => {
      // 選択中のカテゴリーを記録
      const selectedCategory=category.dataset.category;
      // 投稿フォームにカテゴリーを反映
      document.getElementById("shareCategory").value=selectedCategory;
      // 選択状態を更新
      document.querySelectorAll(".share-category").forEach(item => {
        item.classList.remove("selected");
      });
      category.classList.add("selected");
      // 投稿フォームへ移動
      showPage("sharePostPage");
    });
  });
  // ================================
  // 投稿内容のプレビュー
  // ================================
  document.getElementById("sharePreviewBtn")?.addEventListener("click",() => {
    updateShareInitialCost();
    const { category,title,body }=readSharePostForm();
    // 入力チェック
    if(!category) {
      alert("カテゴリーを選択してください。");
      return;
    }
    if(!title) {
      alert("タイトルを入力してください。");
      return;
    }
    if(!body) {
      alert("投稿内容を入力してください。");
      return;
    }
    if(category==="cost") {
      for(const id of ["shareInitialCost",...shareBreakdownFields]) {
        const field=document.getElementById(id);
        if(!field.checkValidity()) { field.reportValidity(); return; }
      }
    }
    if(category==="cost"&&(!document.getElementById("shareRegion").value||Number(document.getElementById("shareInitialCost").value)<=0)) {
      alert("費用比較のため、地域と初期費用合計を入力してください。");
      return;
    }
    // プレビューに内容を反映
    const nicknamePreview=document.getElementById("previewNickname");
    if(nicknamePreview) {
      nicknamePreview.textContent="投稿者："+(data.profile?.name||"ニックネーム未設定");
    }
    document.getElementById("previewTitle").textContent=title;
    document.getElementById("previewBody").textContent=body;
    const categoryNames={
      cost: "新生活にかかった費用",
      experience: "新生活の経験談",
      saving: "節約方法・お得情報",
      procedure: "手続きの体験談"
    };
    document.getElementById("previewCategory").textContent=
      "カテゴリー："+categoryNames[category];
    if(category==="cost") {
      document.getElementById("previewCategory").textContent+=`\n地域：${document.getElementById("shareRegion").value} ／ 初期費用：${Number(document.getElementById("shareInitialCost").value).toLocaleString()}円 ／ 家賃：${Number(document.getElementById("shareMonthlyRent").value||0).toLocaleString()}円`;
    }
    // 入力フォームを隠してプレビューを表示
    document.querySelector("#sharePostPage > .share-panel")
      .classList.add("hidden");
    document.getElementById("sharePreviewArea")
      .classList.remove("hidden");
    window.scrollTo({ top: 0,behavior: "smooth" });
  });
  // ================================
  // プレビューから入力画面に戻る
  // ================================
  document.getElementById("shareEditBtn")?.addEventListener("click",() => {
    document.getElementById("sharePreviewArea")
      .classList.add("hidden");
    document.querySelector("#sharePostPage > .share-panel")
      .classList.remove("hidden");
  });
  // ================================
  // 投稿フォームから交流画面に戻る
  // ================================
  document.getElementById("shareCancelBtn")?.addEventListener("click",() => {
    // プレビューを閉じる
    document.getElementById("sharePreviewArea")
      .classList.add("hidden");
    // 入力フォームを表示する
    document.querySelector("#sharePostPage > .share-panel")
      .classList.remove("hidden");
    if(editingSharePostId) {
      resetSharePostForm();
    }
    // 交流画面に戻る
    showPage("sharePage");
  });
  // ================================
  // 投稿内容の最終確認
  // ================================
  // ================================
  // 投稿をFirebaseに保存
  // ================================
  document.getElementById("sharePublishBtn")?.addEventListener("click",async () => {
    const category=document.getElementById("shareCategory").value;
    const title=document.getElementById("shareTitle").value.trim();
    const body=document.getElementById("shareBody").value.trim();
    if(!category||!title||!body) {
      alert("投稿内容に不足があります。");
      return;
    }
    const dialog=document.getElementById("postConfirmDialog");
    document.getElementById("postConfirmPostTitle").textContent=title;
    document.getElementById("postConfirmTitle").textContent=editingSharePostId? "変更の最終確認":"投稿の最終確認";
    document.getElementById("postConfirmDescription").textContent=editingSharePostId
      ? "この内容で投稿を更新しますか？"
      :"この内容で口コミを投稿しますか？ニックネームが表示されます。";
    document.getElementById("postConfirmSubmit").textContent=editingSharePostId? "更新する":"投稿する";
    dialog.returnValue="";
    const confirmed=await new Promise(resolve => {
      dialog.addEventListener("close",() => resolve(dialog.returnValue==="confirm"),{ once: true });
      dialog.showModal();
    });
    if(!confirmed) {
      return;
    }
    const publishBtn=document.getElementById("sharePublishBtn");
    try {
      publishBtn.disabled=true;
      publishBtn.textContent="投稿中...";
      const postData=readSharePostForm();
      if(editingSharePostId) {
        await window.updateSharePost(editingSharePostId,postData);
      }
      else {
        await window.createSharePost(postData);
      }
      const successMessage=editingSharePostId? "投稿を更新しました。":"投稿が完了しました。";
      resetSharePostForm();
      document.getElementById("sharePreviewArea")
        .classList.add("hidden");
      document.querySelector("#sharePostPage > .share-panel")
        .classList.remove("hidden");
      await showPage("sharePage");
      toast(successMessage);
    }
    catch(error) {
      console.error("投稿エラー:",error);
      toast("投稿できませんでした。接続を確認してもう一度お試しください。");
    }
    finally {
      publishBtn.disabled=false;
      publishBtn.textContent=editingSharePostId? "変更を保存する":"この内容で投稿する";
    }
  });
  // ================================
  // 交流投稿一覧を画面に表示
  // ================================
  window.renderSharePosts=async function() {
    const postList=document.getElementById("sharePostList");
    if(!postList) {
      return;
    }
    postList.textContent="投稿を読み込んでいます...";
    const posts=await window.loadSharePosts();
    if(!postList.isConnected) {
      return;
    }
    sharePosts=posts;
    window.shareCostPosts=posts.filter(post => post.category==="cost"&&Number(post.initialCost)>0);
    renderCostComparison();
    renderSharePostPage();
  };
  function renderSharePostPage() {
    const postList=document.getElementById("sharePostList");
    if(!postList) return;
    const posts=sharePosts.filter(post => shareFilter==="all" || post.category===shareFilter);
    const pageCount=Math.max(1,Math.ceil(posts.length/sharePageSize));
    sharePage=Math.min(sharePage,pageCount);
    postList.replaceChildren();
    if(posts.length===0) {
      const emptyPanel=document.createElement("div");
      emptyPanel.className="share-panel";
      const message=document.createElement("p");
      message.textContent=shareFilter==="all"?"まだ投稿はありません。":"このカテゴリーの投稿はありません。";
      emptyPanel.appendChild(message);
      postList.appendChild(emptyPanel);
      return;
    }
    const categoryNames={
      cost: "新生活にかかった費用",
      experience: "新生活の経験談",
      saving: "節約方法・お得情報",
      procedure: "手続きの体験談"
    };
    posts.slice((sharePage-1)*sharePageSize,sharePage*sharePageSize).forEach(post => {
      const card=document.createElement("div");
      card.className="share-post-card";
      card.dataset.category=post.category;
      const category=document.createElement("span");
      category.className="share-post-category";
      category.textContent=
        categoryNames[post.category]||"その他";
      const title=document.createElement("h3");
      title.className="share-post-title";
      title.textContent=post.title;
      const body=document.createElement("p");
      body.className="share-post-body";
      body.textContent=post.body;
      const footer=document.createElement("div");
      footer.className="share-post-footer";
      const author=document.createElement("span");
      author.className="share-post-author";
      const ownPost=post.userId===window.firebaseAuth?.currentUser?.uid;
      const nickname=typeof post.nickname==="string"&&post.nickname.trim()
        ? post.nickname.trim():ownPost? data.profile?.name:"";
      author.textContent="投稿者："+(nickname||"ニックネーム未設定");
      const date=document.createElement("span");
      date.className="share-post-date";
      if(post.createdAt&&post.createdAt.toDate) {
        date.textContent=
          post.createdAt.toDate().toLocaleDateString("ja-JP");
      }
      else {
        date.textContent="日時不明";
      }
      footer.appendChild(author);
      footer.appendChild(date);
      card.appendChild(category);
      card.appendChild(title);
      card.appendChild(body);
      if(post.category==="cost") {
        const expenses=document.createElement("div");
        expenses.className="share-cost-details";
        expenses.textContent=`初期費用 ${Number(post.initialCost||0).toLocaleString()}円 ／ 家賃 ${Number(post.monthlyRent||0).toLocaleString()}円 ／ 引っ越し ${Number(post.movingCost||0).toLocaleString()}円 ／ 家具・家電 ${Number(post.furnitureCost||0).toLocaleString()}円`;
        card.appendChild(expenses);
      }
      card.appendChild(footer);
      const actions=document.createElement("div");
      actions.className="share-post-actions";
      const currentUserId=window.firebaseAuth?.currentUser?.uid,isOwner=currentUserId&&currentUserId===post.userId,isAdmin=window.isAdmin===true;
      if(isOwner) {
        const editButton=document.createElement("button");
        editButton.type="button";
        editButton.className="text-button";
        editButton.textContent="編集";
        editButton.addEventListener("click",() => beginEditSharePost(post));
        actions.appendChild(editButton);
      }
      if(isOwner&&!isAdmin) {
        const ownDelete=document.createElement("button");
        ownDelete.type="button";
        ownDelete.className="delete-button";
        ownDelete.textContent="削除";
        ownDelete.addEventListener("click",() => {
          pendingOwnDeleteId=post.id;
          document.getElementById("ownPostDeleteName").textContent=post.title||"（タイトルなし）";
          const error=document.getElementById("ownPostDeleteError");
          error.hidden=true;
          error.textContent="";
          document.getElementById("ownPostDeleteDialog").showModal();
        });
        actions.appendChild(ownDelete);
      }
      if(isAdmin) {
        const deleteButton=document.createElement("button");
        deleteButton.type="button";
        deleteButton.className="delete-button";
        deleteButton.textContent="削除";
        deleteButton.addEventListener("click",() => {
          sessionStorage.setItem("newLifeDeletePost",JSON.stringify(post));
          showPage("adminPage","?delete=1");
        });
        actions.appendChild(deleteButton);
      }
      if(currentUserId&&!isOwner&&!isAdmin) {
        const reportButton=document.createElement("button");
        reportButton.type="button";
        reportButton.className="text-button report-button";
        reportButton.textContent="報告";
        reportButton.addEventListener("click",() => {
          document.getElementById("shareReportPostId").value=post.id;
          document.getElementById("shareReportForm").reset();
          document.getElementById("shareReportPostId").value=post.id;
          document.getElementById("shareReportDialog").showModal();
        });
        actions.appendChild(reportButton);
      }
      if(actions.children.length) {
        card.appendChild(actions);
      }
      postList.appendChild(card);
    });
    if(pageCount>1) {
      const pager=document.createElement("nav");
      pager.className="share-pagination";
      pager.setAttribute("aria-label","口コミ一覧のページ切り替え");
      const range=document.createElement("span");
      range.className="share-pagination-range";
      range.textContent=((sharePage-1)*sharePageSize+1)+"〜"+Math.min(sharePage*sharePageSize,posts.length)+"件 / 全"+posts.length+"件";
      pager.appendChild(range);
      const controls=document.createElement("div");
      controls.className="share-pagination-controls";
      const addButton=(label,page,kind,disabled=false) => {
        const button=document.createElement("button");
        button.type="button";
        button.className="share-page-button share-page-"+kind;
        button.textContent=label;
        button.disabled=disabled;
        if(kind==="number") {
          button.setAttribute("aria-label",page+"ページ");
          if(page===sharePage) button.setAttribute("aria-current","page");
        }
        else button.setAttribute("aria-label",kind==="previous"?"前のページ":"次のページ");
        button.addEventListener("click",() => {
          if(page===sharePage) return;
          sharePage=page;
          renderSharePostPage();
          document.querySelector(".share-pagination [aria-current='page']")?.focus({preventScroll:true});
          document.getElementById("communityFeedTitle")?.scrollIntoView({behavior:"smooth",block:"start"});
        });
        controls.appendChild(button);
      };
      addButton("‹ 前へ",sharePage-1,"previous",sharePage===1);
      const visible=new Set([1,pageCount,sharePage-1,sharePage,sharePage+1]);
      if(pageCount<=7) for(let p=1;p<=pageCount;p++) visible.add(p);
      const pages=[...visible].filter(p=>p>=1&&p<=pageCount).sort((a,b)=>a-b);
      let previous=0;
      for(const page of pages) {
        if(previous&&page-previous===2) addButton(previous+1,previous+1,"number");
        else if(previous&&page-previous>2) {
          const dots=document.createElement("span");
          dots.className="share-page-gap";
          dots.textContent="…";
          dots.setAttribute("aria-hidden","true");
          controls.appendChild(dots);
        }
        addButton(page,page,"number");
        previous=page;
      }
      addButton("次へ ›",sharePage+1,"next",sharePage===pageCount);
      pager.appendChild(controls);
      postList.appendChild(pager);
    }
  }
  function beginEditSharePost(post) {
    sessionStorage.setItem("newLifeEditPost",JSON.stringify(post));
    showPage("sharePostPage","?edit=1");
  }
  function restoreSharePage() {
    const params=new URLSearchParams(location.search);
    if(document.body.dataset.page==="sharePostPage"&&params.has("edit")) {
      const raw=sessionStorage.getItem("newLifeEditPost");
      if(!raw) {
        return;
      }
      const post=JSON.parse(raw);
      editingSharePostId=post.id;
      const fields={
        shareCategory: "category",
        shareTitle: "title",
        shareBody: "body",
        shareRegion: "region",
        shareInitialCost: "initialCost",
        shareMonthlyRent: "monthlyRent",
        shareManagementFee: "managementFee",
        shareMovingCost: "movingCost",
        shareFurnitureCost: "furnitureCost",
        shareDeposit: "deposit",
        shareKeyMoney: "keyMoney",
        shareBrokerage: "brokerage",
        shareOtherInitialCost: "otherInitialCost",
        shareHousehold: "household"
      };
      Object.entries(fields).forEach(([id,key]) => document.getElementById(id).value=post[key]??"");
      updateShareInitialCost();
      const notice=document.getElementById("shareLegacyCostNotice");
      if(notice) {
        notice.hidden=true;
        if(post.category==="cost"&&post.autoInitialCost!==true) {
          const previous=Number(post.initialCost||0);
          const calculated=Number(document.getElementById("shareInitialCost").value);
          if(previous>calculated) {
            const other=document.getElementById("shareOtherInitialCost");
            other.value=Number(other.value||0)+(previous-calculated);
            updateShareInitialCost();
            notice.textContent="以前の合計との差額を「その他初期費用」に反映しました。内訳を確認してください。";
            notice.hidden=false;
          }
          else if(previous!==calculated) {
            notice.textContent="以前の合計と内訳に差があります。保存前に金額を確認してください。";
            notice.hidden=false;
          }
        }
      }
      document.getElementById("shareCostFields").classList.toggle("hidden",post.category!=="cost");
      document.getElementById("sharePublishBtn").textContent="変更を保存する";
    }
    if(document.body.dataset.page==="adminPage"&&window.isAdmin&&params.has("delete")) {
      const raw=sessionStorage.getItem("newLifeDeletePost");
      if(!raw) {
        return;
      }
      pendingAdminDeletePost=JSON.parse(raw);
      document.getElementById("adminDeleteTitle").textContent=pendingAdminDeletePost.title||"（タイトルなし）";
      document.getElementById("adminDeleteBody").textContent=pendingAdminDeletePost.body||"";
      document.getElementById("adminDeletePanel").classList.remove("hidden");
      const error=document.getElementById("adminDeleteError");
      if(error) { error.hidden=true; error.textContent=""; }
      document.getElementById("adminDeleteHeading")?.focus();
    }
  }
  const ownDeleteDialog=document.getElementById("ownPostDeleteDialog");
  const ownDeleteSubmit=document.getElementById("ownPostDeleteSubmit");
  const ownDeleteCancel=document.getElementById("ownPostDeleteCancel");
  ownDeleteCancel?.addEventListener("click",() => ownDeleteDialog.close());
  ownDeleteDialog?.addEventListener("cancel",event => {
    if(ownDeleteSubmit.disabled) event.preventDefault();
  });
  ownDeleteDialog?.addEventListener("close",() => { pendingOwnDeleteId=null; });
  ownDeleteSubmit?.addEventListener("click",async () => {
    if(!pendingOwnDeleteId) return;
    const error=document.getElementById("ownPostDeleteError");
    ownDeleteSubmit.disabled=true;
    ownDeleteCancel.disabled=true;
    ownDeleteSubmit.textContent="削除中...";
    error.hidden=true;
    try {
      await window.deleteOwnSharePost(pendingOwnDeleteId);
      ownDeleteDialog.close();
      toast("投稿を削除しました");
      await window.renderSharePosts();
    }
    catch(err) {
      console.error("投稿削除エラー:",err);
      error.textContent="投稿を削除できませんでした。時間をおいて再度お試しください。";
      error.hidden=false;
    }
    finally {
      ownDeleteSubmit.disabled=false;
      ownDeleteCancel.disabled=false;
      ownDeleteSubmit.textContent="削除する";
    }
  });
  document.getElementById("shareReportCancel")?.addEventListener("click",() => document.getElementById("shareReportDialog").close());
  document.getElementById("shareReportForm")?.addEventListener("submit",async (event) => {
    event.preventDefault();
    const button=document.getElementById("shareReportSubmit");
    button.disabled=true;
    try {
      await window.reportSharePost(document.getElementById("shareReportPostId").value,document.getElementById("shareReportReason").value,document.getElementById("shareReportDetails").value.trim());
      document.getElementById("shareReportDialog").close();
      event.target.reset();
      alert("報告を送信しました。確認ありがとうございます。");
    }
    catch(error) {
      console.error("投稿報告エラー:",error);
      alert("報告を送信できませんでした。時間をおいて再度お試しください。");
    }
    finally {
      button.disabled=false;
    }
  });
  window.renderAdminReports=async function() {
    const list=document.getElementById("adminReportList");
    if(!list) {
      return;
    }
    if(!window.isAdmin) {
      list.innerHTML='<p class="muted">管理者権限がありません。</p>';
      return;
    }
    list.replaceChildren();
    const loading=document.createElement("p");
    loading.className="muted";
    loading.textContent="報告を読み込んでいます...";
    list.appendChild(loading);
    try {
      const status=document.getElementById("reportStatusFilter").value,reports=await window.loadShareReports(status);
      if(!list.isConnected) {
        return;
      }
      list.replaceChildren();
      if(!reports.length) {
        const empty=document.createElement("p");
        empty.className="muted";
        empty.textContent="該当する報告はありません。";
        list.appendChild(empty);
        return;
      }
      const reasonNames={
        misinformation: "誤情報・事実と異なる内容",
        spam: "宣伝・スパム",
        inappropriate: "不適切な内容",
        privacy: "個人情報",
        other: "その他"
      },statusNames={
        open: "未対応",
        reviewing: "確認中",
        resolved: "対応済み",
        dismissed: "対応不要"
      };
      reports.forEach(report => {
        const card=document.createElement("article");
        card.className="admin-report-card";
        const header=document.createElement("div");
        header.className="admin-report-header";
        const reason=document.createElement("strong");
        reason.textContent=reasonNames[report.reason]||"報告理由不明";
        const state=document.createElement("span");
        state.className=`report-status status-${report.status||"open"}`;
        state.textContent=statusNames[report.status]||"未対応";
        header.append(reason,state);
        card.appendChild(header);
        const post=document.createElement("div");
        post.className="admin-reported-post";
        const postTitle=document.createElement("strong");
        postTitle.textContent=report.post?.title||"投稿は削除済み、または見つかりません";
        post.appendChild(postTitle);
        if(report.post?.body) {
          const body=document.createElement("p");
          body.textContent=report.post.body;
          post.appendChild(body);
        }
        card.appendChild(post);
        if(report.details) {
          const detail=document.createElement("p");
          detail.className="admin-report-details";
          detail.textContent=`報告者の補足：${report.details}`;
          card.appendChild(detail);
        }
        const meta=document.createElement("p");
        meta.className="admin-report-meta";
        const created=report.createdAt?.toDate? report.createdAt.toDate().toLocaleString("ja-JP"):"日時不明";
        meta.textContent=`報告日時：${created}　／　投稿ID：${report.postId}`;
        card.appendChild(meta);
        if(report.post&&report.post.status==="published") {
          const moderation=document.createElement("div");
          moderation.className="admin-report-moderation";
          const hideButton=document.createElement("button");
          hideButton.type="button";
          hideButton.className="secondary";
          hideButton.textContent="投稿を非公開にする";
          hideButton.addEventListener("click",async () => {
            if(!confirm("この投稿を非公開にし、報告を対応済みにしますか？")) {
              return;
            }
            hideButton.disabled=true;
            try {
              await window.hideReportedPost(report.id);
              await window.renderAdminReports();
            }
            catch(error) {
              console.error("投稿の非公開処理エラー:",error);
              alert("投稿を非公開にできませんでした。Firestoreルールを確認してください。");
              hideButton.disabled=false;
            }
          });
          const deleteButton=document.createElement("button");
          deleteButton.type="button";
          deleteButton.className="delete-button";
          deleteButton.textContent="投稿を削除";
          deleteButton.addEventListener("click",async () => {
            if(!confirm("投稿を完全に削除します。この操作は取り消せません。続けますか？")) {
              return;
            }
            deleteButton.disabled=true;
            try {
              await window.deleteSharePost(report.postId,report.id);
              await window.renderAdminReports();
            }
            catch(error) {
              console.error("投稿削除エラー:",error);
              const message=document.getElementById("adminDeleteError");
      if(message) { message.textContent="投稿を削除できませんでした。時間をおいて再度お試しください。"; message.hidden=false; }
              deleteButton.disabled=false;
            }
          });
          moderation.append(hideButton,deleteButton);
          card.appendChild(moderation);
        }
        const controls=document.createElement("div");
        controls.className="admin-report-controls";
        const select=document.createElement("select");
        select.setAttribute("aria-label","対応状況");
        [["open","未対応"],["reviewing","確認中"],["resolved","対応済み"],["dismissed","対応不要"]].forEach(([value,label]) => {
          const option=document.createElement("option");
          option.value=value;
          option.textContent=label;
          select.appendChild(option);
        });
        select.value=report.status||"open";
        const save=document.createElement("button");
        save.type="button";
        save.className="primary";
        save.textContent="状態を更新";
        save.addEventListener("click",async () => {
          save.disabled=true;
          try {
            await window.updateShareReportStatus(report.id,select.value);
            await window.renderAdminReports();
          }
          catch(error) {
            console.error("報告状況の更新エラー:",error);
            alert("報告状況を更新できませんでした。Firestoreルールと管理者権限を確認してください。");
            save.disabled=false;
          }
        });
        controls.append(select,save);
        card.appendChild(controls);
        list.appendChild(card);
      });
    }
    catch(error) {
      console.error("報告一覧の読み込みエラー:",error);
      list.replaceChildren();
      const message=document.createElement("p");
      message.className="muted";
      message.textContent="報告を読み込めませんでした。管理者権限とFirestoreルールを確認してください。";
      list.appendChild(message);
    }
  };
  document.getElementById("refreshReportsBtn")?.addEventListener("click",() => window.renderAdminReports());
  document.getElementById("reportStatusFilter")?.addEventListener("change",() => window.renderAdminReports());
  document.getElementById("adminCancelDeleteBtn")?.addEventListener("click",() => {
    pendingAdminDeletePost=null;
    sessionStorage.removeItem("newLifeDeletePost");
    document.getElementById("adminDeletePanel").classList.add("hidden");
    showPage("sharePage");
  });
  document.getElementById("adminConfirmDeleteBtn")?.addEventListener("click",async () => {
    if(!pendingAdminDeletePost||!window.isAdmin) {
      return;
    }
    const button=document.getElementById("adminConfirmDeleteBtn");
    button.disabled=true;
    try {
      await window.deleteSharePost(pendingAdminDeletePost.id);
      pendingAdminDeletePost=null;
      sessionStorage.removeItem("newLifeDeletePost");
      document.getElementById("adminDeletePanel").classList.add("hidden");
      toast("投稿を削除しました");
      showPage("sharePage");
    }
    catch(error) {
      console.error("投稿削除エラー:",error);
      alert("投稿を削除できませんでした。管理者権限とFirestoreルールを確認してください。");
    }
    finally {
      button.disabled=false;
    }
  });
  function renderCostComparison() {
    const posts=window.shareCostPosts||[],region=document.getElementById("costRegionFilter")?.value||"all",household=document.getElementById("costHouseholdFilter")?.value||"all";
    const filtered=posts.filter(p => (region==="all"||p.region===region)&&(household==="all"||String(p.household||"")===household));
    const avg=key => filtered.filter(p => Number(p[key])>0).reduce((a,p) => a+Number(p[key]),0)/(filtered.filter(p => Number(p[key])>0).length||1);
    const summary=document.getElementById("costCompareSummary"),chart=document.getElementById("costCompareChart");
    if(!summary||!chart) {
      return;
    }
    const total=avg("initialCost");
    summary.innerHTML=`<div><small>初期費用の平均</small><strong>${filtered.length? Math.round(total).toLocaleString()+"円":"—"}</strong><span>${filtered.length}件の投稿</span></div><div><small>家賃の平均</small><strong>${filtered.some(p => Number(p.monthlyRent)>0)? Math.round(avg("monthlyRent")).toLocaleString()+"円":"—"}</strong><span>月額</span></div>`;
    const series=[["家賃",avg("monthlyRent")],["引っ越し",avg("movingCost")],["家具・家電",avg("furnitureCost")]],max=Math.max(...series.map(x => x[1]),1);
    chart.replaceChildren();
    series.forEach(([label,value]) => {
      const row=document.createElement("div");
      row.className="cost-chart-row";
      const name=document.createElement("span");
      name.textContent=label;
      const track=document.createElement("div");
      track.className="cost-chart-track";
      const bar=document.createElement("i");
      bar.style.width=`${value? Math.max(3,value/max*100):0}%`;
      track.appendChild(bar);
      const amount=document.createElement("strong");
      amount.textContent=value? `${Math.round(value).toLocaleString()}円`:"—";
      row.append(name,track,amount);
      chart.appendChild(row);
    });
    document.getElementById("costCompareNote").textContent=filtered.length? "投稿に入力された費用の平均です。投稿がないカテゴリーは表示されません。":"条件に合う費用投稿がありません。地域・世帯人数を変更するか、費用を投稿してください。";
  }
  document.getElementById("costRegionFilter")?.addEventListener("change",renderCostComparison);
  document.getElementById("costHouseholdFilter")?.addEventListener("change",renderCostComparison);
  document.getElementById("shareCompareCostsBtn")?.addEventListener("click",() => { document.getElementById("costCompareSummary")?.scrollIntoView({ behavior: "smooth",block: "center" }); });
  // ================================
  // 投稿カテゴリー絞り込み
  // ================================
  document.querySelectorAll(".share-filter").forEach(button => {
    button.addEventListener("click",() => {
      const selectedFilter=button.dataset.filter;
      // 選択中のボタンを切り替える
      document.querySelectorAll(".share-filter").forEach(item => {
        item.classList.remove("active");
      });
      button.classList.add("active");
      shareFilter=selectedFilter;
      sharePage=1;
      renderSharePostPage();
    });
  });
  // 投稿作成画面を開く
  const openPostBtn=document.getElementById("shareOpenPostBtn");
  if(openPostBtn) {
    openPostBtn.addEventListener("click",() => {
      showPage("sharePostPage");
    });
  }
  // ================================
  // 費用カテゴリー選択時の入力欄表示
  // ================================
  const shareCategorySelect=document.getElementById("shareCategory");
  const shareCostFields=document.getElementById("shareCostFields");
  if(shareCategorySelect&&shareCostFields) {
    function updateShareCostFields() {
      shareCostFields.classList.toggle("hidden",shareCategorySelect.value!=="cost");
    }
    shareCategorySelect.addEventListener("change",updateShareCostFields);
    // 初期表示時にも状態を反映
    updateShareCostFields();
  }
  window.restoreSharePage=restoreSharePage;
}
