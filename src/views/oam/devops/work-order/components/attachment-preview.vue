<script lang="ts" setup>
import { computed, ref } from 'vue';

import { Image, Modal } from 'ant-design-vue';

defineOptions({ name: 'AttachmentPreview' });

interface Props {
  /** 附件地址列表，后端返回的 showUrlList 可能同时包含图片和视频 */
  size?: number;
  urls?: string[];
}

const props = withDefaults(defineProps<Props>(), {
  size: 84,
  urls: () => [],
});

const VIDEO_EXT_RE = /\.(3gp|avi|flv|m4v|mkv|mov|mp4|ogv|webm|wmv)$/i;

/** 去掉 query / hash 后按扩展名判断是否为视频 */
function isVideoUrl(url: string) {
  return VIDEO_EXT_RE.test(url.split(/[?#]/)[0] ?? '');
}

const urls = computed(() => (props.urls ?? []).filter(Boolean));
const imageUrls = computed(() => urls.value.filter((url) => !isVideoUrl(url)));
const videoUrls = computed(() => urls.value.filter((url) => isVideoUrl(url)));

const activeVideo = ref('');
const previewVisible = ref(false);

/**
 * 视频缩略图直接复用 video 元素，并带上 #t=0.1 让浏览器把首帧渲染出来。
 * 不用 canvas 抓帧，是因为 OSS 只对固定域名放开 CORS（本地开发域不在白名单），
 * canvas 跨域取帧会污染画布导致生成失败；video 元素本身不受跨域限制。
 */
function thumbnailSrc(url: string) {
  return url.includes('#') ? url : `${url}#t=0.1`;
}

function openVideo(url: string) {
  activeVideo.value = url;
  previewVisible.value = true;
}

function closeVideo() {
  previewVisible.value = false;
  activeVideo.value = '';
}
</script>

<template>
  <div
    v-if="urls.length"
    class="attachment-preview"
    :style="{ '--attachment-size': `${size}px` }"
  >
    <Image
      v-for="url in imageUrls"
      :key="url"
      :height="size"
      :src="url"
      :width="size"
      class="attachment-image"
    />

    <div
      v-for="url in videoUrls"
      :key="url"
      aria-label="播放视频附件"
      class="attachment-video"
      role="button"
      tabindex="0"
      @click="openVideo(url)"
      @keydown.enter="openVideo(url)"
      @keydown.space.prevent="openVideo(url)"
    >
      <video
        aria-hidden="true"
        class="attachment-video__frame"
        :src="thumbnailSrc(url)"
        muted
        playsinline
        preload="metadata"
        tabindex="-1"
      ></video>
      <span class="attachment-video__play">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M8 5.4v13.2L19 12 8 5.4Z" fill="currentColor" />
        </svg>
      </span>
    </div>

    <Modal
      :footer="null"
      :open="previewVisible"
      :width="800"
      centered
      destroy-on-close
      title="视频预览"
      @cancel="closeVideo"
    >
      <video
        v-if="activeVideo"
        :key="activeVideo"
        :src="activeVideo"
        autoplay
        class="attachment-video__player"
        controls
        playsinline
      >
        您的浏览器不支持视频播放
      </video>
      <div class="attachment-video__tips">
        若视频无法播放，可
        <a :href="activeVideo" rel="noreferrer" target="_blank">在新窗口打开</a>
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.attachment-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.attachment-image :deep(img) {
  object-fit: cover;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
}

.attachment-video {
  position: relative;
  width: var(--attachment-size);
  height: var(--attachment-size);
  padding: 0;
  overflow: hidden;
  cursor: pointer;
  background: #000;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  transition: border-color 0.2s;
}

.attachment-video:hover,
.attachment-video:focus-visible {
  border-color: #1677ff;
  outline: none;
}

.attachment-video:focus-visible {
  box-shadow: 0 0 0 2px rgb(22 119 255 / 25%);
}

.attachment-video__frame {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

.attachment-video__play {
  position: absolute;
  top: 50%;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: #fff;
  background: rgb(0 0 0 / 55%);
  border-radius: 50%;
  transform: translate(-50%, -50%);
  transition: transform 0.2s;
}

.attachment-video:hover .attachment-video__play {
  transform: translate(-50%, -50%) scale(1.08);
}

.attachment-video__play svg {
  width: 18px;
  height: 18px;
}

.attachment-video__player {
  display: block;
  max-width: 100%;
  max-height: 70vh;
  margin: 0 auto;
  background: #000;
  border-radius: 4px;
}

.attachment-video__tips {
  margin-top: 8px;
  font-size: 12px;
  color: rgb(0 0 0 / 45%);
}
</style>
