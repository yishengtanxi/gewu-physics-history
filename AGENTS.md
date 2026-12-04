<!-- RDFZ lesson integration -->
# 格物课件接入说明

本候选使用 shared 服务模式。三个 HTML 引用 JSX，仓库没有可直接发布的编译成品。package.json 的 build 先执行 Vite 多页面构建，再执行 scripts/package-server.mjs；前端输出 dist/frontend，服务输出 dist/server。Vite 使用平台提供的 NEXT_PUBLIC_BASE_PATH 配置公共资源基址。

平台分别发布前端目录内容和服务入口所在目录内容。服务入口 index.mjs 从同目录读取 eras.json，从 rdfz-runtime/server.cjs 导入官方 SDK；打包脚本将这两项放入服务目录，入口不依赖仓库源码或运行时 node_modules。SDK 提供静态文件服务和业务请求分发。只读健康接口为 /api/health，在身份检查和模型调用之前处理，不初始化业务存储。

## 身份与匿名教学

src/platform.js 随三个真实入口通过 mount.jsx 加载。先安装 message 监听器，再读取 api/session。消息同时检查来源窗口和同源 origin，按身份内容去重；首次快照及学生、班级、分组或退出变化会清除旧身份并重新确认服务端会话。代次检查丢弃迟到的会话和模型结果，不刷新 iframe。

当前页面没有账号、教师界面或服务器个人记录。gewu-progress 继续作为原有本机通关记录，不宣称同步，不要求登录；展开板块、查看关卡、翻页、实验、报告下载和离线引导保持匿名可用。在线点评使用平台身份及模型授权，匿名请求在服务器被拒绝，不调用模型。用户主动提交在线点评且未确认身份时才请求宿主登录；本次在线请求停止，已有离线引导继续工作，确认后用户可再次提交。

主动登录函数为 src/platform.js 的 requestLogin。例如在未来已有业务按钮的点击处理器中调用 requestLogin()；不得在启动、进度保存、会话读取或身份通知中调用。readIdentity() 读取已确认身份，await confirmIdentity() 可重新读取服务端会话。未来受保护操作可以先 await requireIdentity()，返回 false 时停止本次操作。消息中的学生信息只作为同步通知，服务端 context.student 和 context.teacher 才能作为授权依据。

服务当前不持久化回答、附件或模型结果，因此没有全局文件存储需要迁移。未来新增个人数据时，每次请求确认身份后使用 context.dataScope.dataRoot，并按平台稳定身份校验记录所有者；教师权限必须检查 context.teacher，不以姓名、邮箱或浏览器传入 ID 授权。

## 在线点评

server/index.mjs 的 review(request, runtimeServices) 保留原时代背景、提示词、文本输入、回答长度限制及错误响应，调用当前请求的 runtimeServices.chatCompletion，读取结果 content。模型由平台选择；在线调用不再读取供应商密钥、模型名或端点环境变量。所有实际模型调用均由库仑关的解释和检验提交触发，没有定时模型任务或浏览器供应商直连。失败时保留原离线点评流程。README 中原有独立服务及供应商配置描述属于旧部署方式，本候选的平台接入方式以本说明为准。

## 导航及核对范围

mount.jsx 在同步渲染后为首页两个开放实验卡片和子页返回链接生成真实 href。路径按当前课件目录解析，无尾斜杠的课件首页和普通 HTML 子页都可使用，并保留教师挂载目录。没有给具体 HTML 文档地址追加斜杠，也没有新增内联点击处理器。三个页面及其 CSS、动画依赖由 Vite 的实际入口图打包。

本次只读检查了 HTML、前端入口、导航、模型调用、服务实现、构建脚本及发布后的依赖布局。没有执行仓库脚本、安装依赖、运行构建或实际启动服务；浏览器交互和部署运行仍需在候选落地后验证。
