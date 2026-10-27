<script lang="ts" setup>
import type { StationApi } from '#/api/oam/powerstation/station';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Col,
  Descriptions,
  DescriptionsItem,
  Input,
  message,
  Pagination,
  Popconfirm,
  Row,
  Tooltip,
} from 'ant-design-vue';

import {
  deleteStation,
  getStationPage,
  syncStationDeviceSn,
} from '#/api/oam/powerstation/station';
import { $t } from '#/locales';

defineOptions({ name: 'PowerStationPowerStation' });

const router = useRouter();

const PAGE_SIZE = 9;

const list = ref<StationApi.StationRow[]>([]);
const total = ref(0);
const page = ref(1);
const keyword = ref('');

async function load() {
  const body = await getStationPage({
    current: page.value,
    name: keyword.value || undefined,
    pageSize: PAGE_SIZE,
  });
  list.value = body?.data ?? [];
  total.value = body?.total ?? 0;
}

function handleSearch() {
  page.value = 1;
  load();
}

function handleReset() {
  keyword.value = '';
  page.value = 1;
  load();
}

function handlePageChange(next: number) {
  page.value = next;
  load();
}

function handleGet() {
  router.push('/PowerStation/huawei/powerstation');
}

function handleNew() {
  router.push('/PowerStation/powerStation/edit/0');
}

function handleLook(row: StationApi.StationRow) {
  router.push({
    path: `/PowerStation/powerStation/edit/${row.id}`,
    query: { mode: 'look' },
  });
}

function handleEdit(row: StationApi.StationRow) {
  router.push(`/PowerStation/powerStation/edit/${row.id}`);
}

async function handleSync(row: StationApi.StationRow) {
  const res = await syncStationDeviceSn({ siteUuid: row.uuid });
  if (res?.code === 200 && res?.msg === 'ok') {
    message.success($t('station.card.syncSuccess'));
  } else {
    message.error($t('station.card.syncFail'));
  }
}

async function handleDelete(row: StationApi.StationRow) {
  const res = await deleteStation(row.id);
  if (res?.code !== 200) {
    message.error($t('station.card.deleteFail'));
    return;
  }
  message.success($t('station.card.deleteSuccess'));
  if (list.value.length === 1 && page.value > 1) {
    page.value -= 1;
  }
  load();
}

onMounted(load);
</script>

<template>
  <Page auto-content-height :title="$t('station.list.title')">
    <template #extra>
      <Button class="mr-2" @click="handleGet">
        {{ $t('station.card.get') }}
      </Button>
      <Button type="primary" @click="handleNew">
        {{ $t('station.card.new') }}
      </Button>
    </template>

    <div class="rounded-lg bg-card p-4 shadow-sm">
      <div class="flex flex-wrap items-center gap-3">
        <Input
          v-model:value="keyword"
          allow-clear
          class="w-64"
          :placeholder="$t('station.list.name')"
          @press-enter="handleSearch"
        />
        <Button type="primary" @click="handleSearch">
          {{ $t('station.card.query') }}
        </Button>
        <Button @click="handleReset">
          {{ $t('station.card.reset') }}
        </Button>
      </div>
    </div>

    <Row class="mt-4" :gutter="16">
      <Col v-for="item in list" :key="item.id" :span="8">
        <Card
          class="mb-4 shadow-sm"
          :bordered="false"
          :title="item.name"
        >
          <template #actions>
            <Tooltip :title="$t('station.card.look')">
              <Button type="text" @click="handleLook(item)">
                <IconifyIcon icon="lucide:eye" />
              </Button>
            </Tooltip>
            <Tooltip :title="$t('station.card.edit')">
              <Button type="text" @click="handleEdit(item)">
                <IconifyIcon icon="lucide:pencil" />
              </Button>
            </Tooltip>
            <Popconfirm
              :cancel-text="$t('station.card.cancel')"
              :description="$t('station.card.syncConfirm')"
              :ok-text="$t('station.card.confirm')"
              :title="$t('station.card.sync')"
              @confirm="handleSync(item)"
            >
              <Tooltip :title="$t('station.card.sync')">
                <Button type="text">
                  <IconifyIcon icon="lucide:refresh-cw" />
                </Button>
              </Tooltip>
            </Popconfirm>
            <Popconfirm
              :cancel-text="$t('station.card.cancel')"
              :description="$t('station.card.deleteConfirm')"
              :ok-text="$t('station.card.confirm')"
              :title="$t('station.card.delete')"
              @confirm="handleDelete(item)"
            >
              <Tooltip :title="$t('station.card.delete')">
                <Button danger type="text">
                  <IconifyIcon icon="lucide:trash-2" />
                </Button>
              </Tooltip>
            </Popconfirm>
          </template>

          <Descriptions :column="2" size="small">
            <DescriptionsItem :label="$t('station.card.chargeperson')">
              {{ item.chargeperson }}
            </DescriptionsItem>
            <DescriptionsItem :label="$t('station.card.phone')">
              {{ item.phone }}
            </DescriptionsItem>
            <DescriptionsItem :label="$t('station.card.builddate')">
              {{ item.builddate }}
            </DescriptionsItem>
            <DescriptionsItem :label="$t('station.card.installcapacity')">
              {{ item.installcapacity }} kWp
            </DescriptionsItem>
            <DescriptionsItem :label="$t('station.card.gridsupplypointvoltage')">
              {{ item.gridsupplypointvoltage }}
            </DescriptionsItem>
            <DescriptionsItem :label="$t('station.card.address')" :span="2">
              {{ item.address }}
            </DescriptionsItem>
          </Descriptions>
        </Card>
      </Col>
    </Row>

    <div class="mt-4 flex justify-end">
      <Pagination
        :current="page"
        :page-size="PAGE_SIZE"
        :show-size-changer="false"
        :show-total="(t: number) => $t('station.card.total', { total: t })"
        :total="total"
        @change="handlePageChange"
      />
    </div>
  </Page>
</template>
