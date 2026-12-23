const KEY="newLifeAppData_v2";

const appliances=[
  {
    id: "fridge",
    name: "冷蔵庫",
    category: "キッチン",
    price: 40000
  },
  {
    id: "washer",
    name: "洗濯機",
    category: "洗濯",
    price: 35000
  },
  {
    id: "microwave",
    name: "電子レンジ",
    category: "キッチン",
    price: 15000
  },
  {
    id: "rice",
    name: "炊飯器",
    category: "キッチン",
    price: 10000
  },
  {
    id: "vacuum",
    name: "掃除機",
    category: "掃除",
    price: 15000
  },
  {
    id: "bed",
    name: "ベッド・寝具",
    category: "家具",
    price: 30000
  },
  {
    id: "curtain",
    name: "カーテン",
    category: "家具",
    price: 8000
  },
  {
    id: "desk",
    name: "机・椅子",
    category: "家具",
    price: 15000
  }
];

const procedureMaster=[
  {
    id: "property",
    title: "引っ越し先の物件を決める",
    desc: "新居が決まっていない場合に最初に進めます。",
    condition: d => d.profile.property==="looking",
    steps: ["希望条件を整理する","物件を探す","気になる物件を比較する","物件を決定し、家賃・初期費用を確認する"],
    url: "https://www.mlit.go.jp/jutakukentiku/house/"
  },
  {
    id: "moving",
    title: "引っ越し業者を探す・見積もりを取る",
    desc: "荷物量や距離から概算を確認し、必要なら正式見積もりを取ります。",
    condition: () => true,
    steps: ["荷物量を確認する","複数の業者を比較する","訪問・オンライン見積もりを確認する","依頼する業者を決める"],
    url: "https://www.mlit.go.jp/jidosha/jidosha_tk4_000011.html"
  },
  {
    id: "electric",
    title: "電気の使用開始",
    desc: "新居で電気を使えるようにします。",
    condition: () => true,
    steps: ["新居の入居日を確認する","電力会社を決める","使用開始を申し込む","開始日・契約内容を確認する"],
    url: "https://www.enecho.meti.go.jp/"
  },
  {
    id: "gas",
    title: "ガスの使用開始",
    desc: "ガス会社への申し込みと、必要な場合は開栓立ち会いを確認します。",
    condition: () => true,
    steps: ["ガス会社を確認する","使用開始を申し込む","開栓立ち会いの日時を決める","当日の立ち会いを行う"],
    url: "https://www.enecho.meti.go.jp/"
  },
  {
    id: "water",
    title: "水道の使用開始",
    desc: "新居の自治体・水道事業者へ使用開始を申し込みます。",
    condition: () => true,
    steps: ["新居の水道事業者を確認する","使用開始日を確認する","使用開始を申し込む","受付内容を保存する"],
    url: "https://www.mlit.go.jp/mizukokudo/watersupply/"
  },
  {
    id: "moveout",
    title: "転出届",
    desc: "別の市区町村へ引っ越す場合に確認します。",
    condition: d => d.profile.municipality==="different",
    steps: ["現在の自治体の手続き方法を確認する","転出届の提出方法を確認する","必要書類を準備する","転出届を提出する"],
    url: "https://www.myna.go.jp/"
  },
  {
    id: "movein",
    title: "転入届",
    desc: "別の市区町村へ引っ越した場合に確認します。",
    condition: d => d.profile.municipality==="different",
    steps: ["新住所の自治体を確認する","必要書類を準備する","役所で転入届の手続きをする","完了をチェックする"],
    url: "https://www.myna.go.jp/"
  },
  {
    id: "movechange",
    title: "転居届",
    desc: "同じ市区町村内で住所が変わる場合に確認します。",
    condition: d => d.profile.municipality==="same",
    steps: ["自治体の窓口・オンライン対応を確認する","必要書類を準備する","転居届を提出する","完了をチェックする"],
    url: "https://www.myna.go.jp/"
  },
  {
    id: "mynumber",
    title: "マイナンバーカードの住所変更",
    desc: "マイナンバーカードを持っている場合に確認します。",
    condition: d => d.profile.myNumber==="yes",
    steps: ["住所変更の方法を確認する","カードを準備する","自治体で必要な手続きをする","署名用電子証明書等の扱いも確認する"],
    url: "https://www.kojinbango-card.go.jp/"
  },
  {
    id: "mail",
    title: "郵便物の転送届",
    desc: "旧住所への郵便物を新住所へ転送するための手続きです。",
    condition: () => true,
    steps: ["転送サービスの内容を確認する","本人確認等を準備する","転居届を申し込む","転送開始を確認する"],
    url: "https://www.post.japanpost.jp/service/tenkyo/"
  },
  {
    id: "bank",
    title: "銀行・クレジットカードの住所変更",
    desc: "利用している金融サービスの登録住所を更新します。",
    condition: () => true,
    steps: ["利用サービスを洗い出す","各サービスの変更方法を確認する","住所変更を行う","登録内容を確認する"],
    url: "https://www.fsa.go.jp/"
  },
  {
    id: "vehicle",
    title: "車・バイク関係の住所変更",
    desc: "車やバイクを所有している場合に、必要な登録・保険等を確認します。",
    condition: d => ["car","bike","both"].includes(d.profile.vehicle),
    steps: ["車検証・登録情報を確認する","管轄の手続きを確認する","必要書類を準備する","住所変更・保険等を手続きする"],
    url: "https://www.mlit.go.jp/jidosha/"
  },
];

