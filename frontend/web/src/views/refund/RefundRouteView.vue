<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RefundStatus } from '@/api/refund'
import { REFUND_FILTERS } from '@/constants/refund'
import RefundDetailView from './RefundDetailView.vue'
import RefundListView from './RefundListView.vue'

const route = useRoute()
const router = useRouter()

/** 读取单个受支持的审核状态，未指定或不合法时显示全部。 / Read a single supported review status; show all for absent or invalid input. */
function readStatus(): RefundStatus | undefined {
  return REFUND_FILTERS.find(({ value }) => value === route.query.status)?.value || undefined
}
const status = computed(readStatus)

/** 从详情路由读取字符串退款单 ID，列表没有 ID。 / Read the string refund ID on the detail route; the list has no ID. */
function readRefundId(): string | null {
  return typeof route.params.id === 'string' ? route.params.id : null
}
const refundId = computed(readRefundId)

/** 将筛选写入列表 URL，清空筛选时省略参数。 / Persist the filter in the list URL, omitting it when cleared. */
function changeStatus(value: RefundStatus | ''): void {
  void router.replace({ name: 'RefundList', query: { ...route.query, status: value || undefined } })
}

/** 打开退款详情并携带已验证的列表筛选。 / Open refund detail and carry the validated list filter. */
function openRefund(id: string): void {
  void router.push({ name: 'RefundDetail', params: { id }, query: { status: status.value } })
}

/** 返回列表并恢复审核状态筛选。 / Return to the list and restore the review status filter. */
function backToList(): void {
  void router.push({ name: 'RefundList', query: { status: status.value } })
}
</script>

<template>
  <!-- W-10 完成后接入关联订单，详情组件保留 openOrder 事件。 -->
  <RefundDetailView
    v-if="refundId !== null"
    :refund-id="refundId"
    :order-link-available="false"
    @back="backToList"
  />
  <RefundListView
    v-else
    :initial-status="status"
    @status-change="changeStatus"
    @open-refund="openRefund"
  />
</template>
