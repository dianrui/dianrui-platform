<script lang="ts" setup>
import type { SystemApi } from '#/api/oam/system';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Checkbox,
  CheckboxGroup,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Radio,
  RadioGroup,
  Select,
} from 'ant-design-vue';

import {
  getAccountDetail,
  getRolePage,
  saveAccount,
} from '#/api/oam/system';
import { getPowerstationList } from '#/api/oam/powerstation/device';

defineOptions({ name: 'SystemAccountEdit' });

const route = useRoute();
const router = useRouter();
const routeId = String(route.params.id ?? '0');
const isEdit = routeId !== '0';

const PROVINCES = [
  '北京市',
  '天津市',
  '河北省',
  '山西省',
  '内蒙古自治区',
  '辽宁省',
  '吉林省',
  '黑龙江省',
  '上海市',
  '江苏省',
  '浙江省',
  '安徽省',
  '福建省',
  '江西省',
  '山东省',
  '河南省',
  '湖北省',
  '湖南省',
  '广东省',
  '广西壮族自治区',
  '海南省',
  '重庆市',
  '四川省',
  '贵州省',
  '云南省',
  '西藏自治区',
  '陕西省',
  '甘肃省',
  '青海省',
  '宁夏回族自治区',
  '新疆维吾尔自治区',
  '其他',
];

const loading = ref(false);
const saving = ref(false);
const formRef = ref();
const roleOptions = ref<Array<{ label: string; value: string }>>([]);
const stationOptions = ref<Array<{ label: string; value: string }>>([]);
const areaKeyword = ref('');

const form = reactive<SystemApi.AccountPayload>({
  areaPermissions: [],
  blockedStations: [],
  description: '',
  fullName: '',
  gender: 'male',
  jobNumber: '',
  outsideStations: [],
  password: '',
  phone: '',
  position: '',
  roleName: undefined,
  serviceExpireDate: undefined,
  serviceExpireType: 'temporary',
  state: '0',
  username: '',
});

const rules: Record<string, any> = {
  fullName: [{ message: '请输入姓名', required: true, trigger: 'blur' }],
  phone: [
    { message: '请输入登录手机号', required: true, trigger: 'blur' },
    {
      message: '请输入正确的手机号',
      pattern: /^1\d{10}$/,
      trigger: 'blur',
    },
  ],
  roleName: [{ message: '请选择角色', required: true, trigger: 'change' }],
};

const filteredProvinces = computed(() => {
  const keyword = areaKeyword.value.trim();
  return keyword
    ? PROVINCES.filter((province) => province.includes(keyword))
    : PROVINCES;
});

const pageTitle = '编辑账号';

async function loadOptions() {
  const [roles, stations] = await Promise.allSettled([
    getRolePage({ current: 1, pageSize: 100 }),
    getPowerstationList(),
  ]);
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
  const detail: any = await getAccountDetail(routeId);
  Object.assign(form, {
    areaPermissions: detail?.areaPermissions ?? [],
    blockedStations: detail?.blockedStations ?? [],
    description: detail?.description ?? '',
    fullName: detail?.fullName ?? '',
    gender: detail?.gender ?? 'male',
    jobNumber: detail?.jobNumber ?? '',
    outsideStations: detail?.outsideStations ?? [],
    password: detail?.password ?? '',
    phone: detail?.phone ?? '',
    position: detail?.position ?? '',
    roleName: detail?.roleName,
    serviceExpireDate: detail?.serviceExpireDate,
    serviceExpireType: detail?.serviceExpireType ?? 'temporary',
    state: detail?.state ?? '0',
    username: detail?.username ?? detail?.phone ?? '',
  });
}

async function handleReset() {
  if (isEdit) {
    await loadDetail();
  } else {
    Object.assign(form, {
      areaPermissions: [],
      blockedStations: [],
      description: '',
      fullName: '',
      gender: 'male',
      jobNumber: '',
      outsideStations: [],
      password: '',
      phone: '',
      position: '',
      roleName: undefined,
      serviceExpireDate: undefined,
      serviceExpireType: 'temporary',
      state: '0',
      username: '',
    });
  }
  formRef.value?.clearValidate?.();
}

