import { getDisplayNickname, getLanguage, t } from '../i18n/index.js';
import {
  PRIMARY_ACCOUNT_ID,
  getAccountProfile,
  isLocalAccountId,
} from '../people/accountsStore.js';
import { saveSlotComments } from '../storage.js';
import { el, renderAvatarBox } from '../utils/dom.js';

export function createAnimeCommentsSection({ slot, state, onOpenUserProfile }) {
  const commentsSection = el('section', 'anime-section-card anime-comments-section');
  commentsSection.appendChild(el('h2', 'section-heading', t('anime.comments')));

  const commentForm = el('form', 'comment-form');
  const commentLabel = el('label', 'visually-hidden', t('anime.commentTextLabel'));
  commentLabel.setAttribute('for', 'anime-comment-input');
  commentForm.appendChild(commentLabel);

  const inputBox = el('div', 'comment-input-box');
  const commentInput = el('textarea', 'textarea comment-input-field');
  commentInput.id = 'anime-comment-input';
  commentInput.rows = 2;
  commentInput.placeholder = t('anime.commentPlaceholder');
  const syncCommentInputHeight = () => {
    commentInput.style.height = 'auto';
    commentInput.style.height = `${commentInput.scrollHeight}px`;
  };
  commentInput.addEventListener('input', syncCommentInputHeight);
  inputBox.appendChild(commentInput);

  const submitBtn = el(
    'button',
    'btn btn-primary btn-sm comment-inline-submit',
    t('anime.commentSend')
  );
  submitBtn.type = 'submit';
  submitBtn.id = 'anime-comment-submit';
  inputBox.appendChild(submitBtn);
  commentForm.appendChild(inputBox);

  const commentsList = el('div', 'comments-list');

  function resolveCommentAuthor(comment) {
    const authorId = String(comment.authorId || '').trim();
    if (authorId && isLocalAccountId(authorId) && Array.isArray(state.accounts)) {
      const acc = getAccountProfile(state.accounts, authorId);
      if (acc) {
        const displayNick =
          acc.nickname === 'Гость'
            ? getDisplayNickname({ nickname: 'Гость' })
            : acc.nickname;
        return {
          authorId,
          nickname: displayNick || comment.author || t('user.guest'),
          avatarUrl: acc.avatarUrl || '',
          color: acc.color || '',
        };
      }
    }
    const myNick = getDisplayNickname(state.profile);
    return {
      authorId,
      nickname: comment.author || t('user.guest'),
      avatarUrl:
        comment.avatarUrl || (comment.author === myNick ? state.profile.avatarUrl : ''),
      color: '',
    };
  }

  function renderCommentsItems() {
    commentsList.replaceChildren();
    const list = state.slotComments[slot.id] || [];
    if (list.length === 0) {
      commentsList.appendChild(
        el('div', 'empty-state-box', t('anime.commentsEmpty'))
      );
      return;
    }

    list.forEach((comment) => {
      const resolved = resolveCommentAuthor(comment);
      const item = el('article', 'comment-item');
      if (comment.id) {
        item.id = `comment-${comment.id}`;
        item.dataset.commentId = comment.id;
        if (state.targetCommentId === comment.id) {
          item.classList.add('is-highlighted');
        }
      }
      if (resolved.authorId) {
        item.dataset.authorId = resolved.authorId;
      }

      const canOpenAuthor =
        Boolean(resolved.authorId) && typeof onOpenUserProfile === 'function';

      const avatarBox = el(
        canOpenAuthor ? 'button' : 'div',
        canOpenAuthor ? 'comment-item-avatar is-clickable' : 'comment-item-avatar'
      );
      if (canOpenAuthor) {
        avatarBox.type = 'button';
        avatarBox.setAttribute('aria-label', resolved.nickname);
        avatarBox.addEventListener('click', () => {
          onOpenUserProfile(resolved.authorId);
        });
      } else {
        avatarBox.setAttribute('aria-hidden', 'true');
      }
      if (resolved.color && !resolved.avatarUrl) {
        avatarBox.style.backgroundColor = resolved.color;
      }
      if (resolved.avatarUrl) {
        renderAvatarBox(avatarBox, resolved.avatarUrl, resolved.nickname);
      } else {
        const initial =
          String(resolved.nickname || '?').trim().charAt(0).toUpperCase() || '?';
        avatarBox.classList.add('is-initial');
        avatarBox.appendChild(el('span', 'comment-item-avatar-letter', initial));
      }

      const content = el('div', 'comment-item-content');
      const meta = el('div', 'comment-item-meta');
      if (canOpenAuthor) {
        const authorBtn = el(
          'button',
          'comment-item-author comment-item-author-btn',
          resolved.nickname
        );
        authorBtn.type = 'button';
        authorBtn.addEventListener('click', () => {
          onOpenUserProfile(resolved.authorId);
        });
        meta.appendChild(authorBtn);
      } else {
        meta.appendChild(el('span', 'comment-item-author', resolved.nickname));
      }
      meta.appendChild(
        el(
          'span',
          'tabular-nums',
          comment.time ? `${comment.date} · ${comment.time}` : comment.date
        )
      );
      content.appendChild(meta);
      content.appendChild(el('p', 'comment-item-body', comment.text));

      item.appendChild(avatarBox);
      item.appendChild(content);
      commentsList.appendChild(item);
    });
  }

  commentForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = commentInput.value.trim();
    if (!text) return;
    if (!state.slotComments[slot.id]) {
      state.slotComments[slot.id] = [];
    }
    const now = new Date();
    const locale = getLanguage() === 'en' ? 'en-US' : 'ru-RU';
    const dateStr = now.toLocaleDateString(locale);
    const timeStr = now.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    });
    state.commentSeq += 1;
    state.targetCommentId = '';
    const activeAccountId = state.activeAccountId || PRIMARY_ACCOUNT_ID;
    state.slotComments[slot.id].unshift({
      id: `c_${now.getTime()}_${state.commentSeq}`,
      slotId: slot.id,
      authorId: activeAccountId,
      author: getDisplayNickname(state.profile),
      avatarUrl: state.profile.avatarUrl || '',
      date: dateStr,
      time: timeStr,
      createdAt: now.getTime(),
      text,
    });
    state.slotComments = saveSlotComments(state.slotComments);
    commentInput.value = '';
    commentInput.style.height = '';
    renderCommentsItems();
  });

  renderCommentsItems();
  commentsSection.appendChild(commentForm);
  commentsSection.appendChild(commentsList);
  return commentsSection;
}
