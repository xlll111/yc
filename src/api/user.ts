// api/user.ts
import { request } from '@/utils/request'
import type {
  LoginRequest,
  LoginResponse,
  UserInfo,
  RegisterRequest,
  UserInfoChangeRequest,
  UserInfoChangePasswordRequest,
  USerGlobalSettings,
  ShxzhyStatus,
  ShxzhyLoginRequest,
  ShxzhyLoginResponse,
} from '@/stores/userStore'
import type { OAuthAuthorizeRequest, OAuthAuthorizeResponse } from '@/stores/userStore'

// 用户相关 API
export const userApi = {
  // 登录
  login(data: LoginRequest): Promise<LoginResponse> {
    return request.post('/auth/login', data, { withCredentials: true, silent: true })
  },

  // 登出
  logout(): Promise<void> {
    return request.post('/auth/logout', null, { withCredentials: true })
  },

  // 获取用户信息
  getUserInfo(token: string): Promise<UserInfo> {
    return request.get(
      '/user/get_user_info_by_token',
      null,
      { headers: { Authorization: `Bearer ${token}` } } // 第三个参数是 config
    )
  },

  register(data: RegisterRequest) {
    return request.post('/auth/register', data, { silent: true })
  },

  // 更新用户信息
  updateUserInfo(data: Partial<UserInfoChangeRequest>): Promise<void> {
    return request.authpost('/user/update_user_info', data)
  },

  // 修改密码
  changePassword(data: UserInfoChangePasswordRequest): Promise<void> {
    return request.authpost('/user/change_password', data)
  },

  // 刷新 token
  refreshToken(): Promise<{ access_token: string }> {
    return request.post('/auth/refresh', null, { withCredentials: true })
  },
  // 验证邮箱
  sendEmailVerification(): Promise<void> {
    return request.authpost('/user/send_email_verification')
  },
  // 验证邮箱
  emailVerify(token: string): Promise<void> {
    return request.post('/user/verify_email', { token })
  },
  shxzhyVerify(
    userName: string,
    password: string,
    captchaId: string,
    captchaValue: string
  ): Promise<Object> {
    if (captchaId && captchaValue) {
      return request.authpost('/user/shxzhy_verify', {
        userName,
        password,
        captchaId,
        captchaValue,
      })
    } else {
      return request.authpost('/user/shxzhy_verify', { userName, password })
    }
  },
  // 查询慧云认证服务连通状态（无需登录）
  // 服务端负责探测能否连接到慧云，前端只读状态
  getShxzhyStatus(): Promise<ShxzhyStatus> {
    return request.get('/auth/shxzhy_status', null, {
      // 状态探测不应该长时间阻塞页面
      timeout: 10000,
    })
  },

  // 慧云登录（无需登录）
  // 账号密码由服务端转发给慧云校验
  // 第二步设置 YC 账号时：ycUsername + ycPasswordHash 必须成对提交（只传一个会被服务端拒绝 422）
  shxzhyLogin(data: ShxzhyLoginRequest): Promise<ShxzhyLoginResponse> {
    const payload: Record<string, string | boolean> = {
      userName: data.userName,
      password: data.password,
    }
    if (data.rememberMe !== undefined) {
      payload.rememberMe = data.rememberMe
    }
    if (data.captchaId && data.captchaValue) {
      payload.captchaId = data.captchaId
      payload.captchaValue = data.captchaValue
    }
    const ycUsername = data.ycUsername?.trim()
    const ycPasswordHash = data.ycPasswordHash?.trim()
    if (ycUsername && ycPasswordHash) {
      payload.ycUsername = ycUsername
      payload.ycPasswordHash = ycPasswordHash
    }
    return request.post('/auth/shxzhy_login', payload, { withCredentials: true, silent: true })
  },

  getDingtalkVerificationToken(): Promise<{ dingtalk_verification_token: string }> {
    return request.authget('/user/get_dingtalk_verification_token')
  },
  getGlobalSettings(): Promise<USerGlobalSettings> {
    return request.authget('/user/get_global_settings')
  },
  getDingtalkFileTransferClients(): Promise<string[]> {
    return request.authget('/user/get_dingtalk_file_transfer_clients')
  },
  updateGlobalSettings(userGlobalSettings: Partial<USerGlobalSettings>): Promise<void> {
    return request.authpost('/user/update_global_settings', { userGlobalSettings })
  },
  // OAuth 授权
  oauthAuthorize(data: OAuthAuthorizeRequest): Promise<OAuthAuthorizeResponse> {
    return request.authpost('/auth/oauth/authorize', data)
  },
}
