# 2026-12-02 集客改善と計測状況

## 確認できた事実

Search Consoleの非公開エクスポートを基に、社長不在チェックリストの相談導線、後継者不足記事、引退記事を優先した。具体的な検索実績と元ファイルは公開リポジトリに含めない。

公開GTM(PBWXLDXG)の測定IDはG-Z9QF85NF6P。公開されたタグにはGoogleタグ、contact_form_submit_success、diagnosis_completeが存在する。CTA、フォーム閲覧・開始・途中段階のGA4イベントタグは未設定。管理画面・GA4の受信データは未確認。

## サイト側の変更

- 社長不在ページと記事末尾の相談・診断CTAに計測を追加。
- 相談導線をクリックした時点のentry_sourceとentry_articleを同一タブに30分間保持。最初の流入元や広告のアトリビューションではなく、直近の相談導線を示す。診断経由の相談でも引き継ぐ。
- contact_form_startは実際の最初の入力・選択・次へ操作で1回。プリフィルやフォーム表示だけでは発火しない。
- contact_form_step_view / contact_form_step_completeはstep_number(1〜5)を送る。閲覧には戻る操作による再表示も含むため、単純なイベント件数だけで離脱率を計算しない。
- contact_form_submit_attempt / contact_form_submit_errorを追加。成功は従来どおりWeb3Formsの成功応答後だけ発火。
- 氏名・メール・電話・会社名・自由記述・役職は送らない。フォームの選択値も新しい計測には含めない。ページURLのクエリを除去する。
- 後継者不足記事は選択肢・初動・相談先を具体化。引退記事は社長本人向けと明記し、5つの判断基準を冒頭に配置。
- 対象2記事の静的本文・メタ情報を生成し、JavaScript読込前にも本文を読めるようにした。

## GTM公開結果

2026-12-02、ユーザーのアップロード・統合・公開の承認後、GTM-PBWXLDXGへ追加ファイルをインポートした。差分は17件追加(タグ2、トリガー2、変数13)、既存設定の更新0件・削除0件。既存Googleタグ・送信成功・診断完了を維持し、バージョン4「Nexus consultation funnel 2026-12-02」として10:24 JSTに公開した。

公開されたgtm.jsに新規フォーム段階トリガー、nexus_contact_complete、既存のcontact_form_submit_success、diagnosis_complete、測定ID G-Z9QF85NF6Pが含まれることをHTTP 200の応答で確認した。GA4管理画面のDebugView・リアルタイムでの実イベント受信は未確認。本番問い合わせのテスト送信は実施していない。

以下は再設定時の参考手順であり、今回のインポート・公開は完了している。同じ追加ファイルを再インポートしてタグを重複させないこと。

1. GTM-PBWXLDXGの管理から「コンテナをインポート」を選ぶ。
2. `gtm-funnel-additions-20261202.json`を読み込み、「統合」を選ぶ。「上書き」は選ばない。既存Googleタグ・送信成功・診断完了を維持する。
3. 同名設定がすでにあれば変更一覧で重複を確認。新規イベントタグ1個と、完了時の導線帰属用タグ1個が追加される想定。
4. プレビューで社長不在ページ→相談→実入力→次へを確認。既存の成功イベントを再度同名で送らない。
5. GA4 DebugViewまたはリアルタイムで受信確認後に公開する。テスト送信には同意したテスト情報を使い、通常の問い合わせメールが送信される点に注意。

送信成功時の追加イベント名はnexus_contact_complete。既存のcontact_form_submit_successと二重にキーイベント登録しない。既存の送信成功を主要成果として維持し、新イベントは導線別の診断用に使う。

探索で必要ならentry_source、entry_article、cta_location、step_numberをイベントスコープのカスタムディメンションとして設定する。GA4のカスタム定義やキーイベントの現在設定は未確認。

公式参考:
- https://developers.google.com/tag-platform/tag-manager/datalayer
- https://support.google.com/tagmanager/answer/13034206

## 検証範囲

ローカルの模擬React・fetchで、入力開始の一回制御、未同意時の送信抑止、成功・エラー・二重送信防止を確認する。本番の問い合わせは勝手にテスト送信しない。dataLayerの動作とGA4到達は別の検証として扱う。
