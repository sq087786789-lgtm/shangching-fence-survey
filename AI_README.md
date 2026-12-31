# AI 接手文件

## 接手索引

正式目錄為 E:\GPT\shangching-fence-survey。先看 [現行工作規則](AGENTS.md) 和 [交接現況](HANDOFF.md)。按下表讀相關章節。舊版本的測試、快取和發布紀錄只供追溯，來源清單以 build-handoff.cjs 本次生成的索引為準。

| 任務 | 先查 |
|---|---|
| 勘查、嵌入預覽與工作室 | [架構與資料流](#架構與資料流)、[檔案與函式](#檔案與函式)、[路線與新案操作](#路線與新案操作) |
| 柱位、報價、工法與板材 | [排柱與用量](#排柱與用量)、[核心算法與限制](#核心算法與限制)、fence-materials.js |
| 圖片、PDF、CAD 與分享 | [出圖與配件](#出圖與配件)、[維護細節](#維護細節)、confirmation.js、studio-output.js、reference-drawing.js |
| 舊案、照片、跨裝置 | [儲存與匯出契約](#儲存與匯出契約)、[勘場照片](#勘場照片)、[Drive 整合接手](#drive-整合接手) |
| 驗證與發布 | [接手驗收](#接手驗收)、[部署](#部署)、AGENTS.md 的授權界線 |

## 排柱與用量

- 案件 v1 使用選填 spanMode 和 cutProfile。tail 只調尾跨，equal 全部均分，ends 首尾等長、中間按設定柱距。未選時保留原版均分座標與局部設定柱距示意。設定後線稿與圖面按 bayPlan.at、ratio 繪製，板材、束夾與試切用 groups，摘要用 label。
- 跨數按段長除最大柱距進位。兩端均分時先扣除中間整跨，再平分餘長。僅一跨採全長，完整整除不多加柱。兩門間的段長由內側兩支門柱的柱心起算，不含相鄰門。柱距 3 m 時，33.50 m 有 10 個中間整跨，36.50 m 有 11 個，首尾均為 1.75 m。兩端同款橫通管夾才適用 through170 試切估算，尾夾及轉角另量。
- 立柱、基礎、管帽及配件依實際位置和牆高處理共柱，既有及只裝網不重算新柱。板材段按每跨淨寬核算，板材費另計。牆寬與牆高資料存公尺，畫面用公分。詳查 HANDOFF 的「柵欄訂料」「共柱」與「擋土牆」。
- 選束夾固定才估束夾。postCap=ring 按直線同高頂排每 6 米估一片結合片並進位，未另選管帽的舊 topFix 環帽設定沿用接頭計法。保留手動增減與計價。

## 出圖與配件

- fitting-library.js 用 setUsed 與可見開關決定附圖。只保留「顯示配件圖」，預設開啟，自動帶入當案正用量且有對應素材的配件。確認單與一般工作室提案使用 overviewPages 加在最後，不縮小主資料。無適用圖或關閉時不附圖。
- CAD 保持單頁。上為線稿，中間由 data-fitting-slot 與 drawSingleRowStrip 排一列，下方排規格卡。全案規格分組而不列橫桿支數或配件支數統計。保留底座詳圖、管夾與束夾標註。避免重複附圖。
- 僅使用 assets/fittings/manifest.json 對應的壓縮 JPEG。圖片等比不裁切。一般出圖按 output-compression.js 編碼，手機原生分享沿用實際檔案格式。桌機取 clipboardImage 的 PNG，拒絕時下載。保留逐頁複製、儲存與返回，PDF 經下載／開啟後由使用者選擇分享對象。
- 「目前畫面 PDF」保留當時相機和視角，依畫面選橫直式 A4，等比置中，不拉伸。使用 captureCurrentViewPage 的高解析路徑，與一般提案、CAD 各自驗證。

## 維護細節

依修改主題套用下列約束。後面的日期章節補充實作背景，歷史描述與現況衝突時先查本頁前段、AGENTS.md、最近交接及正式來源。


### 勘查、門與圖面

- 方向｜每段圍籬皆有獨立整列四向小按鈕，按圖面絕對方向；其他角度才出數值，內部仍存相對turn。大門不顯示角度，新建／主動切成大門時turn=0沿前段；載入舊案不默改幾何。其他欄位不壓縮。
- 起始方向｜第一段圍籬上／下／左／右四小按鈕獨立整列，其他角度才展開數值；舊自訂值保留並直接展開。其他欄位不縮寬、不縮字；後續相對角度與大門設定維持原規則。
- 下橫桿｜studio與confirmation兩處railLevels保持同步，下橫桿圖面上移留離地空間（繪圖中心0.18m）。不在客戶圖／規格顯示固定離地數字，不新增欄位，現場判斷施工。網片繼續延伸到地面，0／1排與門框底緣不變，材料與報價不得連帶修改。
- 大門簡化｜門樣式只顯示單開／雙開／推拉門；門轉角UI隱藏而原turn與幾何保留。預設選項有值時隱藏自訂欄，選其他或載入自訂值才顯示。門框尺寸叫管材大小。gateFinish=none/paint/baked與gateFinishColor選填，無時隱藏但保留色名，JSON／3D／輸出保留；不自動計價。現場補充事項下方用siteNoteRows衍生各段note及門基礎備註，不能附加進data.notes造成重複，保留原輸出／studio傳輸的備註邊界。執行主測試、gate-parameters-test及實際手機／PDF核對。
- 大門｜開口是淨開口，改門柱尺寸須保留淨開口，length仍是柱心距；新增門4m淨開口，舊案不自動改幾何。構件樣式直接選單開／雙開／推拉，不重複顯示門型。門柱與門框管材、圓方形狀及自訂厚度獨立；新增101／114常用尺寸。門的材質改選不得覆寫手填厚度。大門基礎保留buried／plate、備註，移除新選direct及depth UI，原案base/depth保留；一般圍籬direct預設與深度欄不變。執行gate-parameters-test、主測試並重建 AI 索引。
- 工作室及CAD資訊採共用specGroups分組卡（菱形網／立柱／橫桿／工法，大門分開），項目數值逐列，高度及入土色彩突出；共享outputFields不能洩漏隱藏值。土面上由實際管長減有效埋深推導，不改案件數量／價格。保留使用者事項與多頁完整輸出。
- 輸出規格一項一列，圍籬用菱形網高、門高單獨門資料，不能再合稱菱形網／門高。gateHeight只是輸出欄，JSON edge.height不改，舊height輸出開關要兼容；管長不寫進料。移除制式底部備註，但不得刪使用者現場事項或改數量／價格。電腦版工作室與線稿「分享圖片／LINE」須複製PNG→LINE Ctrl＋V，不使用手機Web Share作為電腦唯一路徑；拒絕或不支援時下載，保留逐頁複製／儲存。手機保留原生分享與儲存替代方案。線稿分享File在ready前準備，不在點擊時重編碼；不可自動選收件人或傳送。
- 參照線稿須可直接分享圖片／儲存PDF，採同一currentCAD SVG的完整內容，不截手機捲動畫面、不混入3D提案。保留原CAD路段／選項／縮放，出圖返回原線稿；非同步轉檔以cadOutputVersion防止舊圖覆蓋最新選項，準備中不可分享。PDF按鈕稱「儲存PDF」且走下載，不直接PDF Web Share；共用pdfFromJpegs須傳實際畫布尺寸。原SVG／PNG下載及工作室出圖保留。
- 工作室分享由studio-output共用PNG／PDF頁面，手機圖片可直接 Web Share，PDF仍下載／開啟後iPhone原生分享。captureStudioProposal須在finally還原畫布與相機，不改設計／歷史；空設計不出圖、超量規格分頁，不能只截手機窄畫面或省略末段。保留手機常顯按鈕、返回、非零配件、輸出勾選與不支援分享的儲存方式；不得自動選LINE收件人。confirmation須載於reference-drawing之後。驗證studio-output-test及實際PNG／PDF。
- 單／雙開門依現場樣式用一道中橫桿＋直向補強，不再畫門片大斜撐。CAD與3D必須共用reference-drawing.gateFrameMembers，沿用brace鍵及原管形／材質／尺寸；分格僅外觀示意不當裁料數量，推拉門保留原門架／輪組／軌道。修改時執行主測試內的gate-frame-test，核對開門、門高及客戶輸出。雙開中央20mm間隙不應扣到單開門寬。
- 大門不顯示最大柱距，門片高度用可編輯數字（0.5～6m），獨立於門柱管長。舊spacing資料保留供切回圍籬，不能因移除UI而增加門中間柱或改舊案尺寸；一般圍籬的網高與柱距控制保留。
- 網目須區分2英吋／50mm與57mm、3英吋／75mm與85mm，採業主指定名稱與毫米值，不用數學英吋換算覆寫；舊名稱尺寸及正2英吋保留。PVC只有明確改選材質才預帶線徑3.9mm，載入／換段／render不可重設手填值；線徑保留自訂。表單立柱與工法同區，橫桿欄簡化排數／管長但不改資料鍵與計價。此功能驗證為mesh-presets-test.cjs，已納入主測試。
- 高度比例：height為獨立網高／門高，postLength為含埋深整支柱長。一般圍籬網片從0至height繪製，地上柱長postLength減有效埋深；不能以網高拉長柱或以柱長拉高網片。同一正面圖的柱／網／埋深必須等比，正常高度修改不可固定壓成同高，極值整體縮放仍保留相對比例。修改studio及reference-drawing後執行height-scale-test.cjs（主測試已包含），並確認客戶圖片／PDF。

### 計價與案件相容

- 報價｜橫桿依逐段ceil(段長/spacing)×排數計支，10m／柱距2m／上下2排＝10支；railLength僅採購參考。舊每米價保留但不能當每支價，UI不再提供按米橫桿。菱形網／工資整行總米數不足整米進位計價，實際量測、估算與圖面不得改寫。數量與單位分行，不顯示小數點；半台班用½保留原費用。共用fence-materials與studio規格同步，環帽結合片依「排柱與用量」區分新舊設定；執行quote-units-test.cjs（主測試已包含），保留原配件排除與手動增減。
- 客戶輸出以圖片優先：confirmShareImages固定在底部主操作區，confirmSharePdf與confirmPdf放outputOptions內。圖片分享沿用實際 File 格式；不支援／失敗時展開圖片供儲存，取消不重送。PDF仍用原下載／開啟後iPhone分享路徑，不能改回PDF直接Web Share。
- 每段收合狀態只存在segmentOpen UI Map，以穩定id保存，不能寫入案件或改材料／報價。摘要須隨長度／柱距／網目等欄位更新；新增／復原自動展開。手機完整圖預設簡化、設定可再展開，保留放大與返回；overview旗標在帶入後清URL之前保存，不能改勘查表和工作室的資料邊界。
- 報價須清楚列出折讓後未稅、稅金及含稅總額；原客戶簡版保持無價，新增quote模式提供客戶金額摘要。project.phone2是文字電話欄，舊案原電話不可改寫。照片以穩定edge.id對應sitePhotoRefs，在畫布外獨立區顯示；不可擋住圍籬或把照片塞入客戶PDF。跨裝置照片仍靠完整案件載入，3D設計只有索引。
- 簡易圍籬以style=clamp、railCount=0表示，仍有新立柱及菱形網，不能當成meshOnly或existing；隱藏全部橫管欄位，自動配件排除零橫桿段，混合有橫桿段仍需正常算配件。選管材才帶入柱厚（galv=1.8、zinc=1.4），不可在載入或換段時覆寫自訂厚度。立柱／門柱管徑各有選單與可編輯數字，輸出圍籬長度及大門淨開口分列，不得把門淨寬誤寫成柱心距。保留舊案幾何與輸出勾選相容。
- 逐段existing=true為已完成、僅供客戶圖面參照的圍籬／門；材料、網長、門數、基礎、自動配件與按長度施工費全部排除。既有柱位可供新段共用，不重算新柱；手動全案配件／費用不自動刪除。客戶圖及確認單保留灰色既有位置與note；材料CSV排除，完整JSON保留。新建構件須existing=false、note留白，不能沿用既有段的排除標記；不要把existing與仍需施工的meshOnly混為一談。
- 「只裝圍網（既有立柱）」使用逐段meshOnly布林值；只算網長與安裝，不計新立柱、橫桿、基礎或自動管夾。保留原管材設定供切回；客戶輸出與共用線稿須清楚區分既有柱示意及本次供料。混合段共用既有柱不得重算新柱。
- 埋深用選單選擇，可低於50cm；埋入工法10～200cm，底板不埋入（0cm）。舊資料不得無提示修改或丟失；維持JSON匯入相容。
- 怪手只在報價區顯示與計價；各圍籬段不顯示怪手需求，也不顯示勾選段數或舊需求提醒。舊JSON的segments[].excavator保留相容，不參與費用計算。
- 新案件／新圍籬與3D工作室新增構件預設使用單獨埋入（direct），埋深50cm；後續圍籬沿用第一段設定。已儲存或匯入的案件保留原工法，不自動改寫。
- 新圍籬立柱外徑預設48.6mm，後續新增沿用第一段；門柱維持獨立規格（新門預設至少89.1mm）。已儲存／匯入案件保留原柱徑，不自動改寫。

### 確認單與手機驗收

- 確認單直接帶入現場／路段備註；輸出不含勘場照片及照片備註，不要求重填；客戶版只排除價格。相同規格加總、不同規格分列。PNG／PDF須使用同份model；不得自動發LINE，分享由使用者在系統面板決定。
- 確認單上方使用 reference-drawing.js 黑白參照線稿，下方彙總材料規格、工法、地形與注意事項。與工作室共用繪圖核心；調整核心須確認兩邊輸出。案件照片及雲端備份功能保留，確認單不可依賴照片載入成功。
- 手機底部固定「客戶簡圖」、頁首及配置區的「給客戶看簡易圖／PDF」共用客戶簡版。管徑厚度預設只顯示一個選單，選其他才顯示自訂輸入。
- 確認單材料加總只列管材及管長，不含「含埋入」、埋深或工法處數；施工方式與「埋入50公分、土面上150公分」放工法彙整。數量估算與內部報價保留，輸出不可重複改寫案件值。
- 手機勘場表與客戶核對畫面優先：主欄位分組且數值清楚，次要操作可收合但不可刪掉既有功能。客戶預覽維持返回與圖片分享可見，PDF放其他輸出選項，內部價格不混入客戶版；檢查390px版面及iframe隨內容加高／線稿放大後仍可返回。
- PDF主要按鈕用使用者已驗證可用的下載／開啟流程，提示到iPhone PDF預覽下方分享選LINE；不可改回對PDF直接呼叫navigator.share。圖片分享保留，分享收件人由使用者決定。

## 歷次實作參考

## 2026-11-06 下橫桿離地示意

- studio.railLevels與confirmation建立reference時的railLevels，最低橫桿中心示意由0.05改0.18m。這是繪圖位置，使用者明確不要標註提高多少，不可新增對外高度欄位、尺寸線或固定施工數值。實際依現場判斷。
- 0排仍無橫桿、1排仍只有上橫桿；2～4排保留原內插規則。門框仍用獨立0.08m底框，不連帶改門。網片0～height、柱管長與地面／底板位置保持原規則；管夾座標沿用railLevels一起上移。材料數量、報價、資料鍵及JSON版本不變，快取lower-rail-1。
- 本次瀏覽器local8086因保存的網站權限拒絕，沒有改權限或改用其他瀏覽器／連接埠繞行。用實際confirmation.drawings前後產出SVG，以離線Resvg轉PNG核對；主測試通過，既有model的材料／工法／總長前後相同。不能將此紀錄寫成實際瀏覽器／iPhone／PDF下載測試成功。



## 2026-11-06 確認單電腦圖片／LINE

- 使用者明確確認是電腦「給客戶看」選LINE並傳送後未收到。此前桌機clipboard修正僅在studio-output，confirmation.start仍對桌機navigator.share；這次補齊勘查表確認單，不推斷LINE伺服器或客戶帳號故障。
- confirmation.start對desktop用ClipboardItem(image/png)複製、拒絕／缺API下載圖片；按鈕標籤及底部help明確提示Ctrl＋V、看到圖片再送。多頁主鍵只複製第1頁並明示其餘頁，逐頁copy/save保留；PDF流程不變。不要把Promise成功當成送達，也不要自動操作LINE收件人。
- 手機shareFiles預先產生ASCII檔名，canShare缺少時仍可嘗試share。分享前不await重新轉圖，保留取消／錯誤提示、sharing防連點與revision防舊完成回呼污染新報告。clear同時清files/shareFiles，產生失敗不能分享前案。
- 新confirmation-share-test.cjs載入實際start/refresh/event handlers、替換繪圖為確定fixture，涵蓋desktopclipboard/per-page/拒絕fallback、手機PNG／缺canShare／取消／錯誤、重複點擊／舊回呼／生成失敗清空及PDFnative；主測試及AI包已納入。快取confirm-line-1。



## 2026-11-06 大門簡化、備註彙整與塗裝

- componentStyleField對大門僅列gate-single/gate-double/gate-sliding，標籤單開／雙開／推拉門；一般圍籬保留舊選擇。門的turn控制隱藏但資料及幾何不刪除。studio隱藏／停用非門選項，不改保存格式。
- gatePresetField及studio data-gate-preset對門高、柱管長及厚度提供常用值／其他。pipeField與studio管徑數字只在自訂時顯示；匯入非預設值自動展開，選預設不刪其他無關參數；4m淨開口保留規則不變。門框尺寸標籤改管材大小。
- siteNoteRows/syncSiteNotes由segments[].gateFoundationNote與note衍生，放#segmentNotesSummary；標示段號、HTML escaping、即時更新，不把彙整文字append到data.notes。原案件與確認單繼續沿用各欄原資料。既有openStudio去除一般note與excavator的邊界不改，基礎備註照常帶入。
- 新選填gateFinish=none/paint/baked及gateFinishColor（最多80字），JSON仍v1。選無隱藏顏色但保留原字串；studio commitPendingGateOpening/commitEditor捕捉未離欄顏色。gatePaintColor支援常用中文色及#RGB/#RRGGBB，未知字串只列規格；柱／框使用色彩，網子材質仍獨立。油漆／烤漆外觀用同色、規格分開，無自動塗裝計價。
- customerReport、specGroups及confirmation保留塗裝／色彩資料和輸出勾選相容。gate-parameters-test涵蓋新欄位、舊案、自訂顯示、備註不重複及顏色驗證，主測試已包含。快取gate-simple-1。




## 2026-11-05 大門參數與管材

- app的gateOpening是使用者輸入的淨開口（可選新增欄），length仍是原幾何柱心距。setGateOpening依門柱尺寸同步length；gatePostDia改動先取淨開口再更新，gateOpeningValue對舊案按length−門柱尺寸回推。validate會拒絕不一致的顯式淨開口；migrate不擅自改舊案幾何。新增門淨開口4m、柱心4.0891m。design只把幾何及實際規格交給studio，不帶易過期的gateOpening衍生快取。
- studio的setSegmentSpec在改門柱postDia時保留淨開口並resizeSegment，只分離／移動本段B端，鄰段不跟著位移。commitPendingGateOpening及commitEditor處理未離欄的開口；門開口顯示到8位有效小數，不因顯示兩位反覆重算。一般圍籬長度顯示規則保留。applyStyle對已是大門的自訂柱徑不再強制拉到89.1。
- Survey欄位gatePostShape、gateFrameShape、gateFrameMaterial、gateFoundationNote都是選填；門柱仍沿用gatePostMaterial。design對應edge.postShape、railShape、railMaterial、gateFoundationNote，柱材在edge.material。舊資料缺frame材時沿用原柱材；第一次改柱材先固定舊frame材，避免連帶改門框。厚度獨立，gate材料選擇不預帶覆寫1.4／1.8；一般fence原預設規則保留。
- 兩邊component/style選單的gate-single/gate-double/gate-sliding是UI值，保存仍type=gate + gate/gateType。舊gate UI值仍相容，studio舊gateType控制保留hidden供相容，不能再顯示重複門型。
- 大門保留基礎選單buried/plate，只移除新選direct與深度控制。舊direct在survey以「原案工法（保留）」相容，在studio為隱藏的selected原案選項；不改舊base/depth。新門預設buried。gateFoundationNote獨立於段落note，輸出CSV、規格卡及確認單工法。隱藏埋深UI不是刪除原深度，不改fence工法。
- 新gatePostKind/gateFrameKind為規格輸出欄，放在門柱／門框卡第一列，gate不再重複輸出railShape與material。master pipe輸出包含兩個新key，舊material／railShape輸出關閉會連動未明確設定的新key。形狀方管用□、圓管用Ø；3D柱tube使用postShape，門片／推拉門框使用獨立railMaterial。
- gate-parameters-test.cjs納入test.cjs與AI包。涵蓋4m、101/114/custom柱徑、三種門型、未blur輸入、獨立管材厚度、舊steel相容、JSON與實際studio helpers、輸出與escaping。舊測試改用實際edge.a/b（柱徑改動可能分離B端），不再假設門永遠nodes[1]/[2]。新增門的原3.91期望已改4.00。

統一工具入口是 `tools.html`，唯一工具清單是 `tools.json`，由 `tools.js` 安全建立連結。新增／修改入口只更新這份清單，各工具仍在各自儲存庫維護。Render進銷存的 `public/tools.html` 僅轉址；新版工作室要連 `studio.html`，舊版已從入口移除，請勿重新加入。不要將工具入口統一誤做成案件或資料庫合併。

接續前先讀 [HANDOFF.md](HANDOFF.md)，核對本機與正式部署狀態、正確工作室網址及待驗證事項。

## 2026-11-05 同案更新與共用資訊卡

- app.fresh/migrate補caseId，cloudCase={parentId,folderId,revisionId}記錄雲端來源。完整JSON會保存此連結，resetScene通知Drive重畫狀態；saved回呼只在當前caseId等於開始存檔的來源caseId時綁定，避免非同步儲存誤綁另一案。Save As生成新caseId，原案保留。舊JSON無ID仍可載入。
- Drive根案件維持sqKind=survey-case，sqCurrent/sqPrevious指向案內資料版本；首次完成才sqComplete=yes。新版子資料夾sqKind=survey-revision、sqOwner=案件ID，完整JSON／去內部備註3D JSON／照片及說明全部上傳完再完成子版，最後切根指標。備份不刪除；根名稱保留首次姓名地點時間，不因每次儲存新增頂層案件。legacy表示舊版資料直接在案根；loadPrevious將來源資料附上當前revision，允許取回後重新儲存同案。
- 只用drive.file，權杖記憶體；目錄、caseId、權限與revision先驗證，完稿前再查revision，有HTTP ETag才附If-Match。這是過期編輯防護，不是完整多人原子鎖；未實作跨裝置合併。無連結但同caseId已存在時拒絕盲寫。上傳／提交回應不明確時要求重新載入確認，不宣稱雲端一定未更新。
- createDriveMock模擬真實multipart位元組／appProperties合併／分頁／ETag；drive-test涵蓋更新同根、上一版、刪除照片隔離、失敗、舊格式、Save As、錯誤parent及過期revision。本機8082以mock接入真實index UI完成首次保存→修改→同案保存→載入上一版與最新版→另存新案→重整再更新。**沒有實際Google登入或私人Drive寫入，不得將模擬測試當雲端實證。**
- reference-drawing.specGroups是CAD SVG與studio Canvas共同分組入口，複製displayRows不改原資料。橘框米底、灰標籤深藍值，高度紅、土面上／入土橘；大門分開門片／門柱／門框。管長、間距統一簡稱；有效埋深依底板0計算，depth隱藏時不能推導顯示postAbove。舊未知欄保留在工法，不遺失。CAD藍色圖例會區分既有柱／地面／地下段。
- captureStudioProposal帶cardSections，rows只保留配件及手填事項，避免規格重複。renderPages按兩欄卡列分頁、跨頁重複段標題，原rows-only呼叫相容；圖面最大高520px保持比例。Clipboard／原生手機圖片分享、PDF儲存路徑與返回保持既有功能。確認單仍用原彙總版型；本次主要修改工作室／參照線稿資訊。
- 實際下載圍籬線稿PDF1頁、雙開門線稿PDF1頁與3D提案PDF2頁，Poppler渲染人工確認無重疊／裁字，大門獨立頁。測試前8082資料已還原，viewport重設；8080與正式私人案件未改。本地證據work/cards-*.pdf／png與cloud-update-mobile.png不入公開repo。快取case-cards-1。

## 2026-11-05 規格分列與電腦圖片複製

- specColumns將height稱菱形網高(m)，新增只供輸出的gateHeight／門高(m)；specRows依構件只填其中一欄，edge.height及JSON格式不改。gateHeight未明確設定outputFields時沿用舊height開關，兼容舊案。customerReport另回displayRows，displaySpec將單位移到數值旁，長度去無意義尾零，門框與橫桿名稱依構件分開；原columns／rows仍供CSV，沒有修改數量或價格。
- reference-drawing用displayRows繪製逐列「項目／數值」表，18px文字、32px列高、交錯底色；每項data-spec-field標示穩定鍵。只有selected edge的規格，正／平面與圖面高度比例不改。無displayRows時仍兼容舊report介面。線稿最底部制式說明刪除；studio imageSpecLines每項一行、總量分行，移除自動估算備註及頁腳制式說明，保留實際e.note／既有施工範圍。
- fence-materials僅材料名稱「橫桿（管長Xm）」及文字改管長，rateKey／分組／逐段跨數×排數算法不變。confirmation僅共用gateHeight的舊height映射及移除HTML／Canvas最底部制式備註，實際現場注意事項及價格邏輯不改。
- 使用者確認分享失敗是**電腦版**，工作室與線稿兩個按鈕都不行，名稱須保留「分享圖片／LINE」。studio-output依handheld判斷：電腦以ClipboardItem(image/png)寫入圖片，提示Ctrl＋V貼到LINE，絕不自動送訊；多頁主操作先複製第1頁並提示其餘逐頁複製，頁下提供單頁複製鍵。無clipboard API／被拒絕改下載該頁，提示拖進LINE電腦版。手機仍用圖片 Web Share，取消不重送。
- 線稿ready前由studioOutputController.prepareLinework預先完成PNG／JPEG／PDF與ASCII分享檔名；cadSharePacket與cadOutputVersion同步清理，點擊不重新編碼以保留使用者啟動資格。出圖dialog新增studioOutputSaveImage，手機失敗可獨立儲存。原生分享busy／revision防止重入及舊回呼改新圖狀態；PDF仍走儲存下載。
- studio-output-test涵蓋實際mixed sample的分別高度、每欄一列、單位／管長、舊開關、資料不變、現場事項保留及無制式footer；另外測cached packet不重編碼、ASCII分享名、儲存圖片、電腦clipboard成功與拒絕下載。官方PNG剪貼簿API參考：https://developer.chrome.com/blog/web-custom-formats-for-the-async-clipboard-api 。快取spec-clear-1涵蓋studio output／reference／materials／confirmation、app iframe與index對應script。實際發布與驗證見HANDOFF。

## 2026-11-05 參照線稿直接分享

- 使用者補充是在參照線稿畫面出圖，並要求稱「儲存PDF」。cadDialog上方cadShareBar固定保留cadShareImage與cadSavePdf，原SVG／PNG下載照舊；工作室原出圖亦保留，PDF文字統一改儲存。cadOptions以class限制高度，不能再依nth-child(2)，避免新增分享列後手機設定區擠掉圖面。
- refreshCAD只產生一次currentCAD SVG，預覽與prepareCADShare使用同一字串。studio-output.lineworkPage將完整SVG等比置入2240×3168白底A4頁，不截手機捲動區，不額外加入3D圖或另一份規格。保留目前路段、局部／全貌、正／平面、網線、尺寸、規格勾選；縮放只改預覽，不影響完整輸出。
- raster非同步預先準備，cadOutputVersion遞增拒絕舊結果；準備中／失敗停用兩個分享鍵，close釋放canvas並取消舊revision。新頁ready後才允許點擊，studioOutputController.openLinework共用PNG／PDF生成、下載與原生圖片分享。PDF必須傳實際canvas尺寸給pdfFromJpegs，不能沿用1120×1584預設造成影像解碼尺寸錯誤。
- 出圖dialog疊在cadDialog上，返回文字為「返回參照線稿」，不關閉原CAD／改路段或zoom；工作室原提案仍返回工作室。圖片／PDF內容同頁，存檔名含案件名、第N段及參照線稿；iPhone用下載後儲存到檔案，不能改成PDF navigator.share。圖檔／案件不上傳。
- studio-output-test新增完整圖等比範圍、來源類型／檔名／返回、PDF與PNG分流、快速換設定舊結果隔離及close釋放；原回歸保留。快取cad-share-1同步studio CSS／JS、app iframe與index app。實際發布見HANDOFF，實體iPhone／LINE未重測。

## 2026-11-05 工作室直接分享

- studio-output.js/.css負責客戶出圖dialog與1120×1584分頁。桌機image／studioPdf、手機mobileShareImage／mobileStudioPdf共用prepare；圖片按鈕同步capture／編碼，再於同一點擊直接呼叫navigator.share 圖片 File 列表，盡量保留iPhone使用者啟動資格。失敗或不支援保留圖片及下載連結；AbortError只顯示取消，不自動重送。只能由使用者選LINE及收件人。
- PDF沿原iPhone已驗證的download/open route，物件URL存活60秒，沒有直接PDF navigator.share。confirmation.js僅將既有pdfFromJpegs公開在surveyConfirmation，供工作室共用；原勘查確認單start、資料與分享流程不變。載入順序必須reference-drawing→fence-materials→confirmation→studio-output→工作室inline，否則confirmation建立共用線稿時會失敗。
- captureStudioProposal先commitEditor，空設計不出圖；固定1000×650邏輯畫布／1500×975像素，fit(undefined,300)輸出全案，保留目前立體／平面與方向，不沿用手機窄畫布或使用者放大裁切。finally還原W／H、像素尺寸、showDims／showControls、scale／pan／center與原圖，不能改案件／歷史。fit新增maxScale預設90，不改一般看圖；showControls=false不畫編輯端點、橘線與吸附文字。
- imageSpecLines第二參數compact=true只在新工作室分享使用，移除零用量配件，仍保留非零／手調配件、相關估算說明、備註、既有段與outputFields。原預設／CSV規格不變。PDF與PNG以同一批canvas頁面產生，不含照片或內部價格；內容過多分頁，不縮成不可讀小字。
- studio-output-test.cjs納主測試與AI來源包，覆蓋分頁／末段保留、PNG分享／PDF下載分流、不支援／取消／失敗、空capture、圖面與相機還原及零配件篩選。快取studio-share-1同步index app／confirmation、app的studio iframe；新studio-output.css／js必須發布。實體iPhone與LINE仍待使用者實機確認，不能以內建窄版當實機。

## 2026-11-05 實物格柵門片

- reference-drawing.js的createFenceReference回傳gateFrameMembers(width,e)，提供門片局部座標的一道middle及多支vertical；CAD與studio.panel共用，不能各自維護另一套斜撐。單／雙開且brace=true才有格柵；brace=false保留外框與網，sliding沿用原圖形及五金。UI改稱「門片補強」，資料鍵／格式不變。
- 直向分格ceil((門片寬−1e-8)/0.6)，至少1、最多40跨，處理浮點邊界與超大門寬性能；中橫桿在0.08m到height−0.025m之間的中點，直向補強同範圍。中橫／直管徑暫依外框0.8／0.65比例示意；這些是外觀參照，不能直接當裁料表或變更估料與報價。保留原railShape／railDia／material，不憑照片猜實際管材規格。
- drawGate只有雙開才扣中央20mm間隙，單開不再多扣2cm，對齊CAD原本的單開淨寬。兩側各30mm、離地80mm、門高／門柱管長與開啟方向／角度仍獨立；推拉分支不改。
- gate-frame-test.cjs納入test.cjs及build-handoff.cjs，驗證共享格柵、尺寸比例、窄門／浮點／極寬上限、CAD無大斜撐、實際panel／drawGate開門與管形、停用補強、推拉門不受影響與輸入不變。快取gate-grid-1須同步index、app內studio iframe及studio共用reference script。
- 照片只用於外觀參考，未放入公開repo。HANDOFF記錄實際發布與手機驗證，不能以本機測試當成實機iPhone／LINE通過。

2026-11-04大門尺寸欄修正：app.render的gate不產生spacing欄，height用數字input（0.5～6m、step0.01），圍籬仍用原網高及柱距選單。資料鍵height／spacing均不刪除或遷移，舊spacing保留供切回圍籬；大門計數原本就僅兩端柱。design／3D／確認單沿用height，門柱postLength仍獨立。此次只改app與index的app快取gate-height-1，既有studio支援自訂門高且會隱藏spacingfield，不需修改。

## 2026-11-04 線徑與網目選項

- app.meshOptions加入2英吋／50mm、57mm與3英吋／75mm、85mm四個獨立名稱，分別映射50／57／75／85數值。新段預設2英吋／50mm；保留舊2英吋=50、3英吋=75別名供舊案，只有目前舊名會加原案mm選項，不丟棄或改寫原尺寸。4英吋及正2英吋50.8仍保留。名稱為業主採購規格，不可用英吋換算覆蓋57／85。
- wireField提供2.6／3／3.4／3.9／4／5及other自訂1～6mm，實際data-key仍wire；wirePreset僅UI不存進案件。選other只顯示自訂欄，不先改資料，數字change沿用既有validate。setMeshMaterial只有明確從其他材質改選pvc時帶3.9，讀取／render／同材質重選不重設自訂值；studio.setSegmentSpec採相同規則。
- segmentSpecs集中產生菱形網規格、立柱與工法、橫桿分組；基礎及埋深移到立柱旁，gate用門柱與工法／門框，meshOnly不出新管材工法與橫桿。排數與管長只簡化標籤，railCount／railLength及按跨計支、規格分組、價格鍵均不改。
- design原樣攜帶wire／meshChoice／mesh；studio.meshSpecification識別四個新精確名稱，CSV／圖片不會退回錯誤網目。完整JSON／Drive沿用原序列化。mesh-presets-test.cjs納入主測試及AI來源包，涵蓋PVC預設／自訂、舊PVC保留、4種精確網目、正2英吋、JSON／3D／客戶輸出／第一段繼承及實際studio setter。
- 網目規格的實作與相容性見 mesh-presets-test.cjs。

## 2026-11-04 獨立高度與繪圖比例

- 沿用既有height（網高／門高）、postLength（含埋入的整支管長）、depth及base，沒有新增或遷移資料欄位。app將圍籬height標籤明確改成「菱形網高度」，門片仍用門高；studio顯示「菱形網／門高（獨立於柱長）」。地上柱長維持postLength−burial，plate的burial為0，不能用網高覆寫柱長。
- studio.panel一般圍籬網片範圍由舊0.05～height−0.025改成0～height，與標註網高一致。gate本體原框架間隙保留，橫桿／扣件排位不變，配件數量與報價不受影響。renderPost仍獨立使用postAbove。
- reference-drawing.cadSVG採同一scale繪製地上立柱、埋深、網片與寬度。一般比例上限135px/m，寬度870px／極高尺寸540px上限才整圖等比縮放；不再每次以205px固定最高處。ground及面板高度隨實際最大高度調整，防止長柱超出畫框。一般圍籬mesh矩形使用ground到ground−height*scale，data-mesh屬性供實際幾何驗證。
- 所有客戶HTML／PNG／PDF與工作室參照線稿共用此核心，輸出標註說明改為同視圖等比。兩張輸出在不同頁面或容器內仍可能整體縮放，但同圖柱高／網高／埋深的相對比例不變。
- height-scale-test.cjs已納入test.cjs及AI來源包，驗證CAD實際矩形比例、改柱不改網、改網不改柱、共地面、底板／埋深／短柱／10m極值，以及實際studio.panel/renderPost函式的輸出座標；不依賴另一份假繪圖函式。index與app嵌入圖及reference快取版本height-scale-1；發布不能漏reference-drawing.js與studio.html。

## 2026-11-04 報價整數數量與依跨計支

- 使用者最新明確要求覆蓋先前依進料管長計支規則：`railGroups`數量=sum(各段ceil(段長/spacing)×railCount)。例10m／柱距2m／2排＝10支；12m／柱距3m／2排＝8支。`railLength`保留為採購參考，不決定安裝支數；規格群組及`railPiece_管長_外徑_厚度`單價鍵保留，原每支價不丟失。
- 共用fence-materials.js提供survey／studio／confirmation數量；環帽上排每跨一支，結合片見「排柱與用量」的新舊環帽規則。零橫桿、meshOnly、existing及gate本體排除自動量，手動accessoryAdjustments保留。studio.specRows的railPieces同步改依spanCount(length,spacing)×排數。
- `fresh/migrate`標示`railQuantityBasis='span'`，design傳輸也帶此欄。railPricing統一piece；舊缺省／length由migrate存previousRailPricing='length'後改piece。rates.rail元／m仍保存在檔案，但lines不再使用，不可當元／支。每支價依rates[rateKey]，缺少用rates.railPiece，預設0；舊每米案UI提示核對。UI取消舊按米選項。
- `wholeMeters`用ceil(max(0,n−1e-8))，只在lines的mesh／labor將整行總數進位；不可逐段各自進位，更不能改segments[].length、estimate().mesh／total或design節點。quote、CSV及內部報價使用lines的整數計價量；網高仍不乘入數量。報價上方metrics顯示計價米數並改標題。
- 報價表qtyValue及qtyUnit分行；一般量為整數，quantityText保留半台班為½／1½等分數，實際台班數與費用不進位。單價input可保留小數；此需求不刪掉管徑48.6、厚度1.4、網高1.5等必要規格精度。
- 客戶材料表及工法保留量測實值，橫桿為跨數支數；若實際網長與整米計價數不同，priced報表增加整米進位計價說明。無價簡版仍不含價，照片仍排除，圖面比例沿用高度修正；PNG／PDF用同一model。
- quote-units-test.cjs已納入test.cjs及AI來源包，覆蓋10米5跨10支、進料管長不改數量、環帽跨接頭、10.5計11、跨段合計後進位、實際長度不變、qtyValue不含小數點、半班、原米價隔離及JSON。material-test.cjs更新舊模式預期。快取span-quote-1；發布不可漏fence-materials.js／studio.html／confirmation.js。

客戶圖片優先：index.html將confirmShareImages移到confirmBackBar，confirmSharePdf移入outputOptions，保留原ID及事件；style.css的主按鈕樣式改指向confirmShareImages。分享沿用已產生的圖片檔，不支援或失敗時showImages展開並捲到圖片，AbortError不重送；PDF兩按鈕仍走download(pdf)，不可為了改位置而改成直接PDF navigator.share。確認單模型、圖片／PDF內容與原資料不變。index的style／confirmation快取版本為image-first-1。

手機大圖／收合：app.js的segmentOpen為以穩定segment.id索引的記憶體Map，只管details.segment.open；不放入data或JSON。render保留Map，resetScene清除，新增／復原呼叫showSegment自動展開。原生toggle使用capture事件記狀態；segmentSummaryText供render與欄位change共同更新摘要，避免長度／柱距改了卻顯示舊數字。beforeprint展開、afterprint復原。

mobile-view.css在studio的scene-photos.css之後載入，850px以下預設隱藏次要資訊、保留看圖控制；mobile-tools-open顯示原設定，setMobileTools不改設計或歷史。勘查表overview按鈕透過原transfer附overview=1，工作室必須在history.replaceState清查詢前捕捉requestOverview，帶入完成後才toggleCanvasFocus。embed不顯示手機導航，desktop不受手機簡化影響。資料／數量／照片規則沿用；版本修改須同時更新app的iframe快取參數與index的JS/CSS參數。

2026-11-04：`project.phone2`是第二組電話，migrate補空字串；phone／phone2為最多60字的文字，不轉數字。`confirmation.model/build`第二參數支援舊boolean及`customer`／`quote`／`internal`；customer仍無價格，quote只列雜項折讓及net／tax／total摘要且使用簡版線稿，internal保留詳細價格。HTML／Canvas／PDF共用model，金額來自quoteSummary，不重算另一套稅。

`scene-photos.js/.css`為勘查與工作室共用的獨立照片面板。`design().sitePhotoRefs`只有id/name/caption/segmentId，影像由既有`photos.js`的唯讀read(id)取IndexedDB，不能把dataUrl塞進傳輸packet或PDF。段落以既有edge.id對應；工作室新增圍籬清除沿用範本的id，避免誤帶舊照片。缺少影像、孤兒路段、切換案件與非同步過期讀取須安全處理；面板用textContent建立文字，不插HTML。原`confirmationSnapshot`仍清空photos，model不帶sitePhotoRefs。照片面板不參與材料／價格／幾何，放大圖面模式暫時收起照片。

`quote-photo-test.cjs`涵蓋三種報表模式、電話相容、折讓與0%稅、照片穩定關聯／篩選／讀取失敗／舊讀取取消／返回及輸出隔離；由test.cjs一併執行。一般報價PDF線稿高度最多400px（1120px畫布），給三項金額留空間；無價簡版不受此限制，內容過長照常續頁。

這是完整可執行的手機圍籬勘查工具，不只是展示畫面。從 ai.html 讀取 README、原始碼索引、單一檔案及完整原始碼 JSON 即可重建。

## 架構與資料流
index.html、style.css 與 app.js 負責勘查草稿。estimate() 和 lines() 試算，schedulePreview 合併 250 ms 內的更新。studio.html 的同源 iframe 驗證 origin、source 與幾何後顯示。
開啟即預覽，後續變動自動更新。apply 按鈕與狀態隱藏，保留內部綁定。另開工作室後的編輯不自動回寫勘查表。

## 檔案與函式
- app.js：fresh/seg 預設；migrate 舊資料補欄位；validate 範圍檢查；render 表單；design 幾何資料；estimate 材料；lines 報價項目；quote 總額計算；update 儲存及摘要；sendPreview/schedulePreview 與確認按鈕處理即時圖面。
- studio.html：既有單檔 Canvas 工作室。window.fenceStudio 暴露 getState、validate、stats 等；父頁訊息 type=sq-survey-design。
- 推拉門直接拖曳：`slidingGateSpan`依slideOpen／direction算門片位置，`beginSlidingDrag`／`moveSlidingDrag`按畫面投影軸計算0–100%；`finishSlidingDrag`一次寫入復原歷史，pointercancel還原快照。只改slideOpen，不能移動門柱或調整長度。端點圈圈優先命中；平面推拉鈕避開端點。fit預留全開範圍；showControls控制操作鈕，嵌入預覽及客戶PNG不顯示。雙開／單開門保留原角度規則；示意滑輪與軌道不新增配件估價。
- test.cjs 透過 VM 載入計算部分，測實際數量與資料；非完整 UI 測試。

## 儲存與匯出契約
localStorage key：sq-field-survey-v1。
完整資料 format=sq-field-survey，version=1，meshQuantityUnit=m。
project：name/client/phone/phone2/address/date；conditions：ground/access/slope/demolition/boundary/utilities；notes 自由備註。
segments[]：length(m)、turn(相對前段角度；第一段絕對方向)、height(m)、spacing(m)、wire(mm)、mesh(圖面近似mm)、meshChoice(採購名稱)、meshMat、base、depth(m)、railCount、postDia(mm)、type、gate、angle、excavator、note。
base：plate 底板、buried 混凝土埋入、direct 單獨埋入；舊案保留欄位 excavator 不參與計費，可存待確認／需要怪手／不需怪手。
rates：mesh(元/m)、post、rail、plate、buried、direct、gate、labor。pricing：extra/discount/tax/excavatorShifts/excavatorRate/excavatorTransport。
完整匯出另外含 design/estimate/quoteLines，均可由來源重新計算，不要把舊匯出的小計當作真實來源。
幾何 format=sq-fence-design，version=1；nodes x/z公尺，edges a/b端點索引。朝向0°東、90°北，z減少為北。

## 核心算法與限制
簡易圍籬為既有style=clamp與railCount=0，不增資料版本；需有新立柱及網量，沒有橫桿／自動管夾，混合計算不可把零橫桿段當全案配件的排數來源。工作室postDia／thickness是選取段實際柱規格，門柱使用獨立UI控制器映射同一段的實際規格，不改其他圍籬。
勘查表segments新增可選gatePostDia、gatePostThickness、postMaterial、gatePostMaterial：門柱明確選值優先；舊案未提供時沿用舊門柱至少89.1的繪圖回推，migrate不覆寫舊資料。design把選取角色換算成edges.postDia／thickness／material，再移除表單角色欄位；原始完整勘查JSON保留獨立欄位。材料選擇與自訂厚度分開，不能把2mm錏管因厚度改判鍍鋅管。表單gateOpening為淨開口輸入，轉存原length時加門柱外徑，原length仍為柱心幾何。
工作室輸出length只列圍籬長度，gateWidth只列門淨開口；門柱另有gatePostDia／gatePostThickness／gatePostLength輸出鍵（這些輸出鍵不是工作室幾何來源）。新輸出鍵未設定時繼承舊length／postDia／thickness／postLength勾選，避免舊案隱藏的資訊重新出現。共用CAD門淨寬尺寸線取門柱內側，不改實際節點；客戶確認單的門柱材質／厚度以實際選取角色列出，未知厚度仍標待確認。
`segments[].existing`／`edges[].existing`缺省false；true表示整段已完成、只供位置參照，優先於meshOnly。既有段排除本次total／mesh／rail／gates／新增柱與基礎、自動配件及length-based labor；其已有柱位亦排除相接新段的新柱。全案手動加減及費用仍保留。note為最長20000字串，客戶圖及確認單保留既有名稱與備註，材料CSV排除。JSON完整保留以便編輯；新增段不繼承existing及note。customerReport提供rowIndices對應原段索引，CAD查選取規格不得直接用過濾後rows[index]。客戶簡版若含既有段，必須同時繪全案平面位置，不能只畫新段局部而遺失既有位置。
`segments[].meshOnly`／`edges[].meshOnly` 為可選布林值，缺省或舊檔為false。true只適用圍籬（type=fence／style=clamp），表示只裝圍網並沿用既有立柱；網量與安裝長度照算，不計新立柱、橫桿、基礎或自動管夾配件。原管材、工法與橫桿排數保留供切回一般圍籬，計算與繪圖須優先判斷meshOnly，不能只看railCount。混合配置若新段柱位落在既有柱位，也不重複計新柱。客戶規格須註明既有立柱、留空新管材與基礎尺寸；3D與共用線稿以虛線示意既有柱，不標新管長或埋深。
圍籬跨數與柱位見「排柱與用量」。大門只用兩端柱。菱形網算施工網長，排除門、既有和板材段，包含只裝網，不乘高度。橫桿依適用段的跨數乘排數計支，長度另計。單獨埋入／混凝土／底板按接點計處，交界與共柱工法需覆核。
橫桿依規格分組，配件保留 part_* 單價。怪手只在全案計 excavatorShifts × excavatorRate。舊案非零 excavatorTransport 保留計價及明細，新案零值不列，不恢復輸入欄。保留 extra、折讓、稅及總額。正2英吋和2英吋名稱需區分，耗損及未列扣件另估。
200段、單段5000m、總長20000m上限是試算工具效能限制。大案3D可能很細小，不是結構設計圖。
安全：表單插入HTML先經esc，匯入有大小與格式限制，postMessage只接受同源父頁，雲端僅由 drive.js 手動觸發，授權範圍為 drive.file。

## 接手驗收
1. 長150m高1.8m的網量=150m，改高3m仍150m。
2. 門段不算菱形網長度。直線連段共用柱。
3. 開啟與載入即有示意圖，修改後自動更新，不依賴確認按鈕。
4. 150m以上可套入；多段任意左右彎折保留。
5. 50cm埋深、四種網目、怪手與direct匯出後載入不丟失。
6. 390px寬度無整頁橫向溢出，底部切換與表單操作可用。
7. 修改原始碼後重新執行 build-handoff.cjs，保持 ai-source.json 與 ai-manifest.json 的hash同步。

## 部署
GitHub Pages main/root，所有資源採相對路徑，支援 /shangching-fence-survey/ 子路徑。不需 npm install。先測試再生成AI索引並提交；確認 Pages 成功後回報。不要把私人 Sites manifest 或 Git 憑證加入專案。

## 路線與新案操作
每段備註下方的 data-insert-fence 按鈕呼叫 insertSegment('fence',目前索引)，直接在該段後插入圍籬，render 後 showSegment 捲到新段，沿用即時預覽與自動儲存；後續段落及穩定 ID 不變。insertSegment(type,after) 可末尾或指定段後插入圍籬／門，新增 fence 用目前第一個 type=fence 的段落作範本（沒有時用 seg()），連 length 也帶入；高度、柱距、柱徑、線徑、網目、材質、橫桿、基礎、埋深一併複製。每次插入使用獨立資料與新 ID，turn=0、note留白，不回寫既有段落；第一段修改只影響之後新增的圍籬。門仍沿用最後圍籬規格，預設4m且柱徑至少89.1mm；不自動切割前一段，若要保持總長須自行調整。removeSegment/restoreSegment 保留最近刪除段的位置與規格，復原時不覆蓋後續表單編輯。blankDesign 一段10m圍籬；backupAndReplace 先成功寫入 sq-field-survey-previous 再換案，resetScene 清除確認狀態，由即時預覽更新新案圖面；取回上一案會與目前案交換。新設計自動顯示預覽，確認狀態重置。圍籬用四向鍵，選其他才顯示角度，門沿用原幾何。

## 勘場照片
photos.js（先於app.js載入）管理window.photoLibrary，IndexedDB sq-field-photos / images存 id→JPEG dataURL。data.photos保存{id,name,caption,segmentId,width,height,addedAt}，segments.id為穩定ID，插門不重用ID，刪除路段不刪照片。migrate為舊案補photos=[]與segment ID。JSON匯出expand會嵌入dataUrl；匯入先validatePhotos限制類型／20張／文字及dataURL上限，再原子IDB寫入，以新image id避免覆蓋其他案圖片，成功後才換目前資料。15MB匯入上限。新案／上一案保留照片索引；移除照片只移除目前案參照，保留影像供復原和上一案，暫無孤兒資料清理。不得把真實照片提交GitHub。壓縮使用Canvas，最長1600px，JPEG最多480000字元base64，無法讀取HEIC時請轉JPEG。照片只是現場參照，不自動定位、測量或改變3D幾何。列印含照片與文字備註；CSV及純3D設計檔不含照片。

## 勘查表帶入完整3D工具
openStudio 按鈕先 validate 表單及埋深，將 design() 去除段落內部備註及怪手需求，經 studio-bridge.js 存為本機一次性 sq-survey-transfer-<token>，同頁導航 studio.html?survey=<token>，不靠彈出視窗、不把案件內容放在URL，也不上傳伺服器。橋接檔檢查格式、24小時效期及尺寸，接收端再用工作室 validate 檢查設計。成功帶入前先將現有工作室設計備份至 sq-survey-studio-v1-before-survey 並保存新設計，然後替換畫面；支援按鈕交換恢復與復原。成功後刪除一次性資料並清除query；失敗保留工作室原圖並顯示錯誤。
逐段設定、網目名稱及單／雙開 gateType 保留，客戶PNG與CSV網目顯示名稱（工具修改毫米值後會退回實際mm），工法區分單獨埋入。菱形網統計及客戶圖片為不含門的長度公尺；保留舊outputFields.area鍵以相容，但其意義改為網長。正2英吋50.8mm可通過輸出欄位驗證，長段座標與長度輸入支援原表單上限。工作室管厚、橫桿管徑等仍為design()預設，出圖前須核對；配件估算有既有規則與限制。照片、內部備註、客戶電話、地址、報價不會帶入此圖面；需報價時由勘查表另行匯出／列印。

怪手只在報價區顯示與計價；各圍籬段不顯示怪手需求，也不顯示勾選段數或舊需求提醒。舊JSON的segments[].excavator保留相容，不參與費用計算。

新案件／新圍籬與3D工作室新增構件預設使用單獨埋入（direct），埋深50cm；後續圍籬沿用第一段設定。已儲存或匯入的案件保留原工法，不自動改寫。

新圍籬立柱外徑預設48.6mm，後續新增沿用第一段；門柱維持獨立規格（新門預設至少89.1mm）。已儲存／匯入案件保留原柱徑，不自動改寫。

## Drive 整合接手
- drive.js：GIS token client + Google Picker + Drive REST v3；createStore 可在 Node 用模擬 fetch 測試。drive-config.js 僅公開瀏覽器設定；任何 client secret／token 禁止寫入來源及 AI manifest。
- app.js fullSnapshot() 在 await 前複製表單並計算衍生資料，再透過 photoLibrary.expand 嵌入照片；restoreSnapshot() 先移轉並驗證、原子寫入照片，backupAndReplace 成功備份目前案才換案。JSON 匯入與雲端載入共用此路徑。
- 只按儲存時上傳。2026-11-05起使用同一案件根資料夾＋案內staged revisions；全部成功才更新sqCurrent及sqPrevious，清單只查已完成案件，支援下一頁。中斷不刪舊版本。詳見本文最新同案更新章節。
- 權杖只在記憶體，Google操作只用 https://www.googleapis.com 的固定路徑與 Bearer header，雲端ID限制字元避免路徑／查詢注入。照片及JSON延用20張/15MB限制，載入後由表單validate覆核，雲端衍生小計不可信。
- 根資料夾不硬編碼：使用者以相同帳號從Picker選取，才授予該網站drive.file的存取權。聊天插件的Drive連線不能代替網站授權。只顯示網站建立且完成的案件，不任意掃描整顆Drive。
- 檢查：node --check drive.js、node test.cjs、node drive-test.cjs、node build-handoff.cjs。模擬測試不是Google實際連線證明，發布後仍需實際登入、選資料夾、儲存含照片合成案並載入覆核。

「選取雲端 JSON 載入」可從 Google Picker 明確選取先前手動上傳的完整勘查JSON，不必由此網站建立。選檔後只讀取該檔，驗證大小、內容與照片，先備份目前案才換案；不改寫雲端來源檔。

### 已完成的雲端驗證（2026-10-23）
Google Cloud專案 shangching-fence-survey，Drive及Picker API已啟用；OAuth為外部測試模式，上慶帳號可登入。瀏覽器公開設定已限制來源；Picker Key限制該來源與Picker API。Google登入、選根資料夾、完整JSON雲端儲存均有實際成功結果。獨立合成JSON含1張測試照片：經Picker明確選檔載入，再由網站另存新版本，Drive確認完整JSON、3D JSON、勘場照片子資料夾、JPEG與照片說明均存在且未公開；已從網站版本清單載回含照片案，最後恢復測試前原案。模擬測試另覆蓋中斷上傳不標完成、分頁、無權杖及非法ID。
Google Picker視窗須用fixed置中，避免頁面捲動後視窗跑出畫面；樣式在style.css。不要把全域iframe樣式改到影響Picker。QA時Chrome擴充功能未開本機檔案存取，不能以代理工具上傳照片；以獨立雲端合成檔驗證載入、再存與還原，沒有覆寫既有雲端案件。手機390px無溢出，實體手機Google授權仍待覆核。


## 彙整確認單與iPhone／LINE輸出
頁首輸出確認單自動彙整表單材料、工法、總長、參照線稿、平面圖、地形與現場／路段注意事項，不另填補充。相同材料規格加總、不同規格分列；門長不計入菱形網。立柱接點以座標去重，門柱至少89.1mm；交界工法依先出現段，仍須覆核。客戶版不含價格，內部版附報價。使用者最新要求已取代舊版隱藏自由備註的行為：分享前須在預覽核對現場備註。
confirmation.js model為HTML與Canvas圖片共用資料來源；不把原始案件／報價物件藏入客戶檔。Canvas每頁1120×1584，逐頁編碼並釋放畫布，圖片與PDF均使用同份快照。PDF為JPEG頁面的A4多頁PDF，無外部字型、無第三方轉檔服務；中文字呈現為圖像，不能搜尋選取。按輸出後先產生圖片和 PDF 檔案，再啟用分享按鈕，保留iOS使用者手勢。navigator.canShare(files)可用時呼叫原生分享面板，由使用者自行選LINE與收件人；未支援時提供圖片展開長按儲存、逐頁圖片下載及直接PDF下載。取消分享不自動重送；無自動傳訊或雲端上傳。iPhone實機LINE分享仍需由使用者覆核。

驗證紀錄：材料／共用柱／工法加總、客戶版排除價格與排除照片測試通過；合成案產生3頁PNG與A4 PDF，解析頁數與尺寸正確，並將PDF轉為圖片覆核中文、黑白線稿與分頁。離線SVG轉圖使用Resvg與本機中文字型；正式網站使用瀏覽器原生SVG解碼。本機預覽與GitHub曾受聊天專用網站拒絕紀錄阻擋；GitHub紀錄已經使用者明確核准撤銷，並實測恢復存取。本機預覽限制保留。瀏覽器下載與發布結果以當次GitHub Pages驗收為準；iPhone LINE實機仍待覆核。


2026-10-23 線稿版：確認單上方改為與工作室共用 reference-drawing.js 的黑白參照線稿（圍籬正面局部2跨、全案平面與大門），下方加總材料規格、工法、地形與注意事項。同規格合併展示，尺寸mm／總長m。確認單不含勘場照片或照片備註，不讀取照片儲存庫；照片仍保留在案件與Google雲端備份。app.js confirmationSnapshot() 與含照片的 fullSnapshot() 分開。未由表單實填的橫桿外徑不在確認單標尺寸。發布時須同步更新reference-drawing.js、studio.html、confirmation.js、index.html及AI索引；iPhone實機分享待覆核。

## 管材規格（2026-10-24）
立柱、橫桿分別選外徑及厚度；常用48.6／60.5mm，支援其他自訂。厚度按業主用語標示1.4mm亞管、1.8mm鍍鋅管，其他厚度亦可填。新段沿用第一段；無橫桿不列材料。JSON、雲端、3D與確認單保留規格。舊案新增欄位保留待確認，不將工具幾何預設視為實際材料；管種名稱依厚度快捷標籤，不代表材料認證。

## 手機勘場與公司接續（2026-10-24）
首次雲端存檔建立姓名｜地點｜台灣建立時間｜案件名資料夾；後續更新同一案件，完整JSON含參數及照片，另有3D JSON及照片子資料夾，歷次資料版本保留案內。另存新案才新增案件根。缺姓名／地點會明確標未填。公司電腦登入相同Google帳號、選相同根資料夾，可搜尋已載入案件的姓名地點日期，較舊版本用載入更多；舊命名仍可載入。手機客戶簡版使用全案路線簡圖，合併材料工法與地形，保留全部交代事項，優先一頁；超量自動續頁以維持可讀。公司完整版保留詳細線稿和報價。照片備份保留，不放客戶PDF。iPhone原生分享及本次命名雲端實際連線另行覆核。

## 客戶輸出返回鍵（2026-10-24）
confirmDialog使用flex固定頂部與底部返回列，只有confirmBody滾動；預覽iframe與展開圖片皆不遮住返回。三個返回鍵共用returnToSurvey：關閉對話框、取消待完成的渲染、釋放輸出暫存並回焦點，案件資料與照片保持原值。Escape保留可用。

## 手機欄位簡化（2026-10-24）
立柱／橫桿厚度與管徑只顯示選單，選其他才出現自訂數值；匯入非預設規格會顯示自訂欄位。底部固定「客戶簡圖」按鈕、頁首與配置區「給客戶看簡易圖／PDF」均直接開啟一頁優先客戶簡版。埋深改選單（10、20、25、30、40、50～200cm等，保留舊案其他數值），底板顯示不需埋入並輸出0cm；切換回埋入工法會取回該段先前埋深。新段單獨埋入仍先帶50cm，可修改。

## 局部參照與師傅討論（2026-10-24）
手機客戶簡版只放第一個圍籬段的局部樣式參照（純大門案用大門），不放平面圖；所有不同規格與事項仍完整彙整，下方提示其他差異依規格。公司完整版維持多種局部參照與總覽。頁首「師傅討論大圖」用一次性本機資料帶入並直接開工作室線稿：選段、局部兩跨、20～600%放大、符合視窗、單段或全案平面、SVG向量下載。放大只改觀看不改尺寸。平面輸出不畫立柱圈；工作室平面只有編輯模式顯示可拖曳端點。詳細討論圖為製作參照，非結構設計。


AI 接手包中的 drive-config.js 是 apiKey 留白的設定範本（configurationTemplate=true），不可直接覆寫既有網站設定；新網站須自行設定 Google Picker Key。ai-source 的範本校驗值依留白內容計算，ai-manifest 仍核對實際網站檔案。


## 立柱總長與局部柱距（2026-10-24）
每段新增 postLength（公尺），代表整支立柱總長，包含埋入部分；新案預設2m，新增段沿用第一段。地上柱長=postLength−埋深，底板用0埋深。圍籬／門高是獨立設定，不會偷偷調整；若管長扣埋深低於圍籬／門高，表單和確認單提醒核對。立柱總長必須大於埋深，可填0.5～10m。
由AI或其他工具產生案件檔時，postLength 直接填實際買的整支管長（例如 2、2.5、3），不要自己用網高加4cm再加埋深去算；現場沒說就填 2 並在備註寫待確認。既有案未填此欄時，才按原圖高度加4cm柱頂餘量及埋深回推，使用前須核對實際管長；扣掉這4cm剛好是0.5m一級的整支管時，載入會還原成整支（2.04→2），其他數值保留。既有3D設計亦相容。JSON、Drive備份、3D、CSV與材料彙整皆保留管長，長度不同分組。
線稿與 3D 的柱高按管長減有效埋深繪製。一般模式下局部兩跨標設定柱距。選擇只調尾跨、每跨均分或兩端均分後，依實際排列標示跨距。全段總長維持原尺寸。

## 確認單去除重複工法（2026-10-24）
材料規格與數量加總只列材料與管長（例如「管長2m」），不重複「含埋入」、埋深、單獨埋入／混凝土／底板固定的處數。工法彙整統一顯示施工方式、埋入公分及土面上公分，例如「單獨埋入，埋入50公分，土面上150公分」。地上長度依管長扣埋深計算；底板不需埋入。相同材料跨工法仍加總，相同工法但埋深或地上高度不同則分列。實際案件參數、基礎數量計算與內部報價不變。HTML、PNG、PDF共用此model；3D規格輸出將管長標題簡化為「立柱管長(m)」。

## 清楚配色（2026-10-24）
介面改為深藍標題、白底欄位、藍色主要按鈕及較深文字，手機維持44px操作目標。3D用淺灰地面、銀灰管材與深灰網線，綠色／黑色網仍依材料設定；管材多邊形加入明暗，遠距地面改5m網格減少干擾，近距維持1m。畫面新增＋／−縮放，置中仍可恢復全案；尺寸、材料代號、價格及案件參數不受配色影響。工作室桌機版使用可用視窗高度，手機保持垂直排列與捲動。CAD共享線稿保留黑白；確認單文字改深灰、頁頂藍色，HTML／PNG／PDF一致。

清晰度覆核補充：帶入與備份說明預設收合，返回與帶入狀態仍顯示。置中改按實際使用端點、地上／地下投影範圍與視窗大小取景，避免長圍籬被過度縮小；不改案件座標。

## 手機勘場與客戶核對版面（2026-10-24）
重點改為手機勘查表：精簡頁首，新增／匯入／匯出與師傅大圖放「案件」選單；案件資料優先，雲端操作與長篇說明預設收合。每段尺寸、立柱網片、橫桿工法分組，主要數值加大，底部「給客戶看」保持明顯。
客戶確認單以預覽為主，底部保留返回與圖片分享，PDF 在其他輸出選項。HTML預覽採手機字級、總長摘要、清楚的材料數量與工法卡片；線稿可點擊放大並水平捲動，不重複生成圖。iframe依內容自動加高，讓外層單一區域捲動。PNG與PDF資料和一頁優先策略保留，價格與照片排除規則不變。無自動LINE傳送；由使用者分享面板選擇收件人。

## iPhone PDF與LINE（2026-10-25）
PDF 用下載／開啟流程。iPhone 開啟後，從系統分享面板選 LINE 和收件人。電腦可直接複製圖片貼到 LINE，複製失敗時改下載。保留手機分享與儲存圖片的選項，不自動傳送。

## 工作室端點與推拉門
在工作室點 A／B 端的圈圈選取端點，或用「分開 A 端／B 端」拆開接點。拖曳時橘圈提示接合位置，放開、改尺寸或增刪路段後，系統會自動接合全圖同牆高、相距 20 公分內的端點，保留大門淨開口。圍籬 B 端已共柱時，長度微調 20 公分內會讓 B 端相連的後續路段一起平移，保留輸入長度和門寬。閉合路線固定 A 端，無法同時保留門寬與輸入長度時會分開接點。拖曳或改長度後若有自動接合，畫面會對照操作前後的立柱總數提示變化，按一次「復原」可連同這次改圖一起退回。開啟舊案保留原接點與橘色提示，可按「一鍵自動接合」或等下次改圖。需要保留間隙時，可在「接點／方向」取消勾選「靠近自動接合」。方向箭頭依平面圖，拖曳轉向時按 Shift 可對齊 45 度。
推拉門採style=gate、gateType=sliding、slideOpen=0～100、direction=±1，單片沿段落方向平移。可從樣式區或門型選單選取，長度欄為門柱內側淨開口。門段不列入圍籬網長及管夾；既有門框/門柱估算不代表推拉軌道、滑輪、導輪、馬達等實際五金清單。參照正面為關閉單片門，平面依開啟程度平移；勘查表也可選推拉門，確認單保持正確門型。工作室修改仍不反寫原勘查表。

## 工作室刪除與快捷鍵
頁首「刪除本段」與右側刪除按鈕共用操作，僅刪除目前選取段，可復原。Delete刪除、Ctrl+Z復原、Ctrl+Y或Ctrl+Shift+Z重做；Mac可用Command。輸入欄位、下拉選單、可編輯文字、中文輸入組字或參照圖對話框開啟時，不攔截編輯器按鍵。不用Backspace刪段；長按Delete不連續刪除。刪除最後一段後按鈕停用，復原可恢復。
