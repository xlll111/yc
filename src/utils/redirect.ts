// 登录/跳转目标解析：集中收口，避免各页面各写一套规则
const AUTH_ROUTES = ['/login', '/login/shxzhy', '/register']

/** 是否为登录/注册类页面（避免登录成功后跳回登录页形成死循环） */
export function isAuthRoute(path: string): boolean {
  return AUTH_ROUTES.some((p) => path === p || path.startsWith(p + '/'))
}

/**
 * 校验并归一化 redirect 查询参数。
 * 只接受站内绝对路径（单个 / 开头），拒绝外链、协议相对地址（//host）与登录/注册页。
 * 兼容 query 值被解析成数组（?redirect=/a&redirect=/b）的情况。
 */
export function safeRedirect(raw: unknown): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string') return null
  const target = value.trim()
  if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) return null
  const path = target.split(/[?#]/)[0]
  if (!path || isAuthRoute(path)) return null
  return target
}

/** 按角色决定登录后的默认落地页：管理员进控制台，其余进个人中心 */
export function homeForRole(role: number): string {
  return role >= 2 ? '/dash' : '/user'
}

/** 登录成功后的目标：优先使用合法 redirect，否则按角色取默认页 */
export function resolvePostLoginTarget(rawRedirect: unknown, role: number): string {
  return safeRedirect(rawRedirect) ?? homeForRole(role)
}
