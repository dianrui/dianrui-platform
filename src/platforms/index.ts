export type AppPlatform = 'charging' | 'oam';

export const PLATFORM_STORAGE_KEY = 'aofeine-platform';

export const PLATFORM_OPTIONS: Array<{
  color: string;
  description: string;
  homePath: string;
  label: string;
  value: AppPlatform;
}> = [
  {
    color: '#1677ff',
    description: '光伏电站营账、电费结算与系统配置',
    homePath: '/PowerStation/powerStationList',
    label: '光伏营账平台',
    value: 'charging',
  },
  {
    color: '#13c2c2',
    description: '光伏电站运维、诊断分析与工单管理',
    homePath: '/PowerStation/powerStation',
    label: '光伏运维平台',
    value: 'oam',
  },
];

/**
 * 各平台的默认登录账号（登录页预填，切换平台时同步更新）
 */
export const PLATFORM_DEFAULT_CREDENTIALS: Record<
  AppPlatform,
  { password: string; username: string }
> = {
  charging: { password: '13632465318', username: '13632465318' },
  oam: { password: 'Aofei123@', username: '13723611072' },
};

export function isAppPlatform(value: unknown): value is AppPlatform {
  return value === 'charging' || value === 'oam';
}

export function getPlatformDefaultCredential(platform: AppPlatform) {
  return PLATFORM_DEFAULT_CREDENTIALS[platform];
}

export function getStoredPlatform(): AppPlatform {
  try {
    const value = localStorage.getItem(PLATFORM_STORAGE_KEY);
    return isAppPlatform(value) ? value : 'charging';
  } catch {
    return 'charging';
  }
}

export function setStoredPlatform(platform: AppPlatform) {
  try {
    localStorage.setItem(PLATFORM_STORAGE_KEY, platform);
  } catch {
    // 忽略隐私模式下的存储异常
  }
}

export function getPlatformOption(platform: AppPlatform) {
  return (
    PLATFORM_OPTIONS.find((item) => item.value === platform) ??
    PLATFORM_OPTIONS[0]!
  );
}

export function getPlatformHomePath(platform: AppPlatform) {
  return getPlatformOption(platform).homePath;
}

export function getPlatformLabel(platform: AppPlatform) {
  return getPlatformOption(platform).label;
}

export function getPlatformFromHomePath(path: string | undefined): AppPlatform {
  if (path === '/PowerStation/powerStation' || path?.startsWith('/Analysis')) {
    return 'oam';
  }
  return 'charging';
}
