# Ann的百寶箱

上課用的小工具合集。網站首頁：https://goodafternoon-5pm.github.io/ann-toolbox/

## 新增工具
1. 新增一個資料夾，把網頁存成裡面的 `index.html`
2. 在同一個資料夾放一張截圖，取名 `thumb.jpg`（比例 16:10，例如 640×400），首頁就會顯示縮圖
3. 打開最外層的 `index.html`，在 `TOOLS` 清單複製一行，改成新工具的名稱、分類（`cat`）和資料夾
4. 要新增分類，在 `CATS` 清單加一行分類名稱和圖示

## 共用題庫（bank 資料夾）
一字千金、注音衝衝衝、一叫高下共用同一份題庫，改一次就全部更新。
- 每冊一個 CSV，第一列是欄位名稱：課次、詞語、注音、詞義、例句、類別、難度
- 類別：課本題庫填「課本」或「補充」；綜合題庫填分類名稱（例如「動物」），課次留空
- 難度：填「簡單」或「困難」；課本題庫目前四字詞算困難，其他算簡單
- 注音：每個字之間空一格，輕聲的點寫在前面（例如 ˙ㄗ）
- 例句：答案的位置用 ○ 代替
- 新增一冊後，要到 `bank/index.json` 加一行，遊戲才會列出來；`grade` 填 0 代表不分年級
- 課本題庫的注音以教育部《重編國語辭典》為準，查不到的由人工補上

## 工具清單
| 資料夾 | 工具 |
|---|---|
| word-game | 一字千金 |
| zhuyin-draw | 類別注音抽抽樂 |
| zhuyin-dash | 注音衝衝衝 |
| zhuyin-duel | 一叫高下ㄅㄆㄇ |
| recite-maze | 背背迷宮 |
| place-value-swap | 位值換換樂 |
| place-value-blocks | 位值積木闖關 |
| grab-number | 搶數字大作戰 |
| paper-cut | 剪紙魔法教室 |
| paper-cut-pencil | 剪紙魔法教室（鉛筆版） |
| ubongo-score | 烏邦果計分板 |
| no-thanks | No Thanks! 不用了，謝謝 |
| question-cards | 拉近距離的問題卡 |
| rubik-coach | 魔術方塊小教練 |
| diagram-painter | 圖解小畫家 |
| blog-generator | 課程網誌產生器 |

不要放進這裡的東西：學生姓名與資料、試算表或雲端硬碟的 ID、密碼。
