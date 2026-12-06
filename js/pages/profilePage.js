import {
  createProfileCommentsSection,
  removeUserComment,
} from '../profile/commentsHistory.js';
import { getAllFolders } from '../profile/customFolders.js';
import { loadPrivacyState } from '../profile/privacyStorage.js';
import { createProfileFoldersSection } from '../profile/profileFoldersSection.js';
import { createProfileIdentitySection } from '../profile/profileIdentity.js';
import { saveSlotComments } from '../storage.js';
import { el } from '../utils/dom.js';

export function renderProfileView({
  slots,
  state,
  createCard,
  onNavigate,
  onRerender,
  onSyncHeader,
}) {
  const container = el('div', 'profile-view');
  const allFolders = getAllFolders(state.customFolders);
  if (!allFolders.some((f) => f.key === state.activeProfileTab)) {
    state.activeProfileTab = allFolders[0]?.key || 'completed';
  }

  const privacyState = loadPrivacyState(state.activeAccountId);
  const unifiedSheet = el('div', 'profile-unified-sheet');

  unifiedSheet.appendChild(
    createProfileIdentitySection({ state, privacyState, onRerender, onSyncHeader })
  );

  unifiedSheet.appendChild(
    createProfileFoldersSection({
      slots,
      state,
      allFolders,
      privacyState,
      createCard,
      onRerender,
    })
  );

  unifiedSheet.appendChild(
    createProfileCommentsSection({
      slotComments: state.slotComments,
      slots,
      accountId: state.activeAccountId,
      hiddenFromOthers: Boolean(privacyState.hideProfileComments),
      collapsed: Boolean(state.profileCommentsCollapsed),
      onToggleCollapse: (nextCollapsed) => {
        state.profileCommentsCollapsed = nextCollapsed;
      },
      onOpenComment: (slotId, commentId) => {
        onNavigate('anime', { animeId: slotId, targetCommentId: commentId });
      },
      onDeleteComment: (slotId, commentId) => {
        state.slotComments = saveSlotComments(
          removeUserComment(state.slotComments, slotId, commentId)
        );
        if (state.targetCommentId === commentId) {
          state.targetCommentId = '';
        }
      },
    })
  );

  container.appendChild(unifiedSheet);
  return container;
}
