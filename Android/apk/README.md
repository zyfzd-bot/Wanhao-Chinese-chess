# 婉皓象棋 · Android 离线版 v1.0.1

**[下载安装包 · 161 KiB](https://raw.githubusercontent.com/zyfzd-bot/Wanhao-Chinese-chess/main/Android/apk/wanhao-chess-v1.0.1.apk)**　｜　[源码 ZIP](wanhao-chess-v1.0.1-source.zip)　｜　[在线查看源码](../source/)　｜　[校验清单](SHA256SUMS)

安装后点桌面的「婉皓象棋」即可开局，无需登录。应用使用 Android 系统 WebView 加载随包附带的棋盘、字体和人机引擎。安装包未声明联网权限，也没有申请其他 Android 权限。

## 安装与更新

1. 在安卓手机上下载上方的 APK。源码 ZIP 供开发者阅读，手机安装只需要 APK。
2. 从下载记录或文件管理器打开安装包。若系统要求允许此来源安装应用，请先核对来源与文件，再按系统提示操作。安装后可关闭该授权。
3. 打开游戏，选择「新对局」设置执棋方、局时和电脑棋力。想练习杀法，可以先试「残局练习」里的卧槽马。

更新时优先直接安装新版。若系统提示签名冲突，请核对安装来源与证书，勿直接卸载旧版。卸载可能清除应用数据。

## 兼容性与排查

- 清单声明最低 Android 4.0（API 14），目标 API 34。能否运行还取决于 WebView 对现代 JavaScript 的支持。建议使用能更新系统 WebView 的设备。
- **白屏或提示内核过旧**　更新 Android System WebView 或 Chrome，关闭应用后重新打开。系统已停止提供更新时，可以改用[浏览器版](../../README.md)。
- **安装失败**　检查存储空间、系统限制及安装包完整性。不要关闭系统安全扫描。
- **没有声音**　检查媒体音量和棋厅右上角的音效开关。

## 版本与校验

| 项目 | 内容 |
| --- | --- |
| 应用包名 | `com.wanhao.chess` |
| 版本 | 1.0.1（versionCode 2） |
| APK 大小 | 164,786 字节 |
| APK 签名 | v1、v2、v3 |
| APK SHA-256 | `9985dd8d26f744e560a8e6ca0390c91a59cf688d57c8d7ad9257b86698121c01` |
| 签名证书 SHA-256 | `10396b14833c36327c04dee4feb76bf8040bc74f5b14b8b2232e870453848e81` |

在本目录执行 `sha256sum -c SHA256SUMS` 可检查 APK 和源码压缩包。Android SDK 用户还可以运行 `apksigner verify --verbose --print-certs wanhao-chess-v1.0.1.apk` 核对证书。

v1.0.1 增加了启动兼容性检测，部分旧版 WebView 会显示中文更新提示。v1.0.0 为首个安卓版本。

## 源码说明

[MainActivity.java](../source/java/com/wanhao/chess/MainActivity.java) 负责加载本地页面。[AndroidManifest.xml](../source/AndroidManifest.xml) 声明版本和系统要求。[guard.js](../source/guard.js) 已嵌入 [assets/index.html](../source/assets/index.html)，该 HTML 与此版本 APK 内的文件逐字节一致。

源码归档包含 Java、清单、资源及离线页面，未附 Gradle 工程和签名私钥。仓库根目录的 `build.py` 只生成网页版，修改网页版后不会自动更新已发布的 APK。
