export const SELF_USER_ID = '__self__';

export const LOCAL_PROFILE_IDS = [SELF_USER_ID];

export const LOCAL_PROFILE_ID_SET = new Set(LOCAL_PROFILE_IDS);

export const COMMUNITY_USERS = [];

export const COMMUNITY_USER_MAP = new Map(
  COMMUNITY_USERS.map((u) => [u.id, u])
);

export function getCommunityUserById(userId) {
  return COMMUNITY_USER_MAP.get(String(userId || '')) || null;
}
