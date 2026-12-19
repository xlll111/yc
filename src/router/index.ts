import { createRouter, createWebHistory, createWebHashHistory } from 'vue-router'
import { useLoadingStore } from '@/stores/loading'
import { useUserStore } from '@/stores/userStore'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
const Home = () => import('@/views/Home.vue')
const Login = () => import('@/views/Login.vue')
const ShxzhyLogin = () => import('@/views/ShxzhyLogin.vue')
const Register = () => import('@/views/Register.vue')
const About = () => import('@/views/AboutView.vue')
const Dash = () => import('@/views/Dash.vue')
const User = () => import('@/views/User.vue')
const Cloud = () => import('@/views/cloud/CloudPage.vue')
const ClientsList = () => import('@/views/ClientsList.vue')
const GlobalSetting = () => import('@/views/GlobalSetting.vue')
const EmailVerify = () => import('@/views/EmailVerify.vue')
const Authorize = () => import('@/views/Authorize.vue')

const Client = () => import('@/views/Client.vue')
const Overview = () => import('@/views/client/Overview.vue')
const Setting = () => import('@/views/client/Setting.vue')
const Netauth = () => import('@/views/client/NetAuth.vue')
const WhiteList = () => import('@/views/client/WhiteList.vue')
const UDiskAllow = () => import('@/views/client/UDiskAllow.vue')
const DnsUrl = () => import('@/views/client/DnsUrl.vue')
const QuickCommand = () => import('@/views/client/QuickCommand.vue')
const RealtimeControl = () => import('@/views/client/RealtimeControl.vue')

const WeeklyClientReport = () => import('@/views/weekly-report/index.vue')
const GlobalWeeklyReport = () => import('@/views/weekly-report-console/WeeklyReportPanel.vue')

const ShxzhyDrive = () => import('@/views/ShxzhyDrive.vue')

const Blank = () => import('@/components/blank.vue')
const E404 = () => import('@/views/E404.vue')
console.log(import.meta.env.VITE_ZXHY) // 输出 'true' 或 'false' 根据环境变量设置
const router = createRouter({
  history:
    import.meta.env.VITE_ZXHY === 'true'
      ? createWebHashHistory(import.meta.env.BASE_URL)
      : createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Home',
      component: Home,
      meta: {
        title: '首页',
      },
    },
    {
      path: '/login',
      name: 'Login',
      component: Login,
      meta: {
        title: '登录',
      },
    },
    {
      path: '/login/shxzhy',
      name: 'ShxzhyLogin',
      component: ShxzhyLogin,
      meta: {
        title: '慧云登录',
      },
    },
    {
      path: '/register',
      name: 'Register',
      component: Register,
      meta: {
        title: '注册',
      },
    },
    {
      path: '/oauth/authorize',
      name: 'OAuthAuthorize',
      component: Authorize,
      meta: {
        title: 'OAuth授权',
      },
    },
    {
      path: '/dash',
      name: 'Dash',
      component: Dash,
      children: [
        {
          path: '',
          name: 'Dash0',
          redirect: '/dash/clients',
        },
        {
          path: 'clients',
          name: 'clients',
          component: ClientsList,
        },
        {
          path: 'client',
          name: 'client',
          component: Client,
          children: [
            {
              path: 'overview',
              name: 'overview',
              component: Overview,
            },
            {
              path: 'setting',
              name: 'setting',
              component: Setting,
            },
            {
              path: 'quick_command',
              name: 'quick_command',
              component: QuickCommand,
            },
            {
              path: 'realtime_control',
              name: 'realtime_control',
              component: RealtimeControl,
            },
            {
              path: 'authorize_net',
              name: 'authorize_net',
              component: Netauth,
            },
            {
              path: 'net_whitelist',
              name: 'net_whitelist',
              component: WhiteList,
            },
            {
              path: 'udisk_records',
              name: 'udisk_records',
              component: UDiskAllow,
            },
            {
              path: 'url_records',
              name: 'url_records',
              component: DnsUrl,
            },
            {
              path: ':pathMatch(.*)*',
              name: 'ClientBlank',
              component: Blank,
            },
          ],
        },
        {
          path: 'global_settings',
          name: 'GlobalSetting',
          component: GlobalSetting,
        },
        {
          path: 'global_settings/weekly_report',
          name: 'GlobalWeeklyReport',
          component: GlobalWeeklyReport,
          meta: {
            title: '周报',
          },
        },
        {
          path: ':pathMatch(.*)*',
          name: 'DashBlank',
          component: Blank,
        },
      ],
      meta: {
        title: '控制台',
        requiresAuth: 2,
      },
    },
    {
      path: '/about',
      name: 'About',
      component: About,
      meta: {
        title: '关于',
      },
    },
    {
      path: '/user',
      name: 'User',
      component: User,
      meta: {
        title: '个人中心',
      },
    },
    {
      path: '/cloud',
      name: 'Cloud',
      component: Cloud,
      meta: { requiresAuth: 0 },
    },
    {
      path: '/docs',
      name: 'Docs',
      beforeEnter() {
        window.location.replace('/docs')
      },
      component: Home,
    },
    {
      path: '/weekly_report',
      name: 'WeeklyClientReport',
      component: WeeklyClientReport,
    },
    {
      path: '/email_verify',
      name: 'EmailVerify',
      component: EmailVerify,
      meta: {
        title: '邮箱验证',
      },
    },
    {
      path: '/d',
      name: 'Doc',
      beforeEnter() {
        window.location.replace('https://xlll111.lanzouq.com/b00efkxesb')
      },
      component: Home,
    },
    {
      path: '/shxzhy_drive',
      name: 'ShxzhyDrive',
      component: ShxzhyDrive,
      meta: {
        title: '慧云云盘镜像',
        requiresAuth: 1,
      },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'E404',
      component: E404,
      meta: {
        title: '404',
      },
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0 }
  },
})

