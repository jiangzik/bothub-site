<script setup lang="ts">
const { locale, localePath } = useDocusI18n()
const docsPath = useDocsPath()

const isZh = computed(() => locale.value !== 'en')
const detectedPlatform = useDetectedPlatform()
const { status: downloadStatus, error: downloadError, refresh: retryDownloads } = useVersionManifest()

const copy = computed(() => isZh.value ? {
  heroTitle: ['好用的 AI，', '都在这一个 App 里'],
  heroSubtitle: 'GPT、Claude、Gemini、DeepSeek 等模型，登录就能用。它还能读你的文件、开网页、跑命令；出门在外，用手机也能接着管。',
  alsoOn: '也支持',
  allPlatforms: '全部平台',
  guide: '查看常见问题',
  labels: { features: '功能', continuity: '跨端' },
  capabilitiesTitle: '说一声，它自己动手',
  capabilitiesIntro: '你说要做什么，它会自己去翻文件、开网页、跑命令。删文件这类操作，会先问过你。',
  features: {
    computer: {
      title: '帮你操作电脑',
      body: '整理文件夹、从网页上抄数据、在终端里跑脚本。动手改东西之前，会先征求你同意。',
    },
    knowledge: {
      title: '项目文件夹里的资料，直接问',
      body: '把项目绑定到本地文件夹，PDF、Word、表格、幻灯片和代码它都能直接检索和读取，不用反复上传。',
    },
    automation: {
      title: '定时自动跑，结果发到手机',
      body: '比如每天早上 9 点整理行业新闻，每周五汇总周报，做完发到微信、QQ、飞书或 Telegram。',
    },
  },
  toolIndex: [
    { title: '文件', meta: '整理、改名、写入' },
    { title: '浏览器', meta: '打开网页、读内容、点按钮' },
    { title: '终端和 MCP', meta: '跑命令、接入更多工具' },
  ],
  knowledgeFormats: ['PDF', 'Word', 'Excel', 'PPT', '代码'],
  knowledgeLabel: '直接读取',
  knowledgeOutcome: '不用反复上传',
  automation: [
    { meta: '每天 09:00', title: '按时开始', body: '按时间或事件自动启动' },
    { meta: '在你的电脑上', title: '自动做完', body: '调用模型和工具把事办完' },
    { meta: '发到手机', title: '收到结果', body: '微信、QQ、飞书或 Telegram' },
  ],
  continuityTitle: '人不在电脑前，也能管上面的任务',
  continuityBody: '用 Android 手机连上家里或公司的电脑，电脑上的对话在手机上实时接着看；要你批准的操作，直接在手机上点允许。Claude Code、Codex 也能在手机终端里接着用。iOS 版正在做。',
  continuityChannels: [
    { label: 'desktop', title: '在电脑上干活', meta: 'macOS · Windows · Linux' },
    { label: 'phone', title: '在手机上接着看、直接批准', meta: 'Android · iOS 开发中' },
    { label: 'im', title: '在聊天软件里派活、收结果', meta: '微信 · QQ · 飞书 · Telegram' },
  ],
  downloadTitle: '下载 BotHub',
  downloadBody: '免费。电脑版功能最全，手机版可以远程接着用。',
  desktopGroup: '电脑',
  mobileGroup: '手机',
  apkLabel: '直接安装，不用应用商店',
  resourcesTitle: '使用帮助',
  resources: [
    { title: '常见问题', body: '安装、网络、模型和功能使用', to: '/faq/overview' },
    { title: '开发者 API', body: '用 API Key 在自己的程序里调用对话、生图和视频模型', to: '/api/overview' },
    { title: 'macOS 安装指南', body: '首次安装和启动问题的处理方法', to: '/faq/macos-install' },
  ],
  community: '有问题或想法？来 QQ 群聊聊。',
  join: '加入 QQ 群',
} : {
  heroTitle: ['The AI you want,', 'all in one app'],
  heroSubtitle: 'Use GPT, Claude, Gemini, DeepSeek and more right after you sign in. BotHub can also read your files, open web pages, and run commands. Away from your desk? Pick it up on your phone.',
  alsoOn: 'Also on',
  allPlatforms: 'All platforms',
  guide: 'Read the FAQ',
  labels: { features: 'Features', continuity: 'On the go' },
  capabilitiesTitle: 'Ask for it. BotHub does the work.',
  capabilitiesIntro: 'Tell it what you need and it goes through your files, opens web pages, and runs commands to get it done. It checks with you before anything risky, like deleting files.',
  features: {
    computer: {
      title: 'Works on your computer',
      body: 'Tidy up a folder, copy data off a web page, run a script in the terminal. It asks before it changes anything.',
    },
    knowledge: {
      title: 'Point it at a folder, ask right away',
      body: 'Link a project to any local folder. BotHub searches and reads PDFs, Word docs, spreadsheets, slides, and code directly — no re-uploading.',
    },
    automation: {
      title: 'Runs on a schedule, reports to your phone',
      body: 'Summarize industry news every morning at 9, or pull together a weekly report on Fridays. Results arrive in WeChat, QQ, Feishu, or Telegram.',
    },
  },
  toolIndex: [
    { title: 'Files', meta: 'Organize, rename, write' },
    { title: 'Browser', meta: 'Open pages, read, click' },
    { title: 'Terminal & MCP', meta: 'Run commands, plug in tools' },
  ],
  knowledgeFormats: ['PDF', 'Word', 'Excel', 'Slides', 'Code'],
  knowledgeLabel: 'Direct access',
  knowledgeOutcome: 'No re-uploading',
  automation: [
    { meta: 'Every day 09:00', title: 'Starts on time', body: 'On a schedule or an event' },
    { meta: 'On your computer', title: 'Gets it done', body: 'Models and tools do the work' },
    { meta: 'To your phone', title: 'Result delivered', body: 'WeChat, QQ, Feishu, or Telegram' },
  ],
  continuityTitle: 'Away from your desk? Your tasks keep going.',
  continuityBody: 'Connect your Android phone to your computer at home or at work. Follow its conversations live and approve actions from your phone when it asks. Claude Code and Codex keep going in the phone terminal too. iOS is in development.',
  continuityChannels: [
    { label: 'desktop', title: 'Does the work on your computer', meta: 'macOS · Windows · Linux' },
    { label: 'phone', title: 'Follow along and approve from your phone', meta: 'Android · iOS in development' },
    { label: 'im', title: 'Send tasks and get results in chat', meta: 'WeChat · QQ · Feishu · Telegram' },
  ],
  downloadTitle: 'Download BotHub',
  downloadBody: 'Free. The desktop app does everything; the phone app lets you pick up where you left off.',
  desktopGroup: 'Desktop',
  mobileGroup: 'Mobile',
  apkLabel: 'Install directly, no app store',
  resourcesTitle: 'Help',
  resources: [
    { title: 'FAQ', body: 'Installation, networking, models and features', to: '/faq/overview' },
    { title: 'Developer API', body: 'Call chat, image and video models with an API key', to: '/api/overview' },
    { title: 'macOS Install Guide', body: 'Help with installation and first launch', to: '/faq/macos-install' },
  ],
  community: 'Questions or ideas? Come chat in our QQ group.',
  join: 'Join QQ Group',
})
</script>

