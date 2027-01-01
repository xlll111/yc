import 'vue-router'

declare module 'vue-router' {
    interface RouteMeta {
        title?: string
        requiresAuth?: number
        /** 仅未登录可访问（登录/注册页）：已登录访问时由守卫替换到回跳目标或角色默认页 */
        guestOnly?: boolean
    }
}