// router.beforeEach((to, from) => {
//   const SPECIAL_KEY_PATTERN = /\.shxzhy\.cn\/.*$/

//   // 收集所有需要转换的 key（to 优先，from 补充）
//   const allKeys = new Set<string>([
//     ...Object.keys(to.query),
//     ...Object.keys(from.query),
//   ])

//   const specialKeys = [...allKeys].filter((key) =>
//     SPECIAL_KEY_PATTERN.test(key)
//   )

//   if (specialKeys.length === 0) return true

//   const newQuery: Record<string, any> = { ...to.query }

//   specialKeys.forEach((key) => {
//     const value = to.query[key] ?? from.query[key]
//     delete newQuery[key]
//     newQuery['xzhy_ext_query_v2_expanded_param_longer_name_abcdefghijklmnopqrstuvwxyz'] = key
//   })

//   if (isSameQuery(newQuery, to.query)) return true

//   return {
//     path: to.path,
//     query: newQuery,
//     hash: to.hash,
//     replace: true,
//   }
// })

// 简单比较两个 query 对象是否相同
function isSameQuery(a: Record<string, any>, b: Record<string, any>) {
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every((k) => a[k] === b[k])
}

// function fullEncode(str: string) {
//   return str
//     .split('')
//     .map((ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'))
//     .join('')
// }

let loadingTimeout: number | null = null

// router.beforeEach((to, from) => {
//   const loadingStore = useLoadingStore()
//   if (to.meta.title) {
//     document.title = to.meta.title as string
//   }
//   // 清除之前的超时
//   if (loadingTimeout) clearTimeout(loadingTimeout)

//   // 延迟显示loading，避免闪烁（页面加载很快时）
//   loadingTimeout = setTimeout(() => {
//     loadingStore.showLoading(`加载 ${to.meta.title || '页面中'}...`)
//   }, 400)

//   return true
// })

// router.beforeEach(async (to, from) => {
//   const userStore = useUserStore()
//   const newPath = to.path
//   const oldPath = from.path
//   if (newPath === oldPath) return

//   const checkLogin = async () => {
//     if (!userStore.getIsLoggedIn) {
//       ElMessage.error('请先登录')
//       return '/login' // 返回目标路由，交给 beforeEach 处理
//     }
//     return true
//   }

