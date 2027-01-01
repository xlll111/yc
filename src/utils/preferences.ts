// 登录页本地偏好：只保存非敏感状态（不保存用户名、密码）
const REMEMBER_ME_KEY = 'yc_login_remember_me'

/** 读取「记住我」勾选状态 */
export function getRememberMe(): boolean {
  try {
    return localStorage.getItem(REMEMBER_ME_KEY) === '1'
  } catch {
    return false
  }
}

/** 保存「记住我」勾选状态（隐私模式等写入失败时静默忽略） */
export function setRememberMe(remember: boolean): void {
  try {
    if (remember) {
      localStorage.setItem(REMEMBER_ME_KEY, '1')
    } else {
      localStorage.removeItem(REMEMBER_ME_KEY)
    }
  } catch {
    // ignore
  }
}
