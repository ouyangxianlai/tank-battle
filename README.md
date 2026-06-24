# 坦克大战

一个使用原生 HTML、CSS、JavaScript 和 Canvas 制作的单人坦克小游戏。

## 玩法说明

- **移动**：`WASD` 或方向键
- **射击**：空格
- **开始游戏**：Enter
- **重新开始**：R

## 本地运行

这是一个纯静态项目，不需要安装依赖。

### 方式一：直接打开
直接用浏览器打开 `index.html` 即可开始游戏。

### 方式二：本地静态服务器
如果你希望通过本地服务访问，也可以在项目目录启动任意静态服务器。

## 游戏规则

- 玩家初始有 3 条生命。
- 消灭全部敌方坦克即可获胜。
- 被敌方子弹打光生命则失败。
- 砖墙会被子弹打掉，钢墙不会损坏。

## 项目结构

```text
.
├─ index.html
├─ styles.css
├─ README.md
└─ js/
   ├─ main.js
   ├─ game.js
   ├─ entities.js
   └─ utils.js
```

## 上传到 GitHub

在项目目录执行：

```bash
git init
git add .
git commit -m "Initial commit"
```

然后在 GitHub 上新建一个空仓库，并执行：

```bash
git branch -M main
git remote add origin <你的仓库地址>
git push -u origin main
```

如果已经安装并登录 GitHub CLI，也可以使用 `gh repo create` 创建仓库。
