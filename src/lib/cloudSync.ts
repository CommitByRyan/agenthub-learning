// 学习进度按账号保存在本机：未登录使用共享本机数据，登录后为每个账号保留独立快照。
// 保留原 pullAndMerge 的按时间戳合并策略，避免换设备/换账号丢数据。
import { onSignedIn, onSignedOut } from "@/lib/auth";
import {
  getState,
  markRemoteUpdate,
  mergeStates,
  onStateChange,
  replaceState,
  type LearningState,
} from "@/lib/learningStore";

const STORAGE_PREFIX = "agenthub-local-learning:v1:";

function keyFor(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

function readState(userId: string): LearningState | null {
  try {
    const raw = window.localStorage.getItem(keyFor(userId));
    return raw ? (JSON.parse(raw) as LearningState) : null;
  } catch {
    return null;
  }
}

function writeState(userId: string, state: LearningState): void {
  try {
    window.localStorage.setItem(keyFor(userId), JSON.stringify(state));
  } catch {
    // 存储不可用时只保留内存状态
  }
}

let boundUserId: string | null = null;
let storeBound = false;

export function initCloudSync(): void {
  if (!storeBound) {
    storeBound = true;
    onStateChange(() => {
      if (boundUserId) writeState(boundUserId, getState());
    });
  }
  onSignedIn((userId) => {
    if (boundUserId === userId) return;
    if (boundUserId) writeState(boundUserId, getState());
    boundUserId = userId;
    const local = getState();
    const saved = readState(userId);
    if (!saved) {
      writeState(userId, local);
      return;
    }
    const merged = mergeStates(local, saved);
    markRemoteUpdate(merged);
    writeState(userId, merged);
  });
  onSignedOut(() => {
    if (boundUserId) writeState(boundUserId, getState());
    boundUserId = null;
    const shared = readState("guest");
    if (shared) replaceState(shared);
  });
}