<template>
  <div class="refined-landing">
    <section class="signal-hero" aria-labelledby="signal-hero-title">
      <div class="signal-hero-grid">
        <div class="signal-hero-copy">
          <h1 id="signal-hero-title">{{ copy.heroTitle[0] }}<br>{{ copy.heroTitle[1] }}</h1>
          <p class="signal-hero-lede">{{ copy.heroSubtitle }}</p>
          <div class="signal-hero-actions">
            <HeroDownloadButton />
            <NuxtLink class="signal-button signal-button-quiet" :to="docsPath('/faq/overview')">{{ copy.guide }} <span aria-hidden="true">→</span></NuxtLink>
          </div>
          <p class="signal-platforms">
            <span>{{ copy.alsoOn }}</span>
            <span v-for="name in ['macOS', 'Windows', 'Linux', 'Android']" :key="name" class="signal-platform">{{ name }}</span>
            <a href="#download">{{ copy.allPlatforms }} →</a>
          </p>
        </div>

        <ProductDemo class="signal-hero-demo" />
      </div>
    </section>

    <section id="download" class="signal-download" aria-labelledby="download-title">
      <div class="signal-download-head"><div><h2 id="download-title">{{ copy.downloadTitle }}</h2></div><div class="signal-download-meta"><VersionBadge :label="isZh ? '最新版本' : 'Latest version'" /><p>{{ copy.downloadBody }}</p></div></div>
      <p v-if="downloadStatus === 'idle' || downloadStatus === 'pending'" class="signal-download-notice" role="status">{{ isZh ? '正在获取最新版本…' : 'Loading the latest release…' }}</p>
      <p v-else-if="downloadError" class="signal-download-notice" role="alert">{{ isZh ? '下载信息加载失败，请重试。' : 'Could not load downloads. Please try again.' }} <button type="button" @click="retryDownloads()">{{ isZh ? '重试' : 'Retry' }}</button></p>
      <div class="signal-download-groups" :data-mobile-first="detectedPlatform === 'android' || undefined">
        <div class="signal-download-group">
          <p>{{ copy.desktopGroup }}</p>
          <div class="signal-download-grid"><DownloadMacButton label="Apple Silicon (arm64)" /><DownloadWindowsButton label="Windows 10+" /><DownloadLinuxButton label="AppImage" /></div>
        </div>
        <div class="signal-download-group">
          <p>{{ copy.mobileGroup }}</p>
          <div class="signal-download-grid signal-download-grid-mobile"><DownloadApkButton :label="copy.apkLabel" /><DownloadGooglePlayButton /></div>
        </div>
      </div>
    </section>

    <section id="capabilities" class="signal-section signal-capabilities" aria-labelledby="capabilities-title">
      <header class="signal-section-head">
        <div><p class="signal-section-index">{{ copy.labels.features }}</p><h2 id="capabilities-title">{{ copy.capabilitiesTitle }}</h2></div>
        <p>{{ copy.capabilitiesIntro }}</p>
      </header>

      <div class="signal-capability-stack">
        <article class="signal-capability-row">
          <div class="signal-capability-copy"><h3>{{ copy.features.computer.title }}</h3><p>{{ copy.features.computer.body }}</p></div>
          <div class="signal-tool-index">
            <div v-for="item in copy.toolIndex" :key="item.title"><strong>{{ item.title }}</strong><em>{{ item.meta }}</em></div>
          </div>
        </article>

        <article class="signal-capability-row">
          <div class="signal-capability-copy"><h3>{{ copy.features.knowledge.title }}</h3><p>{{ copy.features.knowledge.body }}</p></div>
          <div class="signal-knowledge-field">
            <div class="signal-knowledge-types"><span v-for="format in copy.knowledgeFormats" :key="format">{{ format }}</span></div>
            <div class="signal-knowledge-outcome"><span>{{ copy.knowledgeLabel }}</span><strong>{{ copy.knowledgeOutcome }}</strong></div>
          </div>
        </article>

        <article class="signal-capability-row">
          <div class="signal-capability-copy"><h3>{{ copy.features.automation.title }}</h3><p>{{ copy.features.automation.body }}</p></div>
          <div class="signal-run-sequence">
            <div v-for="item in copy.automation" :key="item.title"><span>{{ item.meta }}</span><strong>{{ item.title }}</strong><small>{{ item.body }}</small></div>
          </div>
        </article>
      </div>
    </section>

    <section id="continuity" class="signal-section signal-continuity" aria-labelledby="continuity-title">
      <div class="signal-continuity-copy">
        <p class="signal-section-index">{{ copy.labels.continuity }}</p>
        <h2 id="continuity-title">{{ copy.continuityTitle }}</h2>
        <p>{{ copy.continuityBody }}</p>
        <ul class="signal-continuity-ledger">
          <li v-for="channel in copy.continuityChannels" :key="channel.label">
            <strong>{{ channel.title }}</strong><small>{{ channel.meta }}</small>
          </li>
        </ul>
      </div>
      <div class="signal-continuity-stage">
        <PhoneDemo />
      </div>
    </section>


    <section id="resources" class="signal-section signal-resources" aria-labelledby="resources-title">
      <header class="signal-resources-head"><h2 id="resources-title">{{ copy.resourcesTitle }}</h2></header>
      <div class="signal-resource-grid"><NuxtLink v-for="item in copy.resources" :key="item.title" :to="docsPath(item.to)"><strong>{{ item.title }}</strong><small>{{ item.body }}</small><i>↗</i></NuxtLink></div>
      <div class="signal-community"><p>{{ copy.community }}</p><JoinQqGroupButton id-label="QQ">{{ copy.join }}</JoinQqGroupButton></div>
    </section>
  </div>
</template>
