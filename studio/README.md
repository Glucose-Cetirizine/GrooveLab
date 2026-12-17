# GROOVE LAB · 律动训练馆

[在线试用](https://ouillon-works.github.io/GrooveLab/)会按需加载音乐和讲解。要离线练习，用支持 WebGL 和 Web Audio 的浏览器打开 [GrooveLab.html](../docs/prototype/GrooveLab.html)。音乐、3D、口令、讲解和字体都在文件内。真人参考和原曲链接需要联网。训练与导入都无需登录。

## 怎么练

第一次打开首页，点「开启我的律动之旅」，选想解决的问题和练习方式。引导中的试跳会在一个八拍后暂停，不记入训练记录。也可以跳过，下次点右上角「?」重看「关于我们」或「使用引导」。老师分享的课程链接直接打开指定拍点。

1. 「基本功库 · 52」选基本功或一支 32 拍原创短舞。支持中英文搜索、难度筛选、收藏和六条按问题编排的路线。具体内容见 [备课手册](../docs/foundations.md)。每节课有默认配乐。点「换音乐」可保持相同的训练速度换风格；勾选「用曲目原速」可避免变调。
2. 播放前有四拍预备。点「难点拆解」，先看一个八拍的示范，点数字或 & 定格，再切到脚步、髋膝或上身。拍点声与语音讲解可以分开开启。动作是程序生成的教学示意，未做老师验收或受力测量。
3. 「本地音乐」接受浏览器能解码、大小不超过 35 MB 的本机音频。匀速 4/4 最合适：先填 BPM 或跟拍点四下，在第一个强拍点「用当前播放位置」，检查后确认。刷新后需重新导入。视频仅在本地回放，不进行自动评分。

直接打开 HTML 文件或在普通静态站点上使用时，老师可在网址末尾加上 `#pocket-walk/2/2`，直接打开第二段第 2 拍的脚步拆解。最后一位支持半拍，例如 `#night-shift/4/5.5`。页面不会自动播放。临时预览服务首次授权会重置网址，需先进入训练馆再选择段落。

## 维护

在项目根目录运行 `node studio/build.cjs` 生成离线版，构建只用 Node 内置模块。页面结构和外观在 page.html 及 CSS 文件中；lessons.js 保留早期课程，foundations.js 定义扩展基本功及半拍口令，scores.js 负责动作时序，directory.js 负责检索与跟练路线；study.js 负责逐半拍观察和特写；joints.js 计算共用关节位置，model.js 负责 3D 示范和投影，quick.js 在网页首次打开时先画出轻量示范；library.js 和 sound.js 负责音频。不要手改生成的 HTML。

[welcome.js](welcome.js) 和 [welcome.css](welcome.css) 负责首次访问与引导。首页复用训练舞者，进入练习时把画布放回舞台。引导直接突出真实控件，按第一个选择推荐路线。浏览器本地的 `groove.welcome.v1` 保存选项；不允许存储时仍可使用，下次访问可能再次显示欢迎页。

用 `node studio/build.cjs --web` 生成网页版。用 HTTP 服务预览 `dist/`，发布时将其内容（含 `engine.js`、`sw.js`、`.nojekyll` 和 `audio/`）放入 `gh-pages` 分支根目录。`sw.js` 只处理本站首页、3D 引擎与内置音频，不缓存用户文件、外部链接或反馈。反馈窗口由 `feedback.js` 和 `feedback.css` 控制，不会自动提交意见。

两种版本都构建好后，执行 `node --test tests/site.cjs tests/studio.cjs` 运行回归测试。测试需要本机可解析的 playwright-core 和 Edge，其他 Chromium 路径可通过 EDGE_PATH 指定。

## 素材

- 录音归属与改动见 [audio/credits.md](audio/credits.md)。曲目详情和下载源在 [tracks.json](tracks.json)，用户也可在曲库内查看署名。
- 中文语音为本机合成的口令和讲解，文本见 [audio/voice-text.json](audio/voice-text.json)。三组鼓机伴奏及演示编排为本项目制作。
- 网页版的 [display.woff2](assets/display.woff2) 是 [fonts.css](assets/fonts.css) 第一款字体 Barlow Condensed 的 ASCII 子集。用 fontTools 去除提示信息，内部名称改为 Groove Display。构建直接内嵌子集，不需要再装 fontTools。离线版仍使用原字体。
- 第三方代码、图标与字体许可见 [assets/licenses.txt](assets/licenses.txt)，随离线文件嵌入。
