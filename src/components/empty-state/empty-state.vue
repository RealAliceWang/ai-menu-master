<template>
  <view class="empty">
    <view class="empty__art-wrap">
      <image class="empty__art" :src="sceneArt" mode="aspectFit" />
    </view>
    <text class="empty__title">{{ title }}</text>
    <text class="empty__desc">{{ description }}</text>
    <view class="empty__primary" @click="$emit('primary')">
      <text>{{ primaryLabel }}</text>
      <text class="empty__arrow">→</text>
    </view>
    <text
      v-if="secondaryLabel"
      class="empty__secondary"
      @click="$emit('secondary')"
    >
      {{ secondaryLabel }}
    </text>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const SCENE_ART = Object.freeze({
  offline: '/static/empty-scene-offline.svg',
  empty: '/static/empty-scene-empty.svg',
  missing: '/static/empty-scene-missing.svg',
})

const props = defineProps({
  scene: { type: String, default: 'empty' },
  title: { type: String, required: true },
  description: { type: String, required: true },
  primaryLabel: { type: String, required: true },
  secondaryLabel: { type: String, default: '' },
})

defineEmits(['primary', 'secondary'])

const sceneArt = computed(
  () => SCENE_ART[props.scene] || SCENE_ART.empty,
)
</script>

<style lang="scss" scoped>
.empty {
  display: flex;
  width: 100%;
  min-height: 100%;
  padding: 24rpx 24rpx 8rpx;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  text-align: center;
}

.empty__art-wrap {
  display: flex;
  width: 360rpx;
  height: 308rpx;
  align-items: center;
  justify-content: center;
}

.empty__art {
  width: 360rpx;
  height: 308rpx;
}

.empty__title {
  display: block;
  margin-top: 12rpx;
  color: #2a1b18;
  font-size: 40rpx;
  font-weight: 760;
  line-height: 1.3;
}

.empty__desc {
  display: block;
  max-width: 480rpx;
  margin-top: 16rpx;
  color: #8d7c74;
  font-size: 26rpx;
  line-height: 1.55;
}

.empty__primary {
  display: flex;
  width: 360rpx;
  height: 84rpx;
  margin-top: 40rpx;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  color: #3a1c12;
  font-size: 26rpx;
  font-weight: 750;
  border-radius: 999rpx;
  background: linear-gradient(180deg, #fff4e4 0%, #f3c48a 100%);
  box-shadow: 0 14rpx 28rpx rgba(28, 10, 8, 0.16);
}

.empty__arrow {
  font-size: 28rpx;
}

.empty__secondary {
  margin-top: 24rpx;
  color: #831a29;
  font-size: 26rpx;
  font-weight: 650;
}
</style>
