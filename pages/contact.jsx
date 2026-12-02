/* Multi-step consultation form */

const WEB3FORMS_ACCESS_KEY = "03198800-4bf9-4b0d-a22e-111d80c2e2a3";

const ROLE_LABELS = {
  seller: "売り手・譲渡をご検討",
  buyer: "買い手・M&Aで成長を志向",
  other: "その他のご相談",
};

const METHOD_LABELS = {
  email: "メールでまず相談",
  online: "オンライン面談",
  office: "対面でのご相談",
  visit: "訪問相談を希望",
};

const SOURCE_LABELS = {
  owner_emergency: "社長不在チェックリスト",
  family_guarantee: "家族と経営者保証PDF・整理ページ",
};

const CONTACT_PROFILES = {
  seller: {
    title: "譲渡・事業承継についてお聞かせください。",
    lead: "秘密保持に配慮して取り扱います。差し支えない範囲でお答えください。",
    fields: [
      { key: "industry", label: "業種", required: true, options: ["製造業", "IT・SaaS", "卸売・商社", "建設・設備", "サービス業", "医療・介護", "小売", "飲食", "物流", "その他"] },
      { key: "revenue", label: "年商規模", required: true, options: ["〜1億円", "1〜3億円", "3〜10億円", "10〜30億円", "30〜100億円", "100億円〜"] },
      { key: "timing", label: "ご検討時期", required: true, options: ["3ヶ月以内", "6ヶ月以内", "1年以内", "2〜3年以内", "未定／情報収集"] },
    ],
    concernLabel: "主なご関心事項（複数選択可）",
    concerns: ["事業承継", "後継者不在", "経営者保証の扱い", "社長依存", "借入・資金繰り", "家族への影響", "従業員の雇用継続", "創業者利潤", "譲渡価格の目安", "候補先探し", "情報収集"],
  },
  buyer: {
    title: "買収・成長戦略についてお聞かせください。",
    lead: "買収ニーズや検討段階を確認し、条件に合う可能性がある場合に個別にご案内します。",
    fields: [
      { key: "industry", label: "関心のある業種", required: true, options: ["製造業", "IT・SaaS", "卸売・商社", "建設・設備", "サービス業", "医療・介護", "小売", "飲食", "物流", "その他"] },
      { key: "revenue", label: "希望する案件規模", required: true, options: ["〜1億円", "1〜3億円", "3〜10億円", "10〜30億円", "30〜100億円", "未定"] },
      { key: "timing", label: "検討状況", required: true, options: ["すぐに案件を見たい", "条件が合えば検討", "情報収集中", "将来に向けて準備中"] },
    ],
    concernLabel: "主な買収目的（複数選択可）",
    concerns: ["事業領域の拡張", "人材・技術の獲得", "エリア拡大", "後継者不在企業の承継", "ロールアップ", "新規事業", "海外展開", "情報収集"],
  },
  other: {
    title: "お問い合わせ内容をお聞かせください。",
    lead: "M&Aの売買相談以外のお問い合わせはこちらからお送りください。必要な範囲で担当者が確認します。",
    fields: [
      { key: "industry", label: "お問い合わせ種別", required: true, options: ["通常の問い合わせ", "サービス内容の確認", "取材・メディア", "業務提携", "セミナー・登壇", "採用・協業", "その他"] },
      { key: "revenue", label: "会社・所属区分", required: false, options: ["事業会社", "士業・専門家", "金融機関", "メディア", "個人", "その他"] },
      { key: "timing", label: "返信希望", required: true, options: ["メールで返信希望", "オンラインで相談したい", "急ぎではない", "内容確認後に相談したい"] },
    ],
    concernLabel: "関連するテーマ（複数選択可）",
    concerns: ["サービス内容", "料金・契約条件", "中小M&Aガイドライン", "提携相談", "取材・掲載", "セミナー", "採用・協業", "その他"],
  },
  familyRisk: {
    title: "社長不在・保証・借入の状況をお聞かせください。",
    lead: "売却を決める前の整理相談として扱います。会社名は任意です。分かる範囲だけで問題ありません。",
    fields: [
      { key: "industry", label: "主な相談テーマ", required: true, options: ["経営者保証・会社借入", "社長不在時の対応", "会社と個人資産の整理", "家族への説明", "従業員・取引先への影響", "事業承継の選択肢", "その他"] },
      { key: "revenue", label: "現在の整理状況", required: false, options: ["借入・保証の全体像が分からない", "一部は把握している", "金融機関別に整理済み", "家族には共有していない", "急ぎではなく事前整理したい", "その他"] },
      { key: "timing", label: "相談の緊急度", required: true, options: ["早めに整理したい", "1ヶ月以内に相談したい", "急ぎではないが不安がある", "家族・役員に説明する前に確認したい"] },
    ],
    concernLabel: "特に整理したいこと（複数選択可）",
    concerns: ["経営者保証の扱い", "会社借入・返済予定", "担保・個人資産", "家族への影響", "社長依存", "事業承継", "金融機関対応", "従業員・取引先への影響", "承継・M&Aの選択肢", "情報収集"],
  },
};

