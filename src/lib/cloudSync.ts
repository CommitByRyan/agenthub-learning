// 学习进度云同步：登录后拉取云端快照（与本机合并），之后防抖推送。
// 未登录时保持纯本机 localStorage 行为，不打扰用户。
import { supabase } from "@/supabase/client";
import type { Json } from "@/supabase/types";
import { onSignedIn, onSignedOut } from "@/lib/auth";
import {
  getState,
  mergeStates,
  markRemoteUpdate,
  onStateChange,
  type LearningState,
} from "@/lib/learningStore";

let boundUserId: string | null = null;
let pulling = false;
let pushTimer: number | null = null;
let dirty = false;
let storeBound = false;

const PUSH_DELAY = 1500;

async function pushNow(userId: string) {
  const state = getState();
  const { error } = await supabase.from("learning_state").upsert(
    { user_id: userId, data: state as unknown as Json, updated_at: new Date().toISOString() },
    { onConflict: "user_id" }
  );
  if (error) console.warn("学习进度上云失败:", error.message);
}

function schedulePush() {
  if (!boundUserId || pulling) return;
  dirty = true;
  if (pushTimer !== null) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    if (!dirty || !boundUserId) return;
    dirty = false;
    void pushNow(boundUserId);
  }, PUSH_DELAY);
}

async function pullAndMerge(userId: string) {
  if (pulling) return;
  pulling = true;
  try {
    const { data, error } = await supabase
      .from("learning_state")
      .select("data")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      console.warn("读取云端学习进度失败:", error.message);
      return;
    }
    const local = getState();
    if (!data) {
      // 云端还没有记录：把本机数据整体上传
      await pushNow(userId);
      return;
    }
    const remote = data.data as Partial<LearningState>;
    const merged = mergeStates(local, remote);
    markRemoteUpdate(merged);
    const changed = JSON.stringify(merged) !== JSON.stringify(local);
    if (changed) {
      // 合并结果含本机新数据，回推一次保证云端收敛
      void pushNow(userId);
    }
  } finally {
    pulling = false;
  }
}

export function initCloudSync(): void {
  if (!storeBound) {
    storeBound = true;
    onStateChange(schedulePush);
  }
  onSignedIn((userId) => {
    if (boundUserId === userId) return;
    boundUserId = userId;
    void pullAndMerge(userId);
  });
  onSignedOut(() => {
    // 退出后解绑，保证换另一个账号登录时会重新拉取自己的云端进度
    boundUserId = null;
    dirty = false;
    if (pushTimer !== null) {
      window.clearTimeout(pushTimer);
      pushTimer = null;
    }
  });
}
