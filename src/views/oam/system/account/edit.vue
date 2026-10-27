<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Select,
  Spin,
} from 'ant-design-vue';

import { getPowerstationList } from '#/api/oam/powerstation/device';
import {
  getAccountDetail,
  getRolePage,
  getSettlementOrganPage,
  saveAccount,
} from '#/api/oam/system';

defineOptions({ name: 'SystemAccountEdit' });

const route = useRoute();
const router = useRouter();

const routeId = String(route.params.id ?? '0');
const isEdit = routeId !== '0';

const loading = ref(false);
const saving = ref(false);
const formRef = ref();

const energyCompanyOptions = ref<Array<{ label: string; value: string }>>([]);
const roleOptions = ref<Array<{ label: string; value: string }>>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);

const form = reactive<SystemApi.AccountPayload>({
  fullName: '',
  phone: '',
  roleName: undefined,
  siteUuid: undefined,
  state: '0',
  tenantName: undefined,
  username: '',
  validityPeriod: '长期有效',
});

const stateOptions = [
  { label: '正常', value: '0' },
  { label: '停用', value: '1' },
];

const rules: Record<string, any> = {
  fullName: [{ message: '请输入用户名称', required: true, trigger: 'blur' }],
  phone: [
    { message: '请输入手机号码', required: true, trigger: 'blur' },
    {
      message: '请输入正确的手机号码',
      pattern: /^1\d{10}$/,
      trigger: 'blur',
    },
  ],
  roleName: [{ message: '请选择所属角色', required: true, trigger: 'change' }],
  state: [{ message: '请选择状态', required: true, trigger: 'change' }],
  username: [{ message: '请输入登陆账号', required: true, trigger: 'blur' }],
};

const pageTitle = computed(() => (isEdit ? '编辑账号' : '新建账号'));

async function loadOptions() {
  const [organs, roles, stations] = await Promise.allSettled([
    getSettlementOrganPage({ current: 1, pageSize: 100 }),
    getRolePage({ current: 1, pageSize: 100 }),
    getPowerstationList(),
  ]);

  if (organs.status === 'fulfilled') {
    energyCompanyOptions.value = (organs.value?.data ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  }
  if (roles.status === 'fulfilled') {
    roleOptions.value = (roles.value?.data ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  }
  if (stations.status === 'fulfilled') {
    stationOptions.value = (stations.value ?? []).map((item) => ({
      label: item.name,
      value: item.name,
    }));
  }
}

async function loadDetail() {
  if (!isEdit) {
    return;
  }
  try {
    const row = await getAccountDetail(routeId);
    if (!row?.id) {
      throw new Error('not found');
    }
    Object.assign(form, {
      fullName: row.fullName,
      phone: row.phone,
      roleName: row.roleName,
      siteUuid: row.siteUuid,
      state: row.state ?? '0',
      tenantName: row.tenantName,
      username: row.username,
      validityPeriod: row.validityPeriod || '长期有效',
    });
    if (
      row.tenantName &&
      !energyCompanyOptions.value.some((o) => o.value === row.tenantName)
    ) {
      energyCompanyOptions.value.push({
        label: row.tenantName,
        value: row.tenantName,
      });
    }
    if (
      row.roleName &&
      !roleOptions.value.some((o) => o.value === row.roleName)
    ) {
      roleOptions.value.push({ label: row.roleName, value: row.roleName });
    }
    if (
      row.siteUuid &&
      !stationOptions.value.some((o) => o.value === row.siteUuid)
    ) {
      stationOptions.value.push({ label: row.siteUuid, value: row.siteUuid });
    }
  } catch {
    message.error('数据不存在');
    router.replace('/System/account');
  }
}

onMounted(async () => {
  loading.value = true;
  try {
    await loadOptions();
    await loadDetail();
  } finally {
    loading.value = false;
  }
});

async function handleSave() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  const payload: SystemApi.AccountPayload = { ...form };
  if (isEdit) {
    payload.id = routeId;
  }

  saving.value = true;
  try {
    await saveAccount(payload);
    message.success('保存成功');
    router.push('/System/account');
  } catch {
    message.error('保存失败');
  } finally {
    saving.value = false;
  }
}

function handleBack() {
  router.push('/System/account');
}
</script>

<template>
  <Page :title="pageTitle">
    <div class="edit-card bg-card rounded-md">
      <Spin :spinning="loading">
        <Form ref="formRef" :model="form" :rules="rules" layout="vertical">
          <div class="form-grid">
            <FormItem label="能源公司" name="tenantName">
              <Select
                v-model:value="form.tenantName"
                allow-clear
                :options="energyCompanyOptions"
                placeholder="请选择能源公司"
                show-search
              />
            </FormItem>
            <FormItem label="用户名称" name="fullName">
              <Input v-model:value="form.fullName" placeholder="请输入用户名称" />
            </FormItem>
            <FormItem label="登陆账号" name="username">
              <Input
                v-model:value="form.username"
                :disabled="isEdit"
                placeholder="请输入登陆账号"
              />
            </FormItem>
            <FormItem label="手机号码" name="phone">
              <Input
                v-model:value="form.phone"
                :maxlength="11"
                placeholder="请输入手机号码"
              />
            </FormItem>
            <FormItem label="所属角色" name="roleName">
              <Select
                v-model:value="form.roleName"
                allow-clear
                :options="roleOptions"
                placeholder="请选择所属角色"
              />
            </FormItem>
            <FormItem label="电站" name="siteUuid">
              <Select
                v-model:value="form.siteUuid"
                allow-clear
                :options="stationOptions"
                placeholder="请选择电站"
                show-search
              />
            </FormItem>
            <FormItem label="状态" name="state">
              <Select
                v-model:value="form.state"
                :options="stateOptions"
                placeholder="请选择状态"
              />
            </FormItem>
            <FormItem label="账号有效期" name="validityPeriod">
              <Input
                v-model:value="form.validityPeriod"
                placeholder="如：长期有效"
              />
            </FormItem>
          </div>
        </Form>
      </Spin>

      <div class="form-actions">
        <Button :loading="saving" type="primary" @click="handleSave">
          保 存
        </Button>
        <Button @click="handleBack">返 回</Button>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.edit-card {
  min-width: 0;
  padding: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 24px;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 8px;
}

@media (max-width: 1200px) {
  .form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .edit-card {
    padding: 16px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
