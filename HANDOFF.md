# 圍籬工作室交接紀錄

## 現況與閱讀順序

- 以 [AGENTS.md](AGENTS.md) 核對工作與發布界線，再查 [技術索引](AI_README.md#接手索引)、[使用說明](README.md) 與 [歷史交接封存（2026-12-14 及更早）](docs/handoff-archive/HANDOFF-2026-12-14-and-earlier.md)。
- 快速定位：查柱位看下方 `2026-12-17` 兩端均分、`12-15` 尾跨或均分；查牆寬／板材／底板／管帽／57 mm 網目／目前畫面 PDF 看歷史封存 `12-14`；查工作室 Drive、CAD 單頁配件看 `12-08`；查材料與舊案相容看 `11-07`；查一般輸出配件開關看 `11-06` 自動帶出。
- **維護規則**：`HANDOFF.md` 維持精簡（上限 200 行／10 KB），只保留最近 3–5 筆交接；更早紀錄移入 `docs/handoff-archive/` 封存，確保所有 AI 一次讀完不截斷。

## 當前穩定基準與維護紅線速查

- **分支與基準**：`main`，前次已發布功能基準為 `1169c33`（2026-12-21 合併端點工具列／隱藏狀態列／放大畫布）；本次新增 `2026-12-23` 柵欄圍籬板底離地高度與橫桿上下排高度調整。本機原有 `2026-12-18` 規則整理與交接瘦身變動完整保留。
- **驗證指令**：`node --check app.js`、`node test.cjs`、`node drive-test.cjs`、`node build-handoff.cjs`、`git diff --check`。
- **核心紅線（詳見 [AGENTS.md](AGENTS.md)）**：菱形網按公尺計價不乘高；舊案 JSON 相容；客戶簡版無價；排柱共用 `fence-materials.js` 的 `bayPlan`；Drive 只用 `drive.file` 與 `If-Match` 防覆寫；不提交勘查個資／照片／`work/`／`Run-LocalChecks.cmd`。

## 2026-12-30 發布：室內地面鋪綠、室內／室外牌子加深（AI Hub 的 Codex 改、Gemini 看過，Claude Code 檢查並發布）

- **完成了什麼**　使用者反映室內／室外太難分辨。室內那片地面鋪淡綠色，沒圍成一圈的沿室內側鋪 90 公分寬一條。「室內」改綠底白字、「室外」改深灰底白字，字由 15 加大到 18 px。圍成一圈時「室內」優先放院子中間。參照線稿的牌子同色，線稿不鋪底色。給客戶的圖片同樣有綠地。判斷哪邊是室內、點牌子對調、門的橘色牌子都照舊。
- **用了哪些檔案**　studio.html 新增 paintIndoorGround，在格線前先畫，用 reference-drawing.js 的 groundRegion 決定鋪圈內或圈外。groundLabels 改成先試院子中間再試圍籬旁。app.js 與 index.html 換載入版本 indoor-green-1。直接讀差異與相關函式，未用 CodeGraph。
- **檢查**　15 個測試檔全過，原測試不檢查顏色與鋪色。另以隔離的 Chrome 看過 1440×900 與 393×852：一圈、內外對調、30×3 m 狹長、L 形、一直線、凹形場地的立體與平面，並取樣各角度的地面顏色、點牌子對調、右鍵平移，再看客戶圖與線稿平面圖。
- **風險與待辦**　手機立體圖在院子小、尺寸標籤多時，「室內」牌子仍會用線拉到院子外。「室內」標在圈外時，整個圈外都會是綠色。未用實體手機試，未目視 PDF。原有問題未修：手機尺寸第一次碰圖時，canvas.focus() 會讓頁面捲動，第一下點牌子不算數，第二下起正常，前一版（7d935b7）也一樣。
- **回復**　以 git revert 還原本次提交，執行 node build-handoff.cjs 後推送。交接已改過，AI Hub 的「還原」不再適用。

## 2026-12-30 發布：滑鼠右鍵拖曳平移畫面（AI Hub 的 Claude 改，Claude Code 檢查並發布）

- **完成了什麼**　在圖上按住滑鼠右鍵拖曳就平移，任何操作模式、從空地／端點／線段／門段按下都可以，標室內時也可以。右鍵不選段、不改圖、不標室內、不增加復原紀錄，圖上不跳瀏覽器選單，圖以外照舊。左鍵、滾輪與觸控的程式沒有動。操作提示加「右鍵拖曳平移」，手機也會看到這句。勘查表嵌入圖同步，studio.html 載入版本改為 right-pan-1。
- **用了哪些檔案**　studio.html 的 pointerdown 對右鍵另建 camera／pan 拖曳（edge 為 -1，放開時不會選段），contextmenu 只擋從圖上按下的右鍵。app.js 與 index.html 只換載入版本。直接讀差異與相關函式，未用 CodeGraph。
- **檢查**　15 個測試檔全過，但沒有一個測到右鍵。另以隔離、不連網的 Chrome 1440×900 送滑鼠事件實測：立體與平面、各模式四種起點、標室內中、只按不拖、拖到圖外、嵌入圖，以及左鍵平移、旋轉、拖端點，皆正常。393×852 只看提示與版面。
- **風險與待辦**　未用實體滑鼠與手機試。左鍵拖到一半再加按右鍵沒有測。右鍵尚無自動測試，之後改 pointerdown 要手動再試。
- **回復**　以 git revert 還原本次提交，執行 node build-handoff.cjs 後推送。交接已改過，AI Hub 的「還原」不再適用。

## 2026-12-30 發布：大門內外開、室內／室外標示、立柱自動併（Claude Code）

- **完成了什麼**　把下面 12/29～12/30 四批離線修改一起發布。使用者要求兩件都換上、合好、測過，連同大門內外開對調一起更新網站。
- **方法與檢查**　直接讀差異與相關函式，未用 CodeGraph。15 個測試檔全過。Chrome 以 1440×900 與 393×852 走過：五種場地各轉 24 角度加平面，室內外標示皆在正確側；改長度、刪段、滑鼠與觸控拖放會自動接合，門淨開口不變，牆高不同與相距 30 公分不接，一次復原退回；標好室內再接合，標記與門向不變；勘查表與工作室來回，總額不變。舊案開啟時的柱數、總表與配件和前一版（9a34225）相同。
- **要知道的**　接合後柱數不一定變少。拉長的那段若多排一跨，會不變或多一支，畫面提示會照實說。
- **風險與待辦**　未測實體手機、真實雲端案件，未目視 PDF。
- **回復**　以 git revert 還原本次提交後推送，再執行 node build-handoff.cjs。含室內標記的新存檔，舊版會不會保留標記未驗證，退回前先另存。

## 2026-12-30 01:21 工作室自動共柱與室內標記整合（Codex，台灣時間，離線未發布）
- **完成了什麼**　逐段比對兩份修改紀錄，確認自動共柱已在現行程式。五行差異均為室內標記、開門方向或點選處理，保留兩邊功能，未重套舊版。
- **用了哪些檔案**　核對 studio.html、reference-drawing.js 與兩份說明。在 test.cjs 補測兩個 B 端拖放接合和延伸圍籬，確認室內側傳遞、門向、淨開口、柱數提示與一次復原。未改價格、配件或勘查表。
- **留給下一棒**　語法與 node test.cjs 72 項通過，含 390 px 模擬，未測實機。無 .git，按修改紀錄檢查差異。缺 drive-config.js 無法重建交接索引。未連網、推送或發布。

## 2026-12-29 18:36 工作室共柱微調與數量提示（Codex，離線，未發布）
- **完成了什麼**　自動接合開啟時，已共柱的圍籬微調 20 公分內會固定 A 端，平移 B 端同牆高接點相連的路段。閉合時只移動 B 與相連門柱，保留門寬，無法兼顧時允許拆開。拖放或改長後以操作前與完工圖的實際柱數比較，增刪段維持只算接合效果。
- **用了哪些檔案**　studio.html 修正長度欄和送出編輯兩個入口、接合優先順序與提示。test.cjs 補回歸。README.md 與 AI_README.md 同步操作說明。
- **哪一步失敗、防法是什麼**　先用預設圖重現 4.10 變 4.00。原先先拆共柱再接，節點編號影響尺寸且暫時多出的柱會誤算。改成保留共柱，測第 1、3 段加減 10 及 20 公分、低編號空位、閉合、超距、異牆、拖回、其他缺口、復原與重做。
- **留給下一棒**　語法及 node test.cjs 66 項通過，含 390 px 模擬，未測實機。無 .git，改檢查修改處空白與衝突。缺 drive-config.js 未重建索引。依本次限制未連網、推送或發布。

## 2026-12-29 18:24 工作室改圖後自動共柱（Codex，離線，未發布）
- **完成了什麼**　開案保留原接點與橘色提示。拖完端點、改尺寸或增刪段後，依原開關接合全圖同牆高 20 公分內的端點。先保留門柱，兩支不同位置的門柱不互併。用接合前後實際立柱數提示，與改圖一起復原。
- **用了哪些檔案**　studio.html 在 change 和拖曳結束時處理，避開載入、重繪和復原。test.cjs 補實際事件測試。README.md、AI_README.md 修正距離與操作說明。
- **哪一步失敗、防法是什麼**　舊拖曳吸附最遠 40 公分，載入也會接合 5 毫米內端點，已移除這兩條捷徑。補上舊測試環境的立柱統計依賴。新門接合可能多排一跨，分別驗證少一支與不變。
- **留給下一棒**　語法及主測試 65 項通過，含 390 px 平面指標模擬、8→6 支、1.5 m 淨開口、取消、復原與重做。未測實機。無 .git，改檢查檔案空白及衝突標記。缺 drive-config.js 無法重建索引。依當次限制未連網或推送。

## 2026-12-29 21:11 室內側與開門弧線（Codex，台灣時間，接續 20:56，離線未發布）

- **完成了什麼**　工作室按「標室內」點地面，點室內或室外字可對調同一圈。以共用端點沿路段傳遞，遇同名端反轉。indoorSide 是往室內開所需的 direction，indoorAnchor 記標示段。標記只增加一次復原，不套用欄位、不接合柱位、不改門向。未標保留舊選單。單雙開繪至少 90° 的開門示意，門片角度照原值，推拉門不畫弧線。
- **用了哪些檔案**　studio.html、reference-drawing.js 共用地面標字。app.js、studio-bridge.js 依案件及段 ID 回傳標記，雲端快照同步至 segments。依最新指示移除工作室及勘查表的連結按鈕、獨立檢視頁、編解碼、索引項及對應測試。保留 confirmation.js 客戶圖片、PDF 及線稿，未動計價、材料及配件。
- **哪一步失敗、防法是什麼**　393×852 模擬下，7×6 m 院子轉 30°，原本只查附近一段，室內字中心越界 2.32 m。現在按整圈有向面積及射線交點判斷內外，涵蓋首尾同座標不同節點。開放路段按地面最近段判斷。先試各段及圈內空位，放不下才用引線，落點也驗側別。保留尺寸與箭頭避讓。
- **驗證及留給下一棒**　語法、node test.cjs 69 項及 drive-test.cjs 離線模擬通過。indoor-test.cjs 測 7×6、30×20、30×3 m、直線、L 形，393×852、377×686、1280×800 各 24 角度及平面，另測線稿對調、狹窄引線、390×300、復原、存取、客戶圖與 PDF 畫布。另以固定縮放轉圖通過。未用真瀏覽器、實機或實際雲端。無 .git 且缺 drive-config.js，無法檢查 Git 差異或重建索引。整合立柱自動併時核對 joinEndpoint 及 autoJoinNearEndpoints 傳遞註記，標記不可觸發接合。未連網或發布。

## 2026-12-29 18:01 大門開啟方式選單與關門預覽（Codex，離線，未發布）

- **完成了什麼**　勘查表與工作室選單改為內開在前，外開在後。新門預設內開，舊案載入不改方向或角度。關門時主動換方向會開到 45°，其他角度保留。勘查表也能輸入 0～110°。單、雙開互換保留方向，跨推拉與平開門型時採該門型預設方向（推拉往 B 端）。沿 A→B 向右仍是內開朝下、外開朝上。
- **用了哪些檔案**　app.js、index.html、studio.html 和三份 gate 測試。只調整選單順序的預期並加測實際切換、門片位置與取景，保留原方向值及價格。語法與主測試 64 項通過，另以 Node 模擬表單產生、250 ms 預覽傳輸、總額不變及 390×300 工作室平面／立體 16 次切換。
- **哪一步失敗、防法是什麼**　前次直接用 90° 驗圖漏掉新門 0°，實際改選兩側位移皆為零。工作室沿用原視角也會裁掉門片，改為末端超出畫面才重新取景。回歸從關門改選，並核對選中值與畫面座標。
- **留給下一棒**　未用實機或目視 PDF。無 .git，缺 drive-config.js 無法重建索引。依本次限制未連網、推送或部署。

## 2026-12-29 大門內外開對調（Codex，離線驗證，未發布）

- **完成了什麼**　單開與雙開的實際展開方向互換。沿 A→B 向右時，外開朝圖上、內開朝圖下。新舊案保留原選項與數值，重新繪圖即採新方向。左右鉸鏈、推拉門與計價不變。
- **用了哪些檔案**　reference-drawing.js 的 swingGateLeaves 統一 CAD 和 studio.html 的方向計算，保留各自門縫畫法。原本 4 m 門開 90° 會超出圖框，兩處自動取景都納入門片末端。index.html 與 app.js 更新載入版本。gate-frame-test.cjs 加測方向與圖框，gate-top-fill-test.cjs 引入共用函式。
- **留給下一棒**　語法檢查、node test.cjs（63 筆 PASS）、120 組方向鏡射檢查通過。390×300 預覽以座標模擬，已查 CAD SVG，未用實機或目視 PDF。依本次要求未連網或推送。
- **驗證限制**　缺 drive-config.js，node build-handoff.cjs 讀取時停止，索引未更新。無 .git，未跑 git diff --check。完整環境交付前需重建索引及核對差異。

## 2026-12-23 柵欄圍籬板底離地高度與橫桿上下排高度調整

- **改動範圍**：
  - `fence-materials.js`：新增並匯出 `panelBottomOf(e)`、`panelTopOf(e)`、`railLevels(e)`、`railHeightSummary(e)`；支援選填 `panelBottom`（0～6 m，介面填 cm）、`railBottom`／`railTop`（0～10 m，介面填 cm，留空自動，2～4 排中間等分、1 排設單根高度、上下顛倒自動對調）。`panelInfo(e)` 僅於離地 > 0 時附加「／離地 X cm」；`accessoryCount` 共用 `railLevels(e)` 依實際橫桿高度判斷共柱橫通／轉角／尾夾。訂料試算（`boardRun`／`boardOrder`）與報價維持不變。
  - `reference-drawing.js`：CAD 正面圖板片依 `panelBottom` 抬高並標示 `data-board-bottom` 與左側離地／板高分段尺寸線；橫桿標示 `data-rail-level`；規格卡與標題補入「板底離地」「橫桿高度」；既有牆頂端離地與既有立柱高度改依 `panelTopOf` 繪製。
  - `studio.html`：`#panelFields` 新增 `#panelBottom`（木板／板材離地高度 cm）與 `#panelRailHeights`（`#railBottom`、`#railTop`、即時摘要 `#railHeightsInfo`、`#resetRailHeights` 恢復預設）；`drawBoards` 支援抬高與塑木板底面、`fit()` 與 `hits` 納入板頂／橫桿高、`commitEditor` 捕捉未離欄輸入、`exportDesign`／`specColumns`／`specRows`／CSV 補入 `panelBottom` 與 `railHeights`；保留 `railLevels`／`panel` 單行函式與 VM 切段相容。
  - `app.js`、`confirmation.js`、`index.html`：勘查表柵欄與橫桿區同步支援三欄位、即時高度摘要、短柱警告、`design()` 傳遞及舊案相容；確認單線稿分組、工法與注意事項同步更新；快取參數升至 `?v=picket-heights-1`。
- **驗證與檢查**：
  - `node --check`（4 核心檔）、`node test.cjs`（含新增板底離地、橫桿 1～4 排等分／單邊／顛倒、驗證邊界、報價與訂料不變、共柱配件高度分離、3D `drawBoards`、CAD SVG、勘查表與確認單分組測試）、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261223-102234-688.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過。
  - 隔離本機 Chrome CDP 實測（無未捕獲例外）：`studio.html` 桌機 `1280×800`（35／95／155 cm 等分、烤漆浪板切換保留 20 cm、CAD 屬性與截圖目視核對、重整持久化、恢復預設＋復原／重做、1 排橫桿）、手機 `390×844` 無水平溢位（`sw=390, iw=390`）；`index.html` 手機 `390×844`（無水平溢位、嵌入 `studio.html?embed=1` 同步收到 `{pb:0.2,rb:0.35,rt:1.55}`、客戶確認單顯示離地 20 cm 與橫桿範圍）。未測實體手機或真實雲端案件。
- **發布與回復**：依 `2026-12-14` 授權於重建 AI 索引後提交並推送 `main` 發布 GitHub Pages，另核對線上頁面。若需回復，可 `git revert` 本次提交並重跑 `node build-handoff.cjs`；保留既有未追蹤 `Run-LocalChecks.cmd`。

### 2026-12-23 追加：修正 CAD 正面線稿文字重疊與放大工作室工具列按鈕

- `reference-drawing.js`：垂直尺寸線文字改置中於線上並加白底描邊（`.dimLabel`）；左側標註改用獨立欄 `leftCalloutX` 與防碰撞 `placeLeftY`（最小垂直間距 22 px），`尾管夾` 就近對齊實際下排尾管夾、`環帽`／`橫通管夾`／`立柱 Ø`／`橫桿 Ø` 同步計入 `panelBottom`；快取參數 `studio.html`／`index.html` 升至 `?v=picket-heights-2`。
- `studio.html`：桌機（`>=851 px`）`.workspaceTools` 按鈕放大至 `font-size:15px`、`min-height:40px`、`padding:7px 13px`，群組標籤 `13px` 粗體，`#quickSegment` `14px`，`.endpointMenu` 按鈕 `14px`／`38px`、標籤 `13px`。
- `test.cjs`：補上 `height=1.2m, panelBottom=0.45m, depth=0.3m` 防重疊座標與 `.dimLabel` 斷言。
- 驗證：`node --check reference-drawing.js`、`node test.cjs`、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261223-104017-728.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過；隔離 Chrome CDP 驗證並目視確認完整 CAD 正面圖零重疊、工作室 `1280×800`／`1920×900`／`960×720` 無畫布遮擋統計卡、`390×844` 無水平溢位。

### 2026-12-23 追加 2：移除底部示意提示、配件與訂料試算放大並排、左側配置卡片放大

- `studio.html`：移除「提案示意用。預設規格可修改；柱距、配件及門片間隙以實際製作確認。材料數量為幾何估算。」；將 `#accessoryQuick` 與 `#boardOrderBox` 合併至 `.note.summaryStrip`（`15px`、`flex-wrap` 同排顯示，展開明細時自動獨佔整列）；放大桌機左側欄（`>=1101 px` 為 `206 px`、`851–1100 px` 為 `178 px`）與 `.palette` 卡片（`padding:14px 12px`、圖示 `24px`、標題 `16px`、`eyebrow` `13px`）。
- 驗證：`node test.cjs`、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261223-104254-648.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過；隔離 Chrome CDP 驗證 `1920×900` 同排（`accTop=boxTop=874`、`15px`、已移除提示）、`1280×800` 左側 9 卡皆單行不折行（`16px`／`24px`）、`960×720` 無遮擋統計卡、`390×844` 無水平溢位。

### 2026-12-23 追加 3：圍籬橫桿標籤簡化為「橫桿／邊長」並啟用常用規格選單＋其他自訂

- `studio.html`：圍籬模式下將「橫桿／門框形式」「邊長／外徑 mm」簡化為「橫桿」「邊長」（大門維持「管材大小 mm」）；啟用 `#gateFrameDiaPreset` 下拉選單（含 `25.4、31.8、34、38、42.7、48.6、60.5、76.3、89.1、101、114 mm` 及「其他／自訂」），選預設值隱藏 `#railDia`、選其他或載入自訂值才展開（`margin-top:6px`），零橫桿時同步停用。
- 驗證：`node test.cjs`、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261223-123024-861.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過；隔離 Chrome CDP 實測並目視確認圍籬初始化 `railDia=30` 自動展開、切 `60.5 mm` 收合、選其他輸入 `50.8` 保留、切大門仍顯示「管材大小 mm」。

### 2026-12-23 追加 4：同管徑與管形之立柱／橫桿束夾合併，維持門柱接圍籬計束夾

- `fence-materials.js`：`bandSpec`／`parseBandKey`／`sortBandItems` 改以管徑與管形合併（新鍵 `band_<dia>[_sq]`、名稱 `束夾（Ø48.6 mm）`／`束夾（□89.1 mm）`），相容歸併舊分角色鍵 `band_post_*`／`band_rail_*` 與舊整體 `band` 鍵；保留 `postAuto`／`railAuto` 供明細核對。`endpoints` 納入全部非既有、非只裝網端點，確保零橫桿圍籬接大門也能 5 mm 共柱對齊。門柱束夾維持「與束夾圍籬相接或有門上補網才計」。
- `studio.html`、`index.html`、`app.js`：`renderBandAccessoryRows` 改單一群組「束夾｜依管徑規格（同規格已合併）」並於規格旁加註 `（柱 X＋桿 Y）`；修改合併鍵增減時清除同規格舊 `band_post_*`／`band_rail_*` 避免重複疊加；快取升至 `?v=band-merge-1`。
- `material-test.cjs`、`gate-top-fill-test.cjs`：更新合併鍵／名稱預期，補測 `Ø48.6`／`Ø60.5` 合併與舊分角色增減鍵相容歸併。
- 驗證：`node --check fence-materials.js`、`node --check app.js`、`node test.cjs`、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261223-135318-839.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過；隔離 Chrome CDP 驗證 `#accessoryQuick` 顯示合併名稱、舊增減歸併與清零、復原與表格截圖目視確認。

### 2026-12-23 追加 5：塑木板雙色選擇（原木棕／類灰色／雙色穿插）與分色訂料試算

- `fence-materials.js`：新增並匯出 `woodColorMode`、`woodPattern`、`woodSlatColor`、`woodColorLabel`、`woodBayColorCounts`；支援 `panelColor`（`brown` 原木棕預設／`gray` 類灰色／`alternate` 雙色穿插）與 `panelPattern`（`1:1`／`2:1`／`1:2`／`2:2`）。`boardRun` 統計每跨各色片數；`boardOrder` 於任一塑木段含類灰色時分色獨立執行 `planWood`（不混色裁切），回傳 `woodByColor` 並清楚列出各色成品與 364 cm 原板數；純預設原木棕維持原輸出格式不變。
- `studio.html`、`reference-drawing.js`、`app.js`、`confirmation.js`、`index.html`：工作室與勘查表僅在選取塑木板時顯示顏色下拉，選「雙色穿插」才顯示穿插比例；3D `drawBoards` 逐片著色 `#ae744c`／`#7c8691`（含厚度面與抬高底面）；CAD 正面圖改以 `#efe2d4`／`#c7d0da` 週期 `<pattern>` 並標示 `data-board-color`（保留既有 `data-board-bottom` 屬性順序）；規格表／CSV／確認單線稿分組補入 `柵欄顏色`；快取升至 `?v=wood-colors-1`。
- `test.cjs`：補測顏色輔助函式、穿插計數、驗證邊界、不混色獨立原板排裁、預設原木棕格式相容、3D 雙色渲染、CSV／規格卡、CAD SVG 與確認單分組。
- 驗證：`node --check`（4 核心檔）、`node test.cjs`、`node drive-test.cjs`、`git -c core.whitespace=cr-at-eol diff --check`、`Run-LocalChecks.cmd`（`FenceSurvey-20261223-145314-766.json`）全通過；隔離 Chrome CDP 驗證並目視確認 3D 雙色交錯與 CAD 雙色正面圖、`2:1` 切換、勘查表分色試算與手機 `390×844` 無水平溢位。

### 2026-12-23 追加 6：柵欄扁方管橫桿、方管立柱、排除管夾配件與塑木板 14×2.5 cm

- `fence-materials.js`：新增 `wood14`（寬 14 cm、厚 2.5 cm、原板 364 cm，支援原木棕／類灰色／雙色穿插）與 `isWoodPanel`；新增 `flatRailPresets`、`postShapeOf`、`railShapeOf`、`railShapeName`、`railSizeLabel`、`postSizeLabel`；`validateSection` 驗證 `postShape`（`round`/`square`）、`railShape`（`round`/`square`/`flat`）、`railWidth`（10–200 mm）、`railHeight`（10–300 mm）。`boardOrder` 含 `wood14` 時依 `woodByProfile` 分開排裁，不與 `7.2×1.1` 或跨色混裁。`clampActive` 排除所有柵欄圍籬與非圓管橫桿之管夾類配件（`through`/`tail`/`corner`/`ring`/`link`/`band`）與 `through170` 試切，保留立柱頂端管帽（橡膠／鍍鋅／不鏽鋼）。`railGroups` 支援扁方管／方管鍵名與顯示而不更動圓管原鍵。
- `reference-drawing.js`、`studio.html`、`app.js`、`confirmation.js`、`index.html`：切換柵欄自動帶入扁方管 `25×50 mm`（常用 `20×40`／`25×50`／`30×60`／`40×80`＋其他自訂，仍可切換方管／圓管）並停用環帽與顯示不計管夾提示；開放柵欄立柱圓／方管（方管常用 `38`／`50`／`60`／`75`／`80`／`100 mm`＋自訂）；修正 `applyStyle` 先設 `panelType` 再呼叫 `unifyFenceSpecs` 以保留扁方管設定，並以 `?.` 保護精簡測試環境；3D `tube('flat')` 繪製矩形截面、`drawBoards` 依實際厚度（`0.025 m`）擠出，且略過柵欄管夾套環；CAD 標示 `data-rail-shape="flat"`、`橫桿 扁方管 W×H mm`、`立柱 □50 mm` 且不畫管夾；快取升至 `?v=picket-flat-wood14-1`。
- `test.cjs`：更新 3 處舊柵欄管夾預期並補測扁方管預設／自訂、方管立柱、排除管夾與混合接點、保留非環帽、`railGroups`、`cutSizes`、`tube('flat')`、`wood14` 排板與分規格不混裁。

## 2026-12-21 工作室橫桿數量卡與分規格束夾顯示

- **改動範圍**：
  - `fence-materials.js`：單一來源計算立柱與橫桿束夾分規格明細（`band_post_*`、`band_rail_*`，方管後綴 `_sq`、未知外徑 `u`），同管徑仍區分立柱／橫桿；與大門共柱沿用大門實際外徑／管形，兩圍籬共柱取較大外徑。保留原有 `items.band` 彙總與舊整體 `accessoryAdjustments.band` 相容，另回傳 `displayItems`、`bandItems`、`bandTableItems`、`bandSummary` 及 `isAdjustmentKey`／`bandSpec`／`parseBandKey`。
  - `studio.html`：統計列改 5 格新增「橫桿數量」（`#rails`，依 `railGroups` 加總）；`#accessorySettings` 改用 `#bandAccessoryRows` 依「立柱規格」「橫桿規格」與「束夾總計」分列顯示並支援逐規格增減及復原，包裹 `.accessoryTableWrap` 支援橫向捲動；同步 `#accessoryQuick`、`#accessorySummary`、`extraOutputFields`（`rails`）、`customerReport`／CSV／圖片／目前畫面 PDF（5 卡時縮小字級防溢位）；修正 `960×720` 窄桌機 `.main>.sceneCompare` `min-height:200px` 避免畫布蓋住統計卡；`validate()` 放寬 `outputFields` 鍵上限至 100。
  - `fitting-library.js`：`band_*` 鍵對應 `band` 配件參照圖。
  - `app.js`：驗證接受 `isAdjustmentKey` 合法的分規格束夾增減鍵（仍保留 `part_band` 原計價鍵不破相容）；更新 `studio.html?embed=1&v=rail-band-1`。
  - `confirmation.js`：無舊負數整體調整時採 `displayItems` 輸出分規格束夾並歸類於 `配件資訊`。
  - `index.html`：同步快取參數 `?v=rail-band-1`。
- **程式理解方式**：以關鍵字搜尋跨檔定位 `accessoryCount`、`railGroups`、`#accessoryQuick`、`#accessorySettings`、`band` 及各輸出測試切片後逐檔精讀修改。
- **驗證與檢查**：
  - `node --check`、`node test.cjs`（含新增分規格束夾、同管徑分離、大門圓方管共柱、零橫桿、逐規格與舊增減相容、工作室統計與輸出、確認單歸類與配件圖對應測試）、`node drive-test.cjs`、`Run-LocalChecks.cmd` 皆通過。
  - `git -c core.whitespace=cr-at-eol diff --check` exit 0（`studio.html`／`confirmation.js` 既有 CRLF 行無實際尾端空白）。
  - 隔離本機伺服器 `127.0.0.1:18091` 實測瀏覽器：`1280×800`、`960×720`（修正後無畫布遮擋，5 卡完整顯示於畫布下方）與 `390×844`（2 欄無水平捲動）通過，並驗證束夾固定切換、分規格列、手動 +3 與復原。未測實體手機或真實雲端案件。
- **發布與回復**：依 `2026-12-14` 授權於重建 AI 索引後提交並推送 `main` 發布 GitHub Pages，另核對線上頁面。若需回復，可 `git revert` 本次提交並重跑 `node build-handoff.cjs`；保留既有未追蹤 `Run-LocalChecks.cmd`。

### 2026-12-21 追加：門上補圍籬納入配件／橫桿／束夾／報價，立柱束夾改依菱形網高×2

- `fence-materials.js`：新增共用 `gateTopFillRails`、`postBandCount`；門上方補圍籬（非既有大門）納入 `railGroups`、`accessoryCount`（轉角／橫通／門頂下橫桿兩端尾管夾）與 `meshFittings` 束夾估算。`gateTopFillInfo` 亦對 `existing` 門一律回傳 `null`。立柱束夾改為 `Math.ceil(菱形網高 * 2 - 1e-8)`（`1.5 m → 3`、`1.8 m → 4`、`2.0 m → 4`、`3.0 m → 6`）；橫桿束夾維持每跨 `Math.ceil(長度)`。
- `app.js`、`reference-drawing.js`、`studio.html`、`index.html`：同步 `estimate().rail`、3D／CAD 共用 `gateTopFillRails`、CAD 正面立柱束夾示意與提示文字，快取參數升至 `?v=rail-band-2`。
- 測試：`gate-top-fill-test.cjs` 改測門上補圍籬納入橫桿／配件／報價並補上「3 m 三排圍籬直線接 2 m 單開門（1.5 m 淨開口）再 90° 轉角接 3 m 三排圍籬」實案（`corner=1`、`through=7`、`tail=12`、`rails=14`、立柱束夾 `24+12`、橫桿束夾 `28`）；`material-test.cjs` 補立柱束夾高度對照；`test.cjs` 更新 `1.8 m` 兩端均分束夾預期。
- 驗證：`node --check`、`node test.cjs`、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261221-151346-971.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過。

### 2026-12-21 追加 2：近距離未接合端點偵測與一鍵自動接合（合併共柱）

- `studio.html`：新增 `findNearUnjoinedEndpoints(s, maxDist=0.2)` 與 `autoJoinNearEndpoints(s, maxDist=0.2)`（偵測 20 cm 內未共用節點且同 `wallHeight` 的端點；優先保留大門端點以維持門淨開口不變，其次保留度數較高的接點，每次合併均以 `validate(s)` 防護），並匯出至 `window.fenceStudio`。
- 介面於 `.stats` 上方新增 `#nearJoinBanner` 橘色警示列與「一鍵自動接合（合併共柱）」按鈕（`#autoJoinNearBtn`），支援 `change()` 復原與 `toast` 顯示柱數前後變化；`mobile-view.css`、`embed` 與 `canvas-expanded` 模式下收合隱藏；快取升至 `?v=rail-band-3`。
- `test.cjs`：補測 `8.91 cm` 與 `2 cm` 斷點偵測、自動接合將 `8 → 6` 支且保留 `1.50 m` 門淨開口、修復 `corner=1`／`through=7`、超過 `20 cm` 不誤併。
- 驗證：`node --check app.js`、`node test.cjs`、`node drive-test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261221-182211-398.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過；隔離本機瀏覽器 `127.0.0.1:18092` 透過實際載入／匯出 JSON 實測提示列、一鍵接合（`8 → 6` 支、門寬 `1.50 m`、零 Console 錯誤）與復原（`6 → 8` 支）。

### 2026-12-21 追加 3：雲端資料夾日期前置命名、僅留最新＋上一版、記憶資料夾與免重複強制授權

- `drive.js`：
  - 新增 `formatStamp()`，案件資料夾改為 `YYYY-MM-DD_HH-MM-SS｜地點｜姓名 案件名`；`資料版本_` 子資料夾改用 `formatStamp()`。
  - 新增 `pruneOldRevisions()`，僅在 `sqCurrent`／`sqPrevious` 指標確認更新成功後，將較舊的 `survey-revision` 子資料夾（含先前中斷遺留的未完成版本）移至雲端垃圾桶，僅保留最新 1 份＋上一版 1 份。
  - `localStorage`（`sq-survey-drive-folder-v1`）僅記憶上次選取的資料夾 ID／名稱（不存 OAuth token）；`requestAccessToken` 由 `prompt:'consent'` 改為 `prompt:''`，重連後自動驗證並套用記憶資料夾（無權限或已刪除則自動清除提醒重選）。
- `studio.html`、`index.html`、`AGENTS.md`：更新說明文案、同步 `drive.js?v=drive-v2` 及授權規則。
- `drive-test.cjs`：更新日期前置命名驗證，補測第 3 次儲存清理第 1 版、第 4 次清理中斷版本、僅保留最新＋上一版、`prompt:''` 與不寫入 token。
- 驗證：`node --check drive.js`、`node --check app.js`、`node drive-test.cjs`、`node test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261221-185157-159.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過（未操作真實 Google 帳號／雲端資料）。

### 2026-12-21 追加 4：雲端自動定位「上慶圍籬勘查案件」資料夾與移除左側提示／快速開始區塊

- `drive.js`：新增 `DEFAULT_FOLDER_NAME='上慶圍籬勘查案件'` 與 `store.findFolderByName(name)`（僅回傳未移至垃圾桶且具新增權限資料夾，不寫死私人資料夾 ID）；連線時若無記憶資料夾或記憶資料夾失效，會自動搜尋定位（唯一符合直接套用並記憶，多筆或 0 筆提醒選取一次）。
- `studio.html`、`index.html`：移除左側欄 `.tip` 操作提示、`快速開始`／`#example`（載入示範配置）區塊及對應 `$('example').onclick`（保留啟動用 `sample()`）；同步雲端說明文案與快取 `?v=drive-v3`。
- 驗證：`drive-test.cjs` 新增 `findFolderByName` 與移除字串斷言；`node --check`、`node drive-test.cjs`、`node test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261221-190240-369.json`）、`git -c core.whitespace=cr-at-eol diff --check` 與隔離本機瀏覽器 `1280×800`（`studio.html` 零錯誤、左側止於 `雙開大門`、雲端列文案正確）全通過。

### 2026-12-21 追加 5：新案件／另存新案自動切回「上慶圍籬勘查案件」並防呆誤存進舊案

- `drive.js`：新增 `isCaseOrRevisionFolder()` 並於 `findFolderByName` 與 `store.save()` 新案建立前攔截誤存進 `survey-case`／`survey-revision`／`資料版本_*`／`勘場照片` 資料夾；獨立記憶 `sq-survey-drive-default-folder-v1`，連線時優先切回「上慶圍籬勘查案件」，手動誤點單一案件資料夾會自動跳回上層根資料夾；新增 `surveyDrive.resetToDefaultFolder()` 並於「另存新案」及未連結案件首次儲存前自動切回總資料夾。
- `studio.html`、`app.js`、`index.html`：`studioCloudBridge.reset()`（空白設計）與勘查表「＋ 新設計」確認後呼叫 `resetToDefaultFolder()`；`backupAndReplace()` 同步 `caseChanged()`；更新說明文案並將 `drive.js` 與 `app.js` 快取升至 `?v=drive-v4`。
- 驗證：`drive-test.cjs` 新增 `isCaseOrRevisionFolder`、阻擋巢狀新案、跳過同名案件資料夾及完整 `drive.js` UI 流程模擬（連線優先、誤點跳回上層、`resetToDefaultFolder`、`另存新案` 切回）；`node --check`、`node drive-test.cjs`、`node test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261221-194640-495.json`）、`git -c core.whitespace=cr-at-eol diff --check` 全通過。

### 2026-12-21 追加 6：案件資料夾名稱精簡為只到日期

- `drive.js`：新增 `formatDate()`（`Asia/Taipei` `YYYY-MM-DD`），`caseFolderName()` 改為 `YYYY-MM-DD｜地點｜姓名 案件名`（內部 `資料版本_` 子資料夾仍保留 `formatStamp()` 時分秒以區分同日版本）。
- `studio.html`、`index.html`、`drive-test.cjs`：同步文案為「日期｜地點｜姓名 案件名」、更新測試斷言與 `drive.js?v=drive-v5`。

### 2026-12-21 追加 7：工作室移除客戶姓名與地點欄位，省略空欄前綴

- `studio.html`：移除 `#studioCloudCard` 內的 `客戶姓名（選填）`（`#studioClient`）與 `地點（選填）`（`#studioAddress`）輸入欄，保留 `studioCloudBridge` 內部 `meta.client`／`meta.address` 以免從雲端編輯勘查案時遺失既有資料；說明文案改為「日期｜案件名」。
- `drive.js`、`index.html`、`drive-test.cjs`：`caseFolderName()` 省略空的地點／姓名（不再出現 `未填地點｜未填姓名`），快取升至 `drive.js?v=drive-v6`；更新測試驗證無 `#studioClient`／`#studioAddress` 且勘查案重存時仍保留既有 `client`／`address`。

### 2026-12-21 追加 8：精簡工作室雲端說明與左側配置卡片標題

- `studio.html`：移除 `#studioCloudCard` 長說明文字並將 `#driveCaseStatus` 設為 `hidden`（保留 DOM 相容性），加入 `#driveMessage:empty{display:none}`；移除左側 9 張 `.palette` 卡片的 `<small>` 說明，僅保留圖示與標題並置中對齊。
- `drive.js`、`index.html`、`drive-test.cjs`：清空初始 `#driveMessage` 提示文字（保留操作回饋與錯誤訊息）；快取升至 `drive.js?v=drive-v7`；新增移除文字斷言。

### 2026-12-21 追加 9：大門新增「門寬計算基準」選用模式（淨開口／柱心距）

- `studio.html`、`app.js`：大門新增 `gateWidthMode` 選項（預設仍為 `'opening'` 淨開口，相容所有舊案），切為 `'center'` 柱心距時直接以兩門柱中心距計長（變更門柱外徑不改變柱心距、不拉扯鄰接端點），並可讓 `36.5 m` 邊長配兩座 `1.50 m` 門＋`33.50 m` 兩端均分剛好得 `兩端各 175 cm，中間 300 cm × 10 跨`。
- `reference-drawing.js`、`confirmation.js`、`index.html`：同步 CAD 正／平面標註與確認單「大門柱心距 X m（淨開口 Y m）」；快取升至 `?v=gate-width-mode-1`。
- `test.cjs`：補測 `gateWidthMode='center'` 矩形閉合、`postDia` 變動保持柱心距、`displaySpec`、CAD SVG、不合法值驗證、勘查表帶入與確認單。

### 2026-12-21 追加 10：新增圍籬／大門改由目前選取段與 A／B 端點延續

- `studio.html`：更新 `add(style,p)` 改從目前選取段（`selected`）與目前端點（`activeEnd`：`a`/`b`）朝外側方向延伸（不再固定接在最後一段的 B 端），並沿用該圍籬段規格、完成後 `activeEnd` 移至新段 `b` 端方便連續延伸；`syncEditingState()`、`addTopComponent()`、`$('extend').onclick`、`#endA`/`#endB` tooltip 與 `#endpointHelp` 同步顯示延續來源端點。
- `test.cjs`：補測從第 1 段 A 端接大門（朝 -X 外側延伸且 toast 含 `第 1 段 A 端`）、從第 2 段 B 端接圍籬及復原。
- 介面微調：`studio.html` 將 `#gatefields`（門寬計算基準、門上方補圍籬、開啟角度、開啟方式等）移至「構件樣式」下拉選單正下方，保留所有欄位 ID 與隱藏條件。

### 2026-12-21 追加 11：修正點選切段誤拆端點、自動接合重疊點與消除 0.002 cm 浮點尾數

- `studio.html`：移除 `endDrag()` 在 `!drag.moved` 點擊端點圈圈時自動 `detachEndpoint` 的行為（改僅由「分開 A 端／B 端／兩端分開」按鈕手動分開）；`sync()` 記錄 `#length.dataset.syncedValue`，`commitEditor()` 僅在使用者實際修改長度輸入欄時才呼叫 `resizeSegment()`，徹底修正切到別段再切回造成 `0.002 cm` 微幅位移與誤拆端點；於載入（`localStorage`、JSON 匯入、`applyExternalState`）、拖曳、改長與快轉後自動接合 `<= 5 mm` 重疊端點；`syncNearJoinBanner()` 僅提示會造成重複立柱的 `> 5 mm` 間隙。
- `fence-materials.js`、`index.html`、`test.cjs`：`bayPlan()` 標籤改用 `toFixed(2)`（`bayCm`）消除 `185.002 cm` 浮點尾數（保留 `0.01 cm` 精度），快取升至 `fence-materials.js?v=auto-join-fix-1`；補測 `bayCm`、`<= 5 mm` 自動接合與 `syncedValue` / 移除點擊拆點驗證。

### 2026-12-21 追加 12：隱藏狀態列、合併端點工具列並放大畫布區域

- `studio.html`、`mobile-view.css`：將 `.workspaceStatus`（`#editingStatus`）設為 `hidden`（保留 DOM 相容性）；將原 `.endpoint-tools`（`第 1 段`、`A/B 端`、`拖曳轉向`、`接點／方向 ▾` 與 `#endpointMenu`）整併進 `.workspaceTools`；壓縮桌機頁首為單列（`48 px`）、工具列收斂為兩列（`72.8 px`），`1280×800` 畫布高度提升至 `551.8 px`；同步修正手機 `390×844` 未展開工具前 `.workspaceTools` 水平溢位（改 `flex-wrap:wrap`）；快取升至 `mobile-view.css?v=compact-canvas-1`。
- 驗證：`node build-handoff.cjs`、`node drive-test.cjs`、`node test.cjs`、`Run-LocalChecks.cmd`（`FenceSurvey-20261221-212910-889.json`）、`git -c core.whitespace=cr-at-eol diff --check` 及隔離本機瀏覽器 `1280×800`／`960×720`／`390×844`（零錯誤、零遮擋、零水平捲動）全通過。

## 2026-12-18 交接檔瘦身與歷史歸檔

- 將 `2026-12-14` 及更早交接紀錄無損移至 [HANDOFF-2026-12-14-and-earlier.md](docs/handoff-archive/HANDOFF-2026-12-14-and-earlier.md)，並於本檔頂部補上穩定基準、紅線速查與歸檔維護規範，大幅縮減單次讀取量。
- 未改動業務程式、案件或雲端資料，未執行 `git commit` / `git push`；原檔完整備份於 `C:\Users\nosa\.gemini\config-backup-20261218\fence-survey-HANDOFF.md`。
## 2026-12-18 本機接手規則整理

- 只改接手規則、說明、交接與衍生索引。現行規則放 AGENTS.md，實作約束按主題移到 AI_README.md。核對一般輸出與 CAD 兩種配件版面、門柱與跨距、環帽新舊計法、怪手舊費用、手機分享和 E 槽正式路徑。保留原交接全文。
- 文件整理採標題及關鍵字搜尋，再對照已定位的原始碼、測試和交接日期。未打包程式做架構分析。node --check app.js、node test.cjs（56 項）、node drive-test.cjs 模擬通過。沒有修改執行程式、案件或雲端資料，未另做實機與正式站測試。
- 本次為本機 AI 規則維護，沒有推送或部署。基準 e74faaa。若要回復，對照修改前的同名文件，只還原本次變動，再執行 node build-handoff.cjs 核對索引。保留未追蹤 Run-LocalChecks.cmd。

## 2026-12-17 逐段兩端均分

- 選一段新圍籬，段長欄上方勾「兩端均分」，選中間柱距。與只調尾跨、每跨均分互斥，可取消，新段預設都不選。從所選段起訖柱心量起，與門相接即以門柱中心為端點。此選項不挪動門、不計入鄰段門寬，也不自動從整面含門長度扣淨開口。此次依選段長度推算，未確定個別工程量測基準，未改客戶檔。
- 案件 v1 選填 spanMode=ends 搭配 cutProfile=through170。跨數 N 沿用段長除最大柱距進位，N 至少 2 時中間 N−2 跨維持設定值，餘長平分首尾。整除不增柱，僅一跨採全長。門、既有和只裝網不套用。bayPlan 回傳 groups 供板材、束夾、試切使用，不能用首跨長度代表中間。試切之前提仍如 12/15 所記，門邊尾夾另量。
- 勘查表、工作室、平面柱點、3D、目前畫面 PDF、CAD、確認單共用排跨。顯示柱距摘要受尺寸及柱距輸出控制，快取 bay-ends-1。以 CodeGraph 查到本專案 fence-materials.js 的 bayPlan，再用 rg 和局部讀碼追兩端介面、內嵌腳本、線稿、配件及確認單。Poppler 檢視單頁參考和新示例。只用合成資料測試，work/span17 不上傳。
- 以 3 m 為中間柱距，33.5 m 得首尾各 1.75 m、中間 10 跨、含首尾共 13 柱，兩端各接一門含外門柱為 15 柱。36.5 m 得首尾各 1.75 m、中間 11 跨、含首尾共 14 柱。對照示例留在本機公司資料與工具目錄。這些是獨立示例，門寬按淨開口顯示，含門總長採柱心距。
- Run-LocalChecks.cmd、node --check app.js、node test.cjs 56 項、node drive-test.cjs 模擬通過。隔離 Chrome 桌機與 390 px 驗證切換、復原、重載、勘查即時帶入、平面、CAD、目前畫面 PDF 及兩頁合併示例。未測實體手機或真實雲端案件。
- 基準 1fe206c。依 12/14 授權完成本機驗證與索引後正常推送 main，另行核對 GitHub Pages。以遠端紀錄和實際檔案為準。回復可 revert 此功能提交並重建索引，先另存使用新模式的案件，舊版不接受 ends。保留未追蹤 Run-LocalChecks.cmd。

## 2026-12-15 橫通管夾單頁圖及選用式柱距排列

- 依最後指示，勘查表及工作室在段長之前提供「只調尾跨」「每跨均分」，每段兩者互斥，均可取消。兩項預設都不勾，新加段不自動套用。一般／舊案保留原本均分座標和原線稿標示。設定柱心距決定跨數，除不盡向上取整。只調尾跨從該段起點排，均分採整段長除跨數。每段含首尾柱數是局部值，全案仍依位置與牆高共柱。排除大門、既有和只裝網。
- 案件 v1 選填 spanMode（tail 或 equal）及 cutProfile（through170）成對保留。fence-materials.js 的 bayPlan 共用於勘查、工作室、3D、CAD、配件、板片及確認單位置。勾選任一模式提供 2／3 m 快選。cutProfiles 保存本次實測規格，將來擴充時另設規格選項與對應繪圖。through170.html 是使用者認可的單頁圖，依 mm 參數輸出一般跨及尾跨，可直接列印。原始單頁 PDF、PNG 留在公司資料與工具下的橫通管夾試切-20261215。勘查和工作室快取 bay-1。
- 夾片約 170 mm、兩外側擋面假設約 92 mm，左右各預留 4，切長取實際柱距減 100 mm。僅兩端同款橫通管夾試算，首尾、轉角及環帽另量。太短提示改排，未實體試裝，不代表已確認夾持強度。切長不回寫原管長或改報價單位。勘查變更柱距仍依原流程帶入原管長。勿把橫管切長當排柱距離。
- 以 CodeGraph 定位 app.js 的 setSegmentSpacing、segmentSummaryText 和 fence-materials.js 的 railGroups，確認命中路徑，用 rg 及局部讀碼確認內嵌 studio.html 與各處原本按比例均分的座標。單頁參考前次已核准向量稿。未打包原始照片、私有資料或測試工作檔。
- 本機 Run-LocalChecks.cmd 語法與 node test.cjs 55 項、Drive 模擬通過。隔離 Chrome 合成案驗證桌機及 390 px 選項、切換／取消、尾跨圖、重載、復原及舊模式。30 m 的 2／3 m 柱距為 16／11 支。10 m 按 3 m 得 0、3、6、9、10，均分為 0、2.5、5、7.5、10。三份測試 PDF 均一頁。未用實體 iPhone、真實 Drive 或客戶案。
- 基準 6a9867c，依專案 12/14 授權於交接與索引一併提交後正常推送 main，發布結果另核對 Pages。若需回復，revert 本次功能提交並重建索引。保留未追蹤的 Run-LocalChecks.cmd。
