# 加工區 1978 · 第一關 食堂

台灣 1970 年代高雄加工出口區為背景的 backrooms 風格第一人稱網頁遊戲。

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
- `js/5-update.js`：每幀更新與主迴圈

## 遊玩

開啟 GitHub Pages：repo 的 Settings → Pages → Source 選 `main` 分支根目錄。