async function handleSave() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      id: isEdit ? routeId : undefined,
      username: form.phone,
      validityPeriod:
        form.serviceExpireType === 'temporary'
          ? form.serviceExpireDate || '临时'
          : '长期',
    };
    await saveAccount(payload);
    message.success('保存成功');
    router.push('/System/account');
  } catch {
    message.error('保存失败');
  } finally {
    saving.value = false;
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
</script>

<template>
  <Page :title="pageTitle" content-class="!p-4 xl:!p-5">
    <div class="account-edit-page">
      <div class="account-edit-main">
        <Card :bordered="false" class="account-edit-card" :loading="loading">
          <div class="account-card-title">基本信息</div>
          <Form
            ref="formRef"
            class="account-info-form"
            :model="form"
            :rules="rules"
            layout="horizontal"
          >
            <FormItem label="姓名" name="fullName">
              <Input v-model:value="form.fullName" placeholder="请输入" />
            </FormItem>
            <FormItem label="角色" name="roleName">
              <Select
                v-model:value="form.roleName"
                :options="roleOptions"
                placeholder="请选择"
              />
            </FormItem>
            <FormItem label="登录手机号" name="phone">
              <Input
                v-model:value="form.phone"
                :maxlength="11"
                placeholder="请输入"
              />
            </FormItem>
            <FormItem label="登陆密码">
              <Input.Password
                v-model:value="form.password"
                placeholder="请输入"
              />
            </FormItem>
            <FormItem label="用户工号">
              <Input v-model:value="form.jobNumber" placeholder="请输入" />
            </FormItem>
            <FormItem label="职位">
              <Input v-model:value="form.position" placeholder="请输入" />
            </FormItem>
            <FormItem label="性别">
              <RadioGroup v-model:value="form.gender">
                <Radio value="male">男</Radio>
                <Radio value="female">女</Radio>
              </RadioGroup>
            </FormItem>
            <FormItem label="状态">
              <RadioGroup v-model:value="form.state">
                <Radio value="0">启用</Radio>
                <Radio value="1">停用</Radio>
              </RadioGroup>
            </FormItem>
            <FormItem label="服务到期时间">
              <div class="account-expire">
                <RadioGroup v-model:value="form.serviceExpireType">
                  <Radio value="longTerm">长期</Radio>
                  <Radio value="temporary">临时</Radio>
                </RadioGroup>
                <DatePicker
                  v-if="form.serviceExpireType === 'temporary'"
                  v-model:value="form.serviceExpireDate"
                  class="account-expire-date"
                  value-format="YYYY-MM-DD"
                />
              </div>
            </FormItem>
            <FormItem label="描述">
              <Input.TextArea
                v-model:value="form.description"
                :maxlength="255"
                :rows="4"
                placeholder="请输入"
                show-count
              />
            </FormItem>
          </Form>
        </Card>

        <Card :bordered="false" class="account-edit-card">
          <div class="account-card-head">
            <span class="account-card-title">区域权限分配</span>
            <span class="account-card-tip">
              （默认自动分配已勾选区域下的全部电站）
            </span>
          </div>
          <Input
            v-model:value="areaKeyword"
            allow-clear
            class="account-area-search"
            placeholder="请输入查询"
          />
          <div class="account-area-list">
            <CheckboxGroup v-model:value="form.areaPermissions">
              <div class="account-area-items">
                <Checkbox
                  v-for="province in filteredProvinces"
                  :key="province"
                  :value="province"
                >
                  {{ province }}
                </Checkbox>
              </div>
            </CheckboxGroup>
          </div>
        </Card>
      </div>

      <div class="account-edit-bottom">
        <Card :bordered="false" class="account-edit-card">
          <div class="account-card-title">区域权限外授权单个电站</div>
          <Select
            v-model:value="form.outsideStations"
            allow-clear
            mode="multiple"
            :options="stationOptions"
            placeholder="请选择电站"
            show-search
          />
        </Card>
        <Card :bordered="false" class="account-edit-card">
          <div class="account-card-title">区域权限内屏蔽单个电站</div>
          <Select
            v-model:value="form.blockedStations"
            allow-clear
            mode="multiple"
            :options="stationOptions"
            placeholder="请选择电站"
            show-search
          />
        </Card>
      </div>

      <div class="account-edit-footer">
        <Button @click="handleReset">重 置</Button>
        <Button :loading="saving" type="primary" @click="handleSave">
          提 交
        </Button>
      </div>
    </div>
  </Page>
</template>

<style scoped>
.account-edit-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.account-edit-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.account-edit-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgb(0 0 0 / 6%);
}

.account-card-head {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: baseline;
  justify-content: space-between;
}

.account-card-title {
  margin-bottom: 18px;
  font-size: 16px;
  font-weight: 600;
  color: #1f1f1f;
}

.account-card-head .account-card-title {
  margin-bottom: 0;
}

.account-card-tip {
  font-size: 13px;
  color: #8c8c8c;
}

.account-info-form :deep(.ant-form-item) {
  margin-bottom: 18px;
}

.account-info-form :deep(.ant-form-item-label) {
  flex: 0 0 92px;
  text-align: right;
}

.account-info-form :deep(.ant-form-item-label > label) {
  color: #595959;
}

.account-info-form :deep(.ant-form-item-control) {
  min-width: 0;
}

.account-expire {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.account-expire-date {
  width: 260px;
}

.account-edit-bottom :deep(.ant-select) {
  width: 100%;
}

.account-edit-footer {
  position: sticky;
  bottom: 0;
  z-index: 5;
  padding: 12px 0;
  background: #f5f7fa;
}

.account-area-search {
  margin: 12px 0 14px;
}

.account-area-list {
  height: 500px;
  overflow: auto;
}

.account-area-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.account-area-items :deep(.ant-checkbox-wrapper) {
  margin-inline-start: 0;
}

.account-edit-bottom {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.account-edit-bottom .account-card-title {
  margin-bottom: 14px;
}

.account-edit-footer {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

@media (max-width: 900px) {
  .account-edit-main,
  .account-edit-bottom {
    grid-template-columns: 1fr;
  }

  .account-area-list {
    height: 320px;
  }
}
</style>
