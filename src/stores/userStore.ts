// stores/userStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { userApi } from '@/api/user'
import { defineAsyncState } from './AsyncState'
import { sha256Hex } from '@/utils/crypto'
// 用户信息类型定义
export interface UserInfo {
  id: number
  username: string
  email: string
  emailVerified: boolean
  avatar?: string
  role: number
  dingtalkBind: boolean
  permissions?: string[]
}
export interface USerGlobalSettings {
  id: number
  dingtalkFileTransfer: boolean
  dingtalkFileTransferClientList?: string[]
}
export interface UserInfoChangeRequest {
  username?: string
  email?: string
}
export interface UserInfoChangePasswordRequest {
  oldPassword: string
  newPassword: string
}

// 登录请求参数类型
export interface LoginParams {
  username: string
  password: string
  rememberMe: boolean
}
export interface RegisterParams {
  username: string
  password: string
  email: string
}
export interface RegisterRequest {
  username: string
  passwordhash: string
  email: string
}
export interface LoginRequest {
  username: string
  passwordhash: string
  rememberMe: boolean
}
// 登录响应类型
export interface LoginResponse {
  token: string
  userInfo: UserInfo
}
// OAuth授权请求参数类型
export interface OAuthAuthorizeRequest {
  client_id: string
  redirect_uri: string
  response_type: string
  scope: string
  state: string
  code_challenge?: string
  code_challenge_method?: string
}

export interface OAuthAuthorizeResponse {
  redirect_url: string
}

// 慧云服务连通状态
export interface ShxzhyStatus {
  available: boolean
  message?: string
}

// 慧云登录请求参数类型（密码传明文，由服务端转发给慧云校验）
// 第二步（设置 YC 账号）：ycUsername 与 ycPasswordHash 必须成对提供
export interface ShxzhyLoginParams {
  userName: string
  password: string
  rememberMe?: boolean
  captchaId?: string
  captchaValue?: string
  ycUsername?: string
  ycPasswordHash?: string
}

// 慧云登录请求体
export interface ShxzhyLoginRequest {
  userName: string
  password: string
  rememberMe?: boolean
  captchaId?: string
  captchaValue?: string
  ycUsername?: string
  ycPasswordHash?: string
}

// 慧云登录响应类型
// 成功: { success: true, token, userInfo, isNewUser }
// 需要验证码: { success: false, details, data: { captcha_id, captcha_image_base64 }, error_code: 'HY_CAPTCHA_REQUIRED' }
// 账密错误 / 服务不可用: { success: false, details, service_unavailable?, error_code? }
// 未绑定 YC 账号: { success: false, details, error_code: 'YC_ACCOUNT_REQUIRED', requires_yc_account: true }
export interface ShxzhyLoginResponse {
  success: boolean
  token?: string
  userInfo?: UserInfo
  isNewUser?: boolean
  details?: string
  service_unavailable?: boolean
  /** 机器可读错误码，如 HY_CAPTCHA_REQUIRED / YC_ACCOUNT_REQUIRED / YC_USERNAME_TAKEN */
  error_code?: string
  /** 慧云已通过但未绑定 YC 账号：需弹出“设置 YC 账号”步骤 */
  requires_yc_account?: boolean
  /** 第二步填写的 YC 用户名已被占用 */
  username_taken?: boolean
  /** 仅兼容旧前端，不参与判断（以 error_code / requires_yc_account 为准） */
  requires_binding?: boolean
  data?: {
    captcha_id: string
    captcha_image_base64: string
  }
}
// 从接口异常中提取适合展示的中文错误文案
// 登录/注册/慧云登录是“静默请求”（拦截器不弹全局提示），错误由页面负责提示一次
function getAuthErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    response?: { data?: { detail?: unknown; message?: unknown } }
    request?: unknown
    isAxiosError?: boolean
    __apiMessage?: boolean
    message?: string
  }
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const first = detail[0] as { msg?: unknown } | undefined
    if (typeof first?.msg === 'string' && first.msg.trim()) return first.msg
  }
  const message = err?.response?.data?.message
  if (typeof message === 'string' && message.trim()) return message
  // 拦截器在响应体 code 非成功时抛出的业务错误，自带服务端 message
  if (err?.__apiMessage && typeof err?.message === 'string' && err.message) return err.message
  if (err?.response) return fallback
  if (err?.request || err?.isAxiosError) return '网络异常，请检查网络后重试'
  return fallback
}