function activeProcedures() { return procedureMaster.filter(x => !x.condition||x.condition(data)); }

// 引っ越し予定日を基準とした推奨日。負の値は引っ越し前、正の値は引っ越し後。
const procedureSchedule={
  property: { offset: -60 },
  moving: { offset: -30 },
  electric: { offset: -7 },
  gas: { offset: -14 },
  water: { offset: -7 },
  moveout: { offset: -7 },
  movein: { offset: 3,deadlineOffset: 14 },
  movechange: { offset: 3,deadlineOffset: 14 },
  mynumber: { offset: 3,deadlineOffset: 14 },
  work: { offset: 7 },
  mail: { offset: -14 },
  bank: { offset: 7 },
  vehicle: { offset: 7,carDeadlineOffset: 15 }
};

// 期限日から着手目安までの日数。自分で追加した予定は 3 日前。
const procedureLeadDays={
  property: 14,
  moving: 7,
  electric: 3,
  gas: 7,
  water: 3,
  moveout: 3,
  movein: 3,
  movechange: 3,
  mynumber: 3,
  work: 3,
  mail: 7,
  bank: 3,
  vehicle: 3
};


// 初期設定から作る項目。手動タスクは同期の対象にしない。
const profileTaskTemplates = [
  {id:"cost", name:"引っ越し費用を確認する", detail:"荷物量・距離をもとに概算"},
  {id:"propertyInfo", name:"物件情報を登録する", detail:"家賃・敷金・礼金などを登録",
    condition: p => p.property === "found"},
  {id:"packing", name:"荷造りをする", detail:"不要なものを整理して梱包",
    detailFor: p => ({small:"少量の荷物を整理して梱包する",normal:"荷物を分類し、使わない物から順に梱包する",large:"荷物が多いため、早めに分類し、箱数を確認しながら梱包する"}[p.luggage] || "不要なものを整理して梱包")},
  {id:"checkMunicipality", name:"引っ越し先の市区町村を確認する", detail:"現在と同じ市区町村か確認し、必要な届出を調べる",
    condition: p => p.municipality === "unknown"},
  {id:"dayPrep", name:"引っ越し当日の準備をする", detail:"鍵・重要書類などを確認"}
];

// 以前の初期登録で作成した手続きとの重複を識別する。
const legacyProcedureTasks = [
  ["引っ越し先を探す","希望条件を整理して物件を比較する","property"],
  ["電気の使用開始を申し込む","入居日に合わせて申し込み","electric"],
  ["ガスの使用開始を申し込む","開栓立ち会いが必要か確認","gas"],
  ["水道の使用開始を申し込む","新居の水道事業者を確認","water"],
  ["転出届を確認する","引っ越し前の自治体の手続きを確認","moveout"],
  ["転居届を確認する","同一市区町村内の住所変更を確認","movechange"],
  ["マイナンバーカードの住所変更を確認する","必要な手続きを確認","mynumber"],
  ["勤務先・学校の住所変更を確認する","担当窓口と期限を確認","work"],
  ["郵便物の転送を申し込む","日本郵便の転居・転送サービスを確認","mail"],
  ["銀行・クレジットカードの住所を変更する","利用サービスを洗い出す","bank"],
  ["車・バイクの住所変更を確認する","登録・保険などを確認","vehicle"]
];

function syncProfileTasks() {
  if (!data.profile) return;
  if (!Array.isArray(data.tasks)) data.tasks = [];
  if (data.profile.luggage) data.luggage = data.profile.luggage;
  for (const task of data.tasks) {
    if (task.templateId || task.sourceProcedure) continue;
    const template = profileTaskTemplates.find(t => t.name === task.name && t.detail === task.detail);
    if (template) task.templateId = template.id;
    const legacy = legacyProcedureTasks.find(([name,detail]) => name === task.name && detail === task.detail);
    if (legacy) task.sourceProcedure = legacy[2];
  }
  for (const template of profileTaskTemplates) {
    const existing = data.tasks.find(task => task.templateId === template.id);
    if (existing && template.detailFor) existing.detail = template.detailFor(data.profile);
    if (template.condition && !template.condition(data.profile)) continue;
    if (!data.tasks.some(task => task.templateId === template.id)) {
      data.tasks.push({id:"profile-"+template.id, templateId:template.id,
        name:template.name, detail:template.detail, completed:false});
    }
  }
}

function isProfileTaskVisible(task, activeIds) {
  if (task.sourceProcedure) return activeIds.has(task.sourceProcedure);
  const template = profileTaskTemplates.find(t => t.id === task.templateId);
  return !template?.condition || template.condition(data.profile);
}



