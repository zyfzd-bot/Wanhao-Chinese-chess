# 婉皓象棋 Android 安装包说明

## 一、成品

| 文件 | 大小 | 说明 |
| --- | --- | --- |
| wanhao-chess-v1.0.1.apk | 164,786 字节 | 安装包，直接装即玩 |
| wanhao-chess-offline.html | 109,590 字节 | 网页版单文件，备用 |

APK 的 md5 见交付时输出的值。

## 二、兼容性

| 项目 | 值 |
| --- | --- |
| 包名 | com.wanhao.chess |
| 应用名 | 婉皓象棋 |
| versionCode / versionName | 2 / 1.0.1 |
| minSdkVersion | 14（Android 4.0） |
| targetSdkVersion | 34（Android 14） |
| 架构 | 通用，无 native 库，任何 CPU 都能装 |
| 权限 | 无（清单里一条 uses-permission 都没有） |
| 网络 | 完全不需要，HTML 已打包进 assets |
| 签名 | v1 + v2 + v3 三种方案同时具备 |
| 屏幕 | smallScreens 到 xlargeScreens，anyDensity |
| 方向 | fullSensor，横竖屏自动适应 |

签名 v1 覆盖 Android 4.0 至 6.0，v2 覆盖 7.0 至 10，v3 覆盖 11 以上，三个方案并存，全版本都能通过校验。

## 三、能否真正运行，取决于 WebView 内核

这是 WebView 套壳应用，游戏本体是 HTML/JS/CSS，所以可安装范围远大于可运行范围。

游戏源码用到 ES6（const/let/箭头函数/模板字符串/展开运算符）和 CSS Grid、clamp()、:where()、inset。

| Android 版本 | 实际 WebView 版本 | 结果 |
| --- | --- | --- |
| 4.0 - 4.4 | 系统内置旧内核 | 显示中文提示页，不会白屏 |
| 5.0 - 5.1 | Chromium 37-39 | 显示中文提示页 |
| 6.0 | Chromium 44-47 | 显示中文提示页 |
| 7.0 - 7.1 | Chromium 51-58 | 能跑，CSS Grid 支持不完整，布局可能错位 |
| 8.0 - 9 | Chromium 58-66 | 基本正常 |
| 10 及以上 | Chromium 74+ | 完整支持 |

已内置启动检测（android-src/guard.js，构建时内联进 assets/index.html 的 head）：
不满足条件时渲染一页中文提示，写明原因和解决办法，而不是给用户看白屏。

若设备装有可独立更新的 Android System WebView（Android 5.0 之后基本都支持），
旧机型也能升级内核后正常游玩。

## 四、怎么安装

1. 手机文件管理器打开 Download/Wanhao-Chess-App/
2. 点 wanhao-chess-v1.0.1.apk
3. 允许「安装未知应用」（首次会提示，属正常）
4. 安装完桌面出现红色「棋」字图标

华为设备可能提示「未经华为安全检测」，选继续安装即可，这是自有签名包的通例。

## 五、工程源码

android-src/ 是完整可重编译的工程：

    android-src/
    ├── AndroidManifest.xml
    ├── guard.js                        启动内核检测
    ├── assets/index.html               游戏本体（已内联 guard）
    ├── java/com/wanhao/chess/MainActivity.java
    └── res/mipmap-*/ic_launcher.png    五套密度图标

重编译命令（需 aapt2 / d8 / zipalign / apksigner / android.jar）：

    javac -source 8 -target 8 -bootclasspath android.jar -d obj java/com/wanhao/chess/MainActivity.java
    d8 --min-api 14 --lib android.jar --output obj $(find obj -name '*.class')
    aapt2 compile --dir res -o compiled/res.zip
    aapt2 link -o out.unaligned.apk -I android.jar --manifest AndroidManifest.xml -A assets compiled/res.zip --min-sdk-version 14 --target-sdk-version 34
    zip -X out.unaligned.apk classes.dex
    zipalign -f -p 4 out.unaligned.apk out.aligned.apk
    apksigner sign --ks keystore.jks --ks-key-alias wanhao --min-sdk-version 14 --out wanhao-chess.apk out.aligned.apk

签名密钥在构建机 /home/wanhao/apk/src/keystore.jks，
口令 wanhao2026，别名 wanhao，RSA 2048，有效期 36500 天。
后续升级必须用同一密钥签名，否则会变成两个应用、无法覆盖安装。

## 六、已验证与未验证

已验证：
- 签名三方案全部通过 apksigner verify
- 清单解析正确：包名、版本、minSdk 14、targetSdk 34、中文应用名、启动 Activity
- 清单零权限
- classes.dex 结构合法（magic dex\\n035，文件长度与头字段一致）
- assets/index.html 的 md5 与构建源产物一致（a8eeedbf...）
- 游戏本体通过 10 项单元测试

未验证：
- 本机（Android 12 / 鸿蒙）实机启动画面未抓取到，安装需用户在手机上确认
- 因此启动后的首屏渲染建议由你装好后自行确认一次