//   const checkUserRole = async () => {
//     try {
//       if (!(await userStore.checkUserRole(2))) {
//         ElMessage.warning('您没有权限查看该页面')
//         if (!(await userStore.checkUserRole(1))) {
//           ElMessage.warning('请完成用户验证')
//           return '/user'
//         }
//         return false // 表示中断导航
//       }
//       return true
//     } catch (error) {
//       ElMessage.error(`用户验证失败: ${error}`)
//       return false
//     }
//   }
//   const meta = to.meta
//   if (meta.requiresAuth) {
//     const login = await checkLogin()
//     if (login !== true) return login // 未登录 → 跳 /login
//   }

//   if (newPath === '/dash') {
//     const login = await checkLogin()
//     if (login !== true) return login // 未登录 → 跳 /login
//     const role = await checkUserRole()
//     if (role !== true) return role // 没权限 → 跳 /user 或中断
//     return '/dash/clients'
//   } else if (newPath.startsWith('/dash')) {
//     const login = await checkLogin()
//     if (login !== true) return login // ← 关键：检查返回值
//     const role = await checkUserRole()
//     if (role !== true) return role // ← 关键：检查返回值
//     return true
//   }
// })

const STICKY_KEY = 'xzhy_ext_query_v2_expanded_param_longer_name_abcdefghijklmnopqrstuvwxyz'
router.beforeEach(async (to, from) => {
  const userStore = useUserStore()
  const loadingStore = useLoadingStore()

  // // 1. query 重写（放最前，且重定向时不要有副作用）
  // const SPECIAL_KEY_PATTERN = /\.shxzhy\.cn\/.*$/
  // const allKeys = new Set([...Object.keys(to.query), ...Object.keys(from.query)])
  // const specialKeys = [...allKeys].filter(k => SPECIAL_KEY_PATTERN.test(k))
  // if (specialKeys.length > 0) {
  //   const newQuery = { ...to.query }
  //   specialKeys.forEach(k => {
  //     const value = to.query[k] ?? from.query[k]
  //     delete newQuery[k]
  //     newQuery[STICKY_KEY] = k
  //   })
  //   if (!isSameQuery(newQuery, to.query)) {
  //     return { path: to.path, query: newQuery, hash: to.hash, replace: true }
  //   }
  // }

  // // 1.1. sticky 透传：to 里没有、from 里有 → 补上
  // const stickyValue = to.query[STICKY_KEY] ?? from.query[STICKY_KEY]
  // if (stickyValue !== undefined && to.query[STICKY_KEY] !== stickyValue) {
  //   return {
  //     path: to.path,
  //     query: { ...to.query, [STICKY_KEY]: stickyValue },
  //     hash: to.hash,
  //     replace: true,
  //   }
  // }

  // 2. 鉴权（先鉴权，再设 title / loading，避免被踢时闪标题）
  const requiredRole = to.meta.requiresAuth // number | undefined
  if (requiredRole !== undefined) {
    if (!userStore.getIsLoggedIn) {
      ElMessage.error('请先登录')
      return {
        path: '/login',
        query: { redirect: to.fullPath },
      }
    }

    // 0 表示只要登录即可，不校验角色
    if (requiredRole > 0 && !(await userStore.checkUserRole(requiredRole))) {
      ElMessage.warning('您没有权限查看该页面')
      if (!(await userStore.checkUserRole(1))) {
        ElMessage.warning('请完成用户验证')
        return '/user'
      }
      return false
    }
  }

  // 3. 副作用：title + loading
  if (to.meta.title) document.title = to.meta.title

  if (loadingTimeout) clearTimeout(loadingTimeout)
  loadingTimeout = window.setTimeout(() => {
    loadingStore.showLoading(`加载 ${to.meta.title || '页面中'}...`)
  }, 400)

  return true
})

router.afterEach((to, from) => {
  const loadingStore = useLoadingStore()

  // 清除延迟显示的loading
  if (loadingTimeout) {
    clearTimeout(loadingTimeout)
    loadingTimeout = null
  }

  // 隐藏loading
  loadingStore.hideLoading()
})

export default router
