<script lang="ts" setup>
import type { VbenFormSchema } from '@vben/common-ui';
import type { BasicOption } from '@vben/types';

import { computed } from 'vue';

import { AuthenticationLogin, z } from '@vben/common-ui';
import { $t } from '@vben/locales';

import {
  getPlatformDefaultCredential,
  getStoredPlatform,
  isAppPlatform,
  PLATFORM_OPTIONS,
} from '#/platforms';
import { useAuthStore } from '#/store';

defineOptions({ name: 'Login' });

const authStore = useAuthStore();

const initialPlatform = getStoredPlatform();
const initialCredential = getPlatformDefaultCredential(initialPlatform);

const PLATFORM_SELECT_OPTIONS: BasicOption[] = PLATFORM_OPTIONS.map(
  (item) => ({
    label: item.label,
    value: item.value,
  }),
);

const formSchema = computed((): VbenFormSchema[] => {
  return [
    {
      component: 'VbenSelect',
      componentProps: {
        options: PLATFORM_SELECT_OPTIONS,
        placeholder: '请选择登录平台',
      },
      defaultValue: initialPlatform,
      // 切换平台时，同步填入该平台的默认账号密码
      dependencies: {
        triggerFields: ['platform'],
        trigger: async (values, formApi) => {
          const platform = values.platform;
          if (!isAppPlatform(platform)) {
            return;
          }
          const { password, username } = getPlatformDefaultCredential(platform);
          if (values.username === username && values.password === password) {
            return;
          }
          await formApi.setValues({ password, username });
        },
      },
      fieldName: 'platform',
      label: '登录平台',
      rules: z.string().min(1, { message: '请选择登录平台' }),
    },
    {
      component: 'VbenInput',
      componentProps: {
        placeholder: '请输入手机号',
      },
      defaultValue: initialCredential.username,
      fieldName: 'username',
      label: $t('authentication.username'),
      rules: z.string().min(1, { message: '请输入手机号' }),
    },
    {
      component: 'VbenInputPassword',
      componentProps: {
        placeholder: $t('authentication.password'),
      },
      defaultValue: initialCredential.password,
      fieldName: 'password',
      label: $t('authentication.password'),
      rules: z.string().min(1, { message: $t('authentication.passwordTip') }),
    },
  ];
});
</script>

<template>
  <AuthenticationLogin
    :form-schema="formSchema"
    :loading="authStore.loginLoading"
    :show-code-login="false"
    :show-forget-password="false"
    :show-qrcode-login="false"
    :show-register="false"
    :show-third-party-login="false"
    sub-title="两个平台共用账号体系：营帐平台连 public，运维平台连 gfgj"
    title="光伏智能管家"
    @submit="authStore.authLogin"
  />
</template>
