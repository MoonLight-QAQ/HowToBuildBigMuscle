import { expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router'
import { setupAuthGuard, type SessionState } from '@/router/guard'
import RefundDetailView from './RefundDetailView.vue'
import RefundListView from './RefundListView.vue'
import RefundRouteView from './RefundRouteView.vue'

const refundId = '9000000000000000020'

/** 使用正式路由与守卫，用占位组件表示尚未合入的认证入口。 / Use app routes and guards with test destinations for the pending auth views. */
function createRefundRouter(session: SessionState) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  const placeholder = defineComponent({ template: '<div />' })
  router.addRoute({ path: '/login', component: placeholder })
  router.addRoute({ path: '/change-password', component: placeholder })
  /** 返回用例指定的会话，不访问外部服务。 / Return the test session without an external request. */
  function getSession(): SessionState {
    return session
  }
  setupAuthGuard(router, getSession)
  return router
}

it('carries the refund filter across list and detail navigation', async function testRefundLinks() {
  const router = createRefundRouter({ isLoggedIn: true, mustChangePassword: false })
  await router.push('/refunds?status=open')
  expect(router.currentRoute.value.matched.map(({ path }) => path)).toEqual(['/', '/refunds'])
  const wrapper = mount(RefundRouteView, {
    global: { plugins: [router], stubs: { RefundListView: true, RefundDetailView: true } },
  })
  try {
    const list = wrapper.getComponent(RefundListView)
    expect(list.props('initialStatus')).toBe('open')
    list.vm.$emit('statusChange', 'approved')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/refunds?status=approved')
    list.vm.$emit('openRefund', refundId)
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe(`/refunds/${refundId}?status=approved`)
    const detail = wrapper.getComponent(RefundDetailView)
    expect(detail.props()).toMatchObject({ refundId, orderLinkAvailable: false })
    detail.vm.$emit('back')
    await flushPromises()
    expect(router.currentRoute.value.fullPath).toBe('/refunds?status=approved')
    expect(wrapper.getComponent(RefundListView).props('initialStatus')).toBe('approved')
    await router.push('/refunds?status=open&status=rejected')
    expect(wrapper.getComponent(RefundListView).props('initialStatus')).toBeUndefined()
  } finally {
    wrapper.unmount()
  }
})

it('protects refund deep links using the shared session guard', async function testRefundGuard() {
  const path = `/refunds/${refundId}?status=open`
  const signedOut = createRefundRouter({ isLoggedIn: false, mustChangePassword: false })
  await signedOut.push(path)
  expect(signedOut.currentRoute.value).toMatchObject({
    path: '/login',
    query: { redirect: path },
  })
  const passwordChange = createRefundRouter({ isLoggedIn: true, mustChangePassword: true })
  await passwordChange.push('/refunds')
  expect(passwordChange.currentRoute.value.path).toBe('/change-password')
})
