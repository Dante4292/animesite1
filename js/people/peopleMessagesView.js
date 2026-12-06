import { t } from '../i18n/index.js';
import { savePeopleState, sendChatMessage } from './peopleStore.js';
import { createAvatarBadge, createReplyIconSvg } from './peopleUiHelpers.js';
import { createProfileNickBtn, resolveDisplayUser } from './peopleUserCards.js';
import { el } from '../utils/dom.js';

export function appendMessagesAndComposer({
  threadPane,
  sidebarEl,
  activeChat,
  isGroup,
  peerBlocked,
  peerNotFriend = false,
  isSelfGroupBanned,
  activeAccountId,
  myNickname,
  myColor,
  myAvatarUrl,
  state,
  slots,
  onOpenProfile,
  onRerender,
}) {
  const messagesBox = el('div', 'people-messages-box');
  messagesBox.id = 'people-messages-box';

  function buildMessageRow(msg) {
    const isMine = msg.senderId === activeAccountId;
    const senderUser = resolveDisplayUser(state, msg.senderId, slots);
    const senderDisplayName = senderUser?.nickname || msg.senderName;
    const msgRowClass = [
      'people-msg-row',
      isMine ? 'is-mine' : '',
      isGroup ? 'is-group' : '',
    ]
      .filter(Boolean)
      .join(' ');
    const msgRow = el('div', msgRowClass);
    msgRow.dataset.messageId = msg.id;

    if (isGroup) {
      msgRow.appendChild(
        createAvatarBadge(
          senderDisplayName,
          isMine ? myColor : senderUser?.color || '#6366F1',
          '',
          isMine ? myAvatarUrl : senderUser?.avatarUrl || '',
          'people-msg-avatar'
        )
      );
    }

    const msgContent = el('div', 'people-msg-content');
    const bubble = el(
      'div',
      isMine ? 'people-msg-bubble is-mine' : 'people-msg-bubble'
    );
    const meta = el('div', 'people-msg-meta');
    if (isMine) {
      meta.appendChild(el('span', 'people-msg-author', senderDisplayName));
    } else {
      meta.appendChild(
        createProfileNickBtn(
          msg.senderId,
          senderDisplayName,
          'people-msg-author',
          onOpenProfile
        )
      );
    }
    if (isGroup) {

      meta.classList.add('is-above');
      msgContent.appendChild(meta);
    } else {
      bubble.appendChild(meta);
    }

    if (msg.replyTo) {
      const quoteBtn = el('button', 'people-msg-quote');
      quoteBtn.type = 'button';
      quoteBtn.dataset.replyTargetId = msg.replyTo.messageId;
      quoteBtn.appendChild(
        el('span', 'people-msg-quote-author', msg.replyTo.senderName)
      );
      quoteBtn.appendChild(
        el('span', 'people-msg-quote-text', msg.replyTo.text)
      );
      quoteBtn.addEventListener('click', () => {
        const targetRow = messagesBox.querySelector(
          `[data-message-id="${CSS.escape(msg.replyTo.messageId)}"]`
        );
        if (targetRow) {
          targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetRow.classList.add('is-highlighted');
          window.setTimeout(() => {
            targetRow.classList.remove('is-highlighted');
          }, 1400);
        }
      });
      bubble.appendChild(quoteBtn);
    }

    bubble.appendChild(el('p', 'people-msg-text', msg.text));

    if (msg.time) {
      bubble.appendChild(el('span', 'people-msg-time tabular-nums', msg.time));
    }

    if (!peerBlocked && !peerNotFriend && !isSelfGroupBanned) {
      const replyBtn = el('button', 'people-msg-reply-btn');
      replyBtn.type = 'button';
      replyBtn.dataset.action = 'reply';
      replyBtn.dataset.messageId = msg.id;
      replyBtn.title = t('people.replyBtn');
      replyBtn.setAttribute(
        'aria-label',
        `${t('people.replyBtn')} ${senderDisplayName}`
      );
      replyBtn.appendChild(createReplyIconSvg());
      replyBtn.addEventListener('click', () => {
        state.peopleReplyTo = {
          chatId: activeChat.id,
          messageId: msg.id,
          senderName: senderDisplayName,
          text: msg.text,
        };
        onRerender();
        queueMicrotask(() => {
          const input = document.querySelector('#people-chat-input');
          if (input instanceof HTMLInputElement) {
            input.focus();
          }
        });
      });
      bubble.appendChild(replyBtn);
    }

    msgContent.appendChild(bubble);
    msgRow.appendChild(msgContent);
    return msgRow;
  }

  activeChat.messages.forEach((msg) => {
    messagesBox.appendChild(buildMessageRow(msg));
  });
  threadPane.appendChild(messagesBox);

  queueMicrotask(() => {
    if (messagesBox.isConnected) {
      messagesBox.scrollTop = messagesBox.scrollHeight;
    }
  });

  if (peerBlocked) {
    const lockedBanner = el(
      'div',
      'people-chat-blocked-banner',
      t('people.blockedChatBanner')
    );
    lockedBanner.id = 'people-chat-blocked-banner';
    threadPane.appendChild(lockedBanner);
    return;
  }

  if (peerNotFriend) {
    const notFriendBanner = el(
      'div',
      'people-chat-blocked-banner',
      t('people.notFriendChatBanner')
    );
    notFriendBanner.id = 'people-chat-not-friend-banner';
    threadPane.appendChild(notFriendBanner);
    return;
  }

  if (isSelfGroupBanned) {
    const bannedBanner = el(
      'div',
      'people-chat-blocked-banner',
      t('people.groupBannedBanner')
    );
    bannedBanner.id = 'people-chat-banned-banner';
    threadPane.appendChild(bannedBanner);
    return;
  }

  const composerWrap = el('div', 'people-chat-composer-wrap');
  const activeReply =
    state.peopleReplyTo && state.peopleReplyTo.chatId === activeChat.id
      ? state.peopleReplyTo
      : null;

  if (activeReply) {
    const replyBar = el('div', 'people-reply-banner');
    replyBar.id = 'people-reply-banner';
    const replyInfo = el('div', 'people-reply-banner-info');
    replyInfo.appendChild(
      el(
        'span',
        'people-reply-banner-author',
        t('people.replyingTo', { name: activeReply.senderName })
      )
    );
    replyInfo.appendChild(
      el('span', 'people-reply-banner-text', activeReply.text)
    );
    const cancelReplyBtn = el('button', 'people-reply-cancel-btn', '×');
    cancelReplyBtn.type = 'button';
    cancelReplyBtn.id = 'people-reply-cancel-btn';
    cancelReplyBtn.setAttribute('aria-label', t('people.replyCancelAria'));
    cancelReplyBtn.addEventListener('click', () => {
      state.peopleReplyTo = null;
      onRerender();
    });
    replyBar.appendChild(replyInfo);
    replyBar.appendChild(cancelReplyBtn);
    composerWrap.appendChild(replyBar);
  }

  const composer = el('form', 'people-chat-composer');
  composer.id = 'people-chat-composer';

  const msgInput = el('input', 'input people-chat-input');
  msgInput.id = 'people-chat-input';
  msgInput.type = 'text';
  msgInput.maxLength = 1000;
  msgInput.placeholder = t('people.messagePlaceholder');
  msgInput.setAttribute('aria-label', t('people.messagePlaceholder'));

  const sendBtn = el('button', 'btn btn-primary btn-sm', t('people.sendBtn'));
  sendBtn.type = 'submit';
  sendBtn.id = 'people-chat-send-btn';

  composer.appendChild(msgInput);
  composer.appendChild(sendBtn);

  composer.addEventListener('submit', (event) => {
    event.preventDefault();
    const replyToId =
      state.peopleReplyTo && state.peopleReplyTo.chatId === activeChat.id
        ? state.peopleReplyTo.messageId
        : '';
    const res = sendChatMessage(state.peopleState, {
      chatId: activeChat.id,
      senderId: activeAccountId,
      senderName: myNickname,
      text: msgInput.value,
      replyToId,
    });
    if (res.error) return;
    state.peopleState = savePeopleState(res.state);
    const hadReplyBanner = Boolean(state.peopleReplyTo);
    state.peopleReplyTo = null;

    if (!hadReplyBanner && res.message && messagesBox.isConnected) {
      const emptyHint = messagesBox.querySelector('.people-empty-text');
      if (emptyHint) emptyHint.remove();
      messagesBox.appendChild(buildMessageRow(res.message));
      messagesBox.scrollTop = messagesBox.scrollHeight;
      msgInput.value = '';
      msgInput.focus();

      const activePreview = sidebarEl?.querySelector(
        `[data-chat-id="${CSS.escape(activeChat.id)}"] .people-chat-item-preview`
      );
      if (activePreview) {
        activePreview.textContent = `${myNickname}: ${res.message.text}`;
      }
    } else {
      onRerender();
    }
  });

  composerWrap.appendChild(composer);
  threadPane.appendChild(composerWrap);
}