export const useUserStore = defineStore('user', () => {
  // State
  const token = ref<string>(localStorage.getItem('access_token') || '')
  const userInfo = ref<UserInfo | null>(null)
  const globalSettings = ref<USerGlobalSettings | null>(null)
  const isLoggedIn = ref<boolean>(!!token.value)

  // Getters
  const getUserInfo = computed(() => userInfo.value)
  const getToken = computed(() => token.value)
  const getGlobalSettings = defineAsyncState(globalSettings, 'object')
  const getIsLoggedIn = computed(() => isLoggedIn.value)
  const getUserRole = computed(() => userInfo.value?.role || 0)
  const getUserPermissions = computed(() => userInfo.value?.permissions || [])

  // 检查是否有某个权限
  const hasPermission = (permission: string): boolean => {
    return getUserPermissions.value.includes(permission)
  }

  // 检查是否有任意一个权限
  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some((permission) => hasPermission(permission))
  }

  // Actions
  // 登录：失败时抛出带中文文案的 Error（登录接口是静默请求，由页面统一提示一次）
  const login = async (params: LoginParams): Promise<void> => {
    try {
      // 调用登录 API
      const requestData: LoginRequest = {
        username: params.username,
        passwordhash: await sha256Hex(params.password),
        rememberMe: params.rememberMe,
      }
      const response = await userApi.login(requestData)
      const { token: newToken, userInfo: newUserInfo } = response
      // console.log('Login response:', response) // 打印登录响应
      // 更新 token 和用户信息到本地存储和状态
      // 保存 token 到 localStorage
      localStorage.setItem('access_token', newToken)
      token.value = newToken
      userInfo.value = newUserInfo
      isLoggedIn.value = true
    } catch (error) {
      console.error('Login failed:', error)
      throw new Error(getAuthErrorMessage(error, '登录失败，请检查用户名和密码'))
    }
  }
  // 登出：无论接口是否成功，本地登录态都要清掉（弱网下否则会出现“登出无效”）
  const logout = async (): Promise<void> => {
    try {
      await userApi.logout()
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      localStorage.removeItem('access_token')
      token.value = ''
      userInfo.value = null
      globalSettings.value = null
      isLoggedIn.value = false
    }
  }
  const checkUserRole = async (role: number): Promise<boolean> => {
    if (!userInfo.value) await fetchUserInfo()
    if (!userInfo.value) return Promise.reject('User info not fetched')
    return (userInfo.value?.role || 0) >= role
  }

  // 获取用户信息（并发去重：App 启动、路由守卫、角色校验可能同时触发，复用同一个在途请求）
  let pendingUserInfoRequest: Promise<boolean> | null = null
  const fetchUserInfo = async (): Promise<boolean> => {
    if (!token.value) return false
    if (pendingUserInfoRequest) return pendingUserInfoRequest

    pendingUserInfoRequest = (async () => {
      try {
        const response = await userApi.getUserInfo(getToken.value)
        userInfo.value = response
        return true
      } catch (error) {
        console.error('Fetch user info failed:', error)
        return false
      } finally {
        pendingUserInfoRequest = null
      }
    })()
    return pendingUserInfoRequest
  }

  // 注册：失败时抛出带中文文案的 Error（注册接口是静默请求，由页面统一提示一次）
  const register = async (params: RegisterParams): Promise<void> => {
    try {
      const requestData: RegisterRequest = {
        username: params.username,
        passwordhash: await sha256Hex(params.password),
        email: params.email,
      }
      await userApi.register(requestData)
    } catch (error) {
      console.error('Register failed:', error)
      throw new Error(getAuthErrorMessage(error, '注册失败，请稍后再试'))
    }
  }

  // 更新用户信息
  const updateUserName = async (username: string) => {
    if (!userInfo.value) return false
    const requestData: Partial<UserInfoChangeRequest> = {
      username: username,
    }
    await userApi.updateUserInfo(requestData)
    userInfo.value.username = username
  }
  const updateEmail = async (email: string) => {
    if (!userInfo.value) return false
    const requestData: Partial<UserInfoChangeRequest> = {
      email: email,
    }
    await userApi.updateUserInfo(requestData)
    userInfo.value.email = email
    userInfo.value.emailVerified = false
  }

  // 更改用户密码
  const updateUserPassword = async (oldPassword: string, newPassword: string) => {
    if (!userInfo.value) return false
    const requestData: UserInfoChangePasswordRequest = {
      oldPassword: await sha256Hex(oldPassword),
      newPassword: await sha256Hex(newPassword),
    }
    await userApi.changePassword(requestData)
    // console.log('User password updated:', newPassword) // 打印更新的密码
  }

  // 刷新 token
  const refreshToken = async (): Promise<boolean> => {
    try {
      const refreshResponse = await userApi.refreshToken()
      // console.log('Refresh token response:', refreshResponse) // 打印刷新 token 的响应
      const newToken = refreshResponse.access_token

      // 更新存储的 token
      token.value = newToken
      localStorage.setItem('access_token', newToken)
      return true
    } catch (error) {
      console.error('Refresh token failed:', error)
      return false
    }
  }

  const sendEmailVerification = async (): Promise<boolean> => {
    if (!userInfo.value) return false
    await userApi.sendEmailVerification()
    return true
  }
  const emailVerify = async (token: string) => {
    await userApi.emailVerify(token)
    return true
  }

  const shxzhyVerify = async (
    userName: string,
    password: string,
    captchaId: string,
    captchaValue: string
  ) => {
    if (!userInfo.value) return false
    const result = await userApi.shxzhyVerify(userName, password, captchaId, captchaValue)
    // console.log('shxzhyVerify result:', result) // 打印验证结果
    return result
  }

  // 查询慧云认证服务连通状态（登录页与个人中心的慧云认证共用同一个慧云服务）
  // 状态探测与判断全部在服务端完成，前端只负责展示
  // 返回 null 表示“无法确认”（网络异常 / 接口本身失败），与“服务端明确返回不可用”区分开
  const fetchShxzhyStatus = async (): Promise<ShxzhyStatus | null> => {
    try {
      return await userApi.getShxzhyStatus()
    } catch (error) {
      // 接口本身异常（网络问题 / 服务端故障）时，按“无法确认”处理
      console.error('Fetch shxzhy status failed:', error)
      return null
    }
  }

  // 慧云登录：账号密码交给服务端，由服务端向慧云校验
  // 未绑定 YC 账号时服务端返回 YC_ACCOUNT_REQUIRED，需用户设置 YC 用户名与密码后带上 ycUsername / ycPasswordHash 重新提交
  // 登录成功后与普通登录一样，保存 token 与用户信息
  const shxzhyLogin = async (params: ShxzhyLoginParams): Promise<ShxzhyLoginResponse> => {
    const response = await userApi.shxzhyLogin({
      userName: params.userName,
      password: params.password,
      rememberMe: params.rememberMe,
      captchaId: params.captchaId,
      captchaValue: params.captchaValue,
      ycUsername: params.ycUsername,
      ycPasswordHash: params.ycPasswordHash,
    })
    if (response?.success && response.token && response.userInfo) {
      localStorage.setItem('access_token', response.token)
      token.value = response.token
      userInfo.value = response.userInfo
      isLoggedIn.value = true
      return response
    }
    // 服务端说成功但缺 token / userInfo：不能当作登录成功，否则页面会提示成功并跳转后被守卫踢回
    if (response?.success) {
      return {
        ...response,
        success: false,
        details: response.details || '登录响应异常，请稍后重试',
      }
    }
    return response
  }

  const fetchDingtalkVerificationToken = async () => {
    if (!token.value) return false
    const response = await userApi.getDingtalkVerificationToken()
    // console.log('Dingtalk verification token:', response) // 打印钉钉验证 token
    return response.dingtalk_verification_token
  }

  const fetchGlobalSettings = async () => {
    if (!token.value) return false
    try {
      const response: USerGlobalSettings = await userApi.getGlobalSettings()
      globalSettings.value = response
      // console.log('Global settings:', response) // 打印全局设置
    } catch (error) {
      console.error('Fetch global settings failed:', error)
      globalSettings.value = {
        id: -1,
        dingtalkFileTransfer: false,
      }
      return false
    }
  }
  const fetchDingtalkFileTransferClients = async () => {
    if (!token.value) return false
    const result: string[] = await userApi.getDingtalkFileTransferClients()
    return result
  }
  const updateUerGlobalSettings = async (settings: USerGlobalSettings) => {
    if (!token.value) return false
    await userApi.updateGlobalSettings(settings)
    globalSettings.value = settings
    // console.log('Global settings updated:', settings) // 打印更新后的全局设置
    return true
  }
  // OAuth 授权确认
  const oauthAuthorize = async (
    params: Omit<OAuthAuthorizeRequest, 'access_token'>
  ): Promise<string> => {
    if (!token.value) {
      throw new Error('未登录，无法进行授权')
    }
    try {
      const requestData: OAuthAuthorizeRequest = {
        ...params,
      }
      const response = await userApi.oauthAuthorize(requestData)
      return response.redirect_url
    } catch (error) {
      console.error('OAuth authorize failed:', error)
      throw error
    }
  }
  return {
    // State
    token,
    userInfo,
    globalSettings,
    isLoggedIn,
    // Getters
    getUserInfo,
    getToken,
    getGlobalSettings,
    getIsLoggedIn,
    getUserRole,
    getUserPermissions,
    hasPermission,
    hasAnyPermission,
    // Actions
    login,
    logout,
    checkUserRole,
    fetchUserInfo,
    register,
    updateUserName,
    updateEmail,
    updateUserPassword,
    refreshToken,
    sendEmailVerification,
    emailVerify,
    shxzhyVerify,
    fetchShxzhyStatus,
    shxzhyLogin,
    fetchDingtalkVerificationToken,
    fetchGlobalSettings,
    fetchDingtalkFileTransferClients,
    updateUerGlobalSettings,
    oauthAuthorize,
  }
})
