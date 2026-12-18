<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ReportStatus } from '@/api/report'
import ReportListView from './ReportListView.vue'

const route = useRoute()
const router = useRouter()

/** 读取单个举报筛选值，默认待处理，全部对应空接口筛选。 / Read a single report filter, defaulting to open with no API filter for all. */
function readStatus(): ReportStatus | '' {
  const value = route.query.status
  if (value === 'all') return ''
  return value === 'ignored' || value === 'handled' ? value : 'open'
}
const status = computed(readStatus)

/** 同步筛选到分享链接，默认状态省略查询参数。 / Persist the filter in the shareable URL, omitting the default status. */
function changeStatus(value: ReportStatus | 'all'): void {
  void router.replace({
    name: 'ReportList',
    query: { ...route.query, status: value === 'open' ? undefined : value },
  })
}
</script>

<template>
  <!-- #31 合入后由此接入 openListing 事件。 -->
  <ReportListView
    :initial-status="status"
    :listing-link-available="false"
    @status-change="changeStatus"
  />
</template>
