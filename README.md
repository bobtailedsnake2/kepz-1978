# 加工區 1978

台灣 1970 年代高雄加工出口區為背景的 backrooms 風格第一人稱網頁遊戲。

- 第一關〈食堂〉：打卡、放飯、熄燈。
- 第二關〈晚間活動時間〉：宿舍二樓，找美心和莉華去打籃球。
- 開始畫面可以選關（含關卡中的檢查點），網址加 `#l2`、`#l1-b3` 等也能直接跳。

- **玩法**：拿鐵餐盤、夾菜、回到 0347 號座位吃飯；燈熄了，就自己去把開關打開。
- **操作**：電腦版 WASD + 滑鼠、E 互動、按住左鍵吃飯；手機版左半邊搖桿、右半邊轉視角、互動／吃按鈕。
- **技術**：Three.js（從 jsDelivr CDN 載入）、程式產生貼圖與 WebAudio 音效，沒有任何外部素材。

## 檔案

- `index.html`：遊戲頁面，依序載入 `js/` 裡的程式
- `js/0-voice.js`：廣播字幕
- `js/1-textures.js`：程式產生的貼圖與材質
- `js/2-world.js`：食堂場景、門、桌椅與擺設
- `js/3-scene.js`：場景組裝、吊扇與時鐘
- `js/3b-corridor.js`：起點長廊（頂點烘焙燈光）、打卡鐘、燈光與互動物件
- `js/3c-audio.js`：渲染器與音效
- `js/4-game.js`：介面、操作、打卡、互動與事件
- `js/5-update.js`：每幀更新、主迴圈、選關與檢查點
- `js/6-level2.js`：第二關〈晚間活動時間〉：宿舍場景、劇情、聲音
- `js/7-courtyard.js`：第二關結尾：鐵櫃後面的樓梯（用 portal 接起來）、樓梯間 2F/2F/1F、1F 走廊、夜間中庭球場、三雙球鞋
- `js/8-level3.js`：第三關〈運動時間〉：投籃、撿球時的環境變化、第二顆球、慢速走調的配樂、可以走進去的洗衣間（用 portal 接在門後）

## 遊玩

開啟 GitHub Pages：repo 的 Settings → Pages → Source 選 `main` 分支根目錄。

## 音效來源

- 鐵櫃開門聲：〈open the iron door〉— freesound_community，取自 Pixabay（Pixabay Content License）。`js/0-sounds.js` 內嵌剪輯過的版本。
- 籃球彈地、打板、第二顆球彈進來：〈ball basketball drop〉— freesound_community，取自 Pixabay（Pixabay Content License）。
- 進球刷網：〈basketball net swish sound〉— freesound_community，取自 Pixabay（Pixabay Content License）。
- 空無一人的掌聲：〈claps〉— freesound_community，取自 Pixabay（Pixabay Content License）。