function PageContact({ navigate }) {
  const formStarted = React.useRef(false);
  const diagnosisPrefill = (() => {
    try {
      const raw = sessionStorage.getItem("nexusma_diagnosis_prefill");
      if (!raw) return null;
      sessionStorage.removeItem("nexusma_diagnosis_prefill");
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  })();
  const [step, setStep] = useState(diagnosisPrefill?.step || 0);
  const [submitState, setSubmitState] = useState({ submitting: false, error: "" });
  const [data, setData] = useState({
    role: "",
    industry: "",
    revenue: "",
    timing: "",
    concerns: [],
    company: "",
    name: "",
    position: "",
    email: "",
    phone: "",
    message: "",
    method: "email",
    source: "",
    agree: false,
    ...(diagnosisPrefill?.data || {}),
  });

  React.useEffect(() => {
    window.NexusAnalytics?.track("contact_form_view", {
      source: diagnosisPrefill?.data?.source || "direct",
      prefilled: Boolean(diagnosisPrefill?.data),
    });
  }, []);

  React.useEffect(() => {
    if (step < 5) window.NexusAnalytics?.track("contact_form_step_view", { step_number: step + 1 });
  }, [step]);

  const startForm = () => {
    if (formStarted.current) return;
    formStarted.current = true;
    window.NexusAnalytics?.track("contact_form_start");
  };

  const update = (k, v) => {
    startForm();
    if (submitState.error) setSubmitState((state) => ({ ...state, error: "" }));
    setData((d) => ({ ...d, [k]: v }));
  };
  const chooseRole = (role) => { startForm(); setData((d) => ({
    ...d,
    role,
    industry: "",
    revenue: "",
    timing: "",
    concerns: [],
    source: "",
  })); };
  const toggle = (k, v) => { startForm(); setData((d) => ({
    ...d,
    [k]: d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v],
  })); };

  const stepLabels = ["ご立場", "ご状況", "ご連絡先", "ご相談方法", "確認"];
  const total = stepLabels.length;
  const isFamilyRiskConsult = data.source === "family_guarantee" || data.source === "owner_emergency";
  const profile = isFamilyRiskConsult ? CONTACT_PROFILES.familyRisk : (CONTACT_PROFILES[data.role] || CONTACT_PROFILES.seller);
  const isOtherInquiry = data.role === "other";
  const isCompanyOptional = isOtherInquiry || isFamilyRiskConsult;
  const isEmailValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const canNext = () => {
    if (step === 0) return data.role !== "";
    if (step === 1) return profile.fields.every((field) => !field.required || data[field.key] !== "");
    if (step === 2) return (isCompanyOptional || data.company) && data.name && isEmailValid(data.email);
    if (step === 3) return data.method !== "";
    return true;
  };

  const buildMailBody = () => [
    "NexusM&A 無料相談フォーム",
    "",
    `ご立場: ${ROLE_LABELS[data.role] || "未選択"}`,
    `流入元: ${SOURCE_LABELS[data.source] || "通常フォーム"}`,
    ...profile.fields.map((field) => `${field.label}: ${data[field.key] || "未選択"}`),
    `${profile.concernLabel}: ${data.concerns.length ? data.concerns.join(" / ") : "なし"}`,
    `会社名: ${data.company}`,
    `お名前: ${data.name}`,
    `役職: ${data.position || "未記入"}`,
    `メール: ${data.email}`,
    `電話番号: ${data.phone || "未記入"}`,
    `ご相談方法: ${METHOD_LABELS[data.method]}`,
    "",
    "ご相談内容:",
    data.message || "未記入",
  ].join("\n");

  const submitContactForm = async () => {
    if (!data.agree || submitState.submitting) return;
    startForm();
    window.NexusAnalytics?.track("contact_form_submit_attempt", { role: data.role });
    setSubmitState({ submitting: true, error: "" });

    const senderLabel = data.company ? `${data.company} ${data.name}` : data.name;
    const subjectPrefix = isFamilyRiskConsult ? "【NexusM&A 社長不在・保証相談】" : "【NexusM&A 無料相談】";
    const subject = `${subjectPrefix}${senderLabel}様`;
    const payload = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject,
      from_name: data.name,
      email: data.email,
      company: data.company,
      position: data.position,
      phone: data.phone,
      role: data.role,
      role_label: ROLE_LABELS[data.role],
      inquiry_type: data.industry,
      company_size_or_type: data.revenue,
      timing: data.timing,
      concerns: data.concerns.join(" / "),
      consultation_method: data.method,
      source: data.source,
      source_label: SOURCE_LABELS[data.source] || "通常フォーム",
      message: buildMailBody(),
      botcheck: "",
    };

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || "送信に失敗しました。");
      }
      window.NexusAnalytics?.track("contact_form_submit_success", {
        role: data.role,
        source: data.source || "direct",
        inquiry_type: data.industry,
        consultation_method: data.method,
        concern_count: data.concerns.length,
      });
      setStep(total);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      window.NexusAnalytics?.track("contact_form_submit_error", { error_type: "request_failed" });
      setSubmitState({
        submitting: false,
        error: "送信できませんでした。時間をおいて再度お試しいただくか、y.uematsu@sasa-eru.com へ直接ご連絡ください。",
      });
    }
  };

  const getStepHint = () => {
    if (step === 0 && !data.role) return "まずは該当する相談区分を選択してください。";
    if (step === 1 && !canNext()) return "必須項目を選択すると次へ進めます。";
    if (step === 2) {
      if (!isCompanyOptional && !data.company) return "会社名をご入力ください。";
      if (!data.name) return "お名前をご入力ください。";
      if (!data.email) return "返信先メールアドレスをご入力ください。";
      if (!isEmailValid(data.email)) return "メールアドレスの形式をご確認ください。";
    }
    if (step === 3 && !data.method) return "希望する相談方法を選択してください。";
    if (step === 4 && !data.agree) return "個人情報保護方針への同意後に送信できます。";
    return "";
  };

  const next = () => {
    if (!canNext()) return;
    startForm();
    window.NexusAnalytics?.track("contact_form_step_complete", { step_number: step + 1 });
    if (step < total) setStep(step + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const back = () => {
    setStep(step - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const completeNextItems = isFamilyRiskConsult
    ? [
      "金融機関ごとの借入残高、返済予定、担保、保証人が分かる資料",
      "家族や役員が把握している会社・個人資産の範囲",
      "社長が不在になった場合に止まりそうな支払、取引先対応、金融機関対応",
    ]
    : data.role === "buyer"
      ? [
        "希望する業種、地域、売上規模、投資可能額の目安",
        "買収後に引き継ぎたい人材、顧客、技術、許認可",
        "検討不可となる条件や、秘密保持上の制約",
      ]
      : [
        "直近3期分の決算書、月次試算表、借入一覧",
        "後継者候補の有無、社長が残りたい期間、従業員への配慮事項",
        "譲渡・承継で守りたいものと、避けたい条件",
      ];
  const completeRelatedLinks = isFamilyRiskConsult
    ? [
      { href: "/assets/downloads/family-guarantee-risk-guide.pdf", label: "家族と保証のPDFをもう一度読む", external: true },
      { href: "/owner-emergency-checklist/", label: "社長不在チェックリストを見る" },
    ]
    : [
      { href: "/assets/downloads/owner-90day-absence-guide.pdf", label: "90日チェックPDFを読む", external: true },
      { href: "/#/diagnosis", label: "社長不在90日診断を確認する" },
    ];
  const completeDepartment = isFamilyRiskConsult
    ? "社長不在・保証相談窓口"
    : data.role === "seller"
      ? "セラー・アドバイザリー本部"
      : data.role === "buyer"
        ? "バイヤー・ソリューション本部"
        : "ジェネラル・インクワイアリー";

  if (step === total) {
    return (
      <main>
        <section className="contact-complete">
          <div className="container narrow" style={{ textAlign: "center", padding: "60px 0" }}>
            <div className="complete-mark">
              <div className="complete-circle">
                <svg width="40" height="40" viewBox="0 0 40 40">
                  <path d="M10 20 L17 27 L30 13" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              </div>
            </div>
            <div className="eyebrow" style={{ color: "var(--gold-400)" }}>Submission Received</div>
            <h2 style={{ fontSize: 38, color: "var(--ivory)", marginTop: 18, lineHeight: 1.5 }}>
              お問い合わせを<br />承りました。
            </h2>
            <p style={{ color: "rgba(247,242,233,0.7)", marginTop: 28, fontSize: 15, lineHeight: 2, maxWidth: 560, margin: "28px auto 0" }}>
              入力いただいた内容を送信しました。確認後、原則1〜2営業日以内に y.uematsu@sasa-eru.com より返信いたします。<br />
              返信が届かない場合は、迷惑メールフォルダもご確認ください。
            </p>
            <div className="complete-meta">
              <div>
                <div className="complete-meta-label">受付番号</div>
                <div className="font-serif-en complete-meta-val">N-2026-{Math.floor(Math.random() * 9000) + 1000}</div>
              </div>
              <div>
                <div className="complete-meta-label">担当部門</div>
                <div className="complete-meta-val">{completeDepartment}</div>
              </div>
            </div>
            <div style={{ marginTop: 34, background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 16, padding: 28, textAlign: "left" }}>
              <div className="eyebrow" style={{ color: "var(--gold-400)", marginBottom: 10 }}>Before Our Reply</div>
              <h3 className="font-serif-jp" style={{ color: "var(--ivory)", fontSize: 22, lineHeight: 1.5, margin: 0 }}>返信までに、分かる範囲で準備しておくと相談が進みやすいもの</h3>
              <ul style={{ margin: "18px 0 0", paddingLeft: 20, color: "rgba(247,242,233,.78)", lineHeight: 2, fontSize: 14 }}>
                {completeNextItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p style={{ color: "rgba(247,242,233,.56)", margin: "16px 0 0", fontSize: 12.5, lineHeight: 1.8 }}>
                すべて揃っていなくても問題ありません。分からない部分を整理すること自体が初回相談の目的です。
              </p>
            </div>
            <div style={{ marginTop: 22, display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
              {completeRelatedLinks.map((link) => (
                <a
                  key={link.href}
                  className="btn btn-ghost-light"
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  style={{ textDecoration: "none" }}
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div style={{ marginTop: 42 }}>
              <button className="btn btn-ghost-light" onClick={() => navigate("home")}>トップへ戻る</button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <PageHero
        eyebrow="Confidential Consultation"
        title="無料相談フォーム。"
        lead="お問い合わせ内容は秘密保持に配慮して取り扱います。必要に応じて守秘義務契約を締結します。お気軽にご相談ください。"
        crumbs={["無料相談"]}
        navigate={navigate}
      />

      <section style={{ background: "var(--paper)" }}>
        <div className="container narrow">
          <div className="form-shell">
            {/* Progress */}
            <div className="step-progress">
              {stepLabels.map((l, i) => (
                <div key={i} className={`step-item ${i === step ? "current" : ""} ${i < step ? "done" : ""}`}>
                  <div className="step-circle">
                    {i < step ? (
                      <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7 L6 10 L11 4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                    ) : (
                      <span className="font-serif-en">{String(i + 1).padStart(2, "0")}</span>
                    )}
                  </div>
                  <div className="step-label">{l}</div>
                  {i < stepLabels.length - 1 && <div className="step-connector" />}
                </div>
              ))}
            </div>
            <div
              className="step-progress-mobile"
              role="progressbar"
              aria-label="お問い合わせフォームの進捗"
              aria-valuemin="1"
              aria-valuemax={stepLabels.length}
              aria-valuenow={step + 1}
            >
              <div className="step-progress-mobile-head">
                <span>STEP {step + 1} / {stepLabels.length}</span>
                <strong>{stepLabels[step]}</strong>
              </div>
              <div className="step-progress-mobile-track" aria-hidden="true">
                <span style={{ width: `${((step + 1) / stepLabels.length) * 100}%` }} />
              </div>
            </div>

            <div className="form-card">
              {step === 0 && (
                <div className="form-step">
                  <div className="form-step-eyebrow font-serif-en">Step 01 of {total - 1}</div>
                  <h3 className="font-serif-jp" style={{ fontSize: 28, marginTop: 14 }}>どのお立場でご相談ですか？</h3>
                  <p className="form-step-lead">ご立場に応じて、相談内容を確認する担当者が対応いたします。</p>
                  <div className="role-options">
                    {[
                      { v: "seller", title: "売り手・譲渡をご検討", desc: "事業承継／会社売却／一部事業譲渡 など" },
                      { v: "buyer", title: "買い手・M&Aで成長を志向", desc: "事業領域拡張／ロールアップ／海外進出 など" },
                      { v: "other", title: "その他のご相談", desc: "情報収集／メディア取材／パートナーシップ など" },
                    ].map((o) => (
                      <button key={o.v} className={`role-card ${data.role === o.v ? "selected" : ""}`} aria-pressed={data.role === o.v} onClick={() => chooseRole(o.v)}>
                        <div className="role-check">
                          <div className="role-check-inner" />
                        </div>
                        <div>
                          <div className="role-title font-serif-jp">{o.title}</div>
                          <div className="role-desc">{o.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="form-step">
                  <div className="form-step-eyebrow font-serif-en">Step 02 of {total - 1}</div>
                  <h3 className="font-serif-jp" style={{ fontSize: 28, marginTop: 14 }}>{profile.title}</h3>
                  <p className="form-step-lead">{profile.lead}</p>

                  {profile.fields.map((field) => (
                    <div className="field" key={field.key}>
                      <label>{field.label} {field.required && <span className="req">必須</span>}</label>
                      <div className="chips">
                        {field.options.map((x) => (
                          <button key={x} className={`chip ${data[field.key] === x ? "selected" : ""}`} aria-pressed={data[field.key] === x} onClick={() => update(field.key, x)}>{x}</button>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="field">
                    <label>{profile.concernLabel}</label>
                    <div className="chips">
                      {profile.concerns.map((x) => (
                        <button key={x} className={`chip ${data.concerns.includes(x) ? "selected" : ""}`} aria-pressed={data.concerns.includes(x)} onClick={() => toggle("concerns", x)}>{x}</button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="form-step">
                  <div className="form-step-eyebrow font-serif-en">Step 03 of {total - 1}</div>
                  <h3 className="font-serif-jp" style={{ fontSize: 28, marginTop: 14 }}>ご連絡先を教えてください。</h3>
                  <p className="form-step-lead">
                    {isFamilyRiskConsult
                      ? "社長不在・保証・借入の相談内容を引き継ぎました。会社名・電話番号は任意です。返信先として、お名前とメールアドレスをご入力ください。"
                      : data.message && data.message.includes("社長不在90日診断")
                        ? "診断結果を引き継ぎました。返信先として、お名前とメールアドレスをご入力ください。"
                        : "電話番号は任意です。まずはメールのみでのご相談も可能です。"}
                  </p>

                  <div className="field">
                    <label>{isCompanyOptional ? "会社名・ご所属" : "会社名"} {!isCompanyOptional && <span className="req">必須</span>}</label>
                    <input type="text" value={data.company} onChange={(e) => update("company", e.target.value)} placeholder={isCompanyOptional ? "任意。会社名・媒体名・ご所属など" : "株式会社○○○○"} />
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label>お名前 <span className="req">必須</span></label>
                      <input type="text" value={data.name} onChange={(e) => update("name", e.target.value)} placeholder="山田 太郎" />
                    </div>
                    <div className="field">
                      <label>役職</label>
                      <input type="text" value={data.position} onChange={(e) => update("position", e.target.value)} placeholder="代表取締役 / 取締役 など" />
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label>メールアドレス <span className="req">必須</span></label>
                      <input type="email" value={data.email} onChange={(e) => update("email", e.target.value)} placeholder="example@company.co.jp" aria-invalid={data.email ? !isEmailValid(data.email) : false} />
                      {data.email && !isEmailValid(data.email) && <div className="field-hint error">メールアドレスの形式をご確認ください。</div>}
                    </div>
                    <div className="field">
                      <label>電話番号 <span className="optional">任意</span></label>
                      <input type="tel" value={data.phone} onChange={(e) => update("phone", e.target.value)} placeholder="03-1234-5678" />
                    </div>
                  </div>
                  <div className="field">
                    <label>ご相談内容（任意）</label>
                    <textarea rows="4" value={data.message} onChange={(e) => update("message", e.target.value)} placeholder="差し支えない範囲で、ご相談内容をお聞かせください。" />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="form-step">
                  <div className="form-step-eyebrow font-serif-en">Step 04 of {total - 1}</div>
                  <h3 className="font-serif-jp" style={{ fontSize: 28, marginTop: 14 }}>ご相談方法をお選びください。</h3>
                  <p className="form-step-lead">最初の対話の進め方をお選びいただけます。</p>
                  <div className="method-options">
                    {[
                      { v: "email", title: "メールでまず相談", desc: "電話なしで、概要共有と次の進め方の確認から始めます。", icon: "email" },
                      { v: "online", title: "オンライン面談", desc: "Zoom / Microsoft Teams で実施。60〜90分。", icon: "online" },
                      { v: "office", title: "対面でのご相談", desc: "場所・日時は個別に調整します。秘匿性に配慮して進めます。", icon: "office" },
                      { v: "visit", title: "訪問相談を希望", desc: "地域・内容に応じて、対応可否を個別に確認します。", icon: "visit" },
                    ].map((o) => (
                      <button key={o.v} className={`method-card ${data.method === o.v ? "selected" : ""}`} aria-pressed={data.method === o.v} onClick={() => update("method", o.v)}>
                        <div className="method-check"><div className="method-check-inner" /></div>
                        <div>
                          <div className="method-title font-serif-jp">{o.title}</div>
                          <div className="method-desc">{o.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="form-step">
                  <div className="form-step-eyebrow font-serif-en">Step 05 of {total - 1}</div>
                  <h3 className="font-serif-jp" style={{ fontSize: 28, marginTop: 14 }}>入力内容のご確認。</h3>
                  <p className="form-step-lead">下記内容で送信いたします。修正がある場合は戻るボタンで前のステップへお戻りください。</p>
                  <table className="confirm-table">
                    <tbody>
                      <tr><th>ご立場</th><td>{ROLE_LABELS[data.role]}</td></tr>
                      <tr><th>流入元</th><td>{SOURCE_LABELS[data.source] || "通常フォーム"}</td></tr>
                      {profile.fields.map((field) => (
                        <tr key={field.key}><th>{field.label}</th><td>{data[field.key] || "—"}</td></tr>
                      ))}
                      <tr><th>{profile.concernLabel}</th><td>{data.concerns.length ? data.concerns.join(" / ") : "—"}</td></tr>
                      <tr><th>会社名</th><td>{data.company}</td></tr>
                      <tr><th>お名前</th><td>{data.name}</td></tr>
                      <tr><th>役職</th><td>{data.position || "—"}</td></tr>
                      <tr><th>メール</th><td>{data.email}</td></tr>
                      <tr><th>電話番号</th><td>{data.phone || "—"}</td></tr>
                      <tr><th>ご相談方法</th><td>{METHOD_LABELS[data.method]}</td></tr>
                      <tr><th>ご相談内容</th><td>{data.message || "—"}</td></tr>
                    </tbody>
                  </table>
                  <label className="agree-line">
                    <input type="checkbox" checked={data.agree} onChange={(e) => update("agree", e.target.checked)} />
                    <span><a onClick={(e) => { e.preventDefault(); navigate("privacy"); }} style={{ color: "var(--gold-700)", textDecoration: "underline" }}>個人情報保護方針</a>に同意の上、送信します。</span>
                  </label>
                  {submitState.error && (
                    <div className="form-alert error">
                      {submitState.error}
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="form-footer">
                {step > 0 && <button className="btn btn-ghost" onClick={back}>← 戻る</button>}
                <div style={{ flex: 1 }} />
                {step < total - 1 && (
                  <button className="btn btn-primary" disabled={!canNext()} onClick={next} style={{ opacity: canNext() ? 1 : 0.4, cursor: canNext() ? "pointer" : "not-allowed" }}>
                    次へ進む <span className="arrow" />
                  </button>
                )}
                {step === total - 1 && (
                  <button className="btn btn-primary" disabled={!data.agree || submitState.submitting} onClick={submitContactForm} style={{ opacity: data.agree && !submitState.submitting ? 1 : 0.4, cursor: data.agree && !submitState.submitting ? "pointer" : "not-allowed" }}>
                    {submitState.submitting ? "送信中..." : "この内容で送信する"} <span className="arrow" />
                  </button>
                )}
              </div>
              {getStepHint() && <div className="form-footer-hint">{getStepHint()}</div>}
            </div>

            {/* Side reassurance */}
            <div className="form-reassure">
              <div className="reassure-item">
                <div className="reassure-icon">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="4" y="8" width="12" height="9" />
                    <path d="M7 8 V5 a3 3 0 0 1 6 0 V8" />
                  </svg>
                </div>
                <div>
                  <div className="reassure-title">秘密保持に配慮</div>
                  <div className="reassure-desc">必要に応じて守秘義務契約を締結します</div>
                </div>
              </div>
              <div className="reassure-item">
                <div className="reassure-icon">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="10" cy="10" r="8" />
                    <path d="M10 5 V10 L13 13" />
                  </svg>
                </div>
                <div>
                  <div className="reassure-title">1〜2営業日以内に返信</div>
                  <div className="reassure-desc">担当者より個別にご連絡します</div>
                </div>
              </div>
              <div className="reassure-item">
                <div className="reassure-icon">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M10 2 L18 6 V12 a8 8 0 0 1-8 8 a8 8 0 0 1-8-8 V6 Z" />
                  </svg>
                </div>
                <div>
                  <div className="reassure-title">無料・キャンセル可</div>
                  <div className="reassure-desc">初回相談は無料・お気軽に</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

window.PageContact = PageContact;
