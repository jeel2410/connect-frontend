import React from 'react';
import { Sparkles, ThumbsUp, MessageSquare, Eye, Edit3, Repeat2 } from 'lucide-react';
import { renderFormattedPostText, stripMarkdownText } from '../../utils/formatPostText';

const isObjectIdStr = (str) => typeof str === 'string' && /^[0-9a-fA-F]{24}$/.test(str.trim());
const cleanStr = (val, fallback = '') => (!val || typeof val !== 'string' || isObjectIdStr(val)) ? fallback : val.trim();

const QuestionFeedCard = ({
  post,
  idx,
  onQuestionClick,
  onUserClick,
  onEditPost,
  onLikePost,
  onResharePost,
  currentUserId,
  isGuest = false,
  resolveImageUrl,
  getAvatar,
  formatTimeAgo
}) => {
  const author = post.userId || {};
  const authorDetail = author.userDetailId || {};
  const authorRawName = authorDetail.isBusinessProfile
    ? (authorDetail.businessName || 'Business User')
    : (authorDetail.fullName || 'User');
  const authorName = cleanStr(authorRawName, 'User');
  const authorAvatar = authorDetail.isBusinessProfile
    ? resolveImageUrl(authorDetail.businessLogo)
    : resolveImageUrl(authorDetail.profileImage);
  const defaultAvatar = getAvatar(authorDetail.gender, authorDetail.dateOfBirth);

  const authorUserId = author._id || author.id || (typeof post.userId === 'object' ? post.userId?._id : post.userId);
  const isOwnPost = Boolean(currentUserId && authorUserId && String(authorUserId) === String(currentUserId));
  const isPending = post.isApproved === false;

  const isLiked = post.reactions?.some(r => {
    const rId = typeof r.userId === 'object' ? r.userId?._id : r.userId;
    return String(rId) === String(currentUserId);
  });
  const likesCount = post.reactions ? post.reactions.length : (post.likesCount || 0);
  const answersCount = post.commentsCount || (post.comments ? post.comments.length : 0);
  const viewsCount = post.views || post.viewsCount || 0;
  const hasAi = post.targetSegments?.getAiResponses !== false && Boolean(post.aiAnswer?.content);
  const isSharePost = (post.postType === 'share') || (post.targetSegments?.postType === 'share');
  const categoryTag = post.targetSegments?.interests?.[0] || post.targetSegments?.industries?.[0] || '';

  const displayQuestion = (post.question || post.title || '').trim();
  const rawContent = (post.content || '').trim();
  const isContentSameAsQuestion = Boolean(
    displayQuestion &&
    rawContent &&
    displayQuestion.toLowerCase().replace(/[^a-z0-9]/g, '') === rawContent.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  const showPostContent = rawContent && (!displayQuestion || !isContentSameAsQuestion);

  return (
    <div
      key={post._id || idx}
      onClick={() => onQuestionClick(post)}
      style={{
        background: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #E8EDF3',
        padding: '24px',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        textAlign: 'left'
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#0066FF')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E8EDF3')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div
          onClick={(e) => {
            e.stopPropagation();
            const targetId = author._id || author.id || authorDetail.userId || (typeof post.userId === 'string' ? post.userId : null);
            if (onUserClick && targetId) {
              onUserClick(targetId);
            }
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
          title={`View ${authorName}'s profile`}
        >
          <img
            src={authorAvatar || defaultAvatar}
            alt={authorName}
            style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
            onError={(e) => { e.target.src = defaultAvatar; }}
          />
          <div>
            <div
              style={{ fontSize: '14px', fontWeight: '700', color: '#09122E' }}
              onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
              onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
            >
              {authorName}
            </div>
            <div style={{ fontSize: '12px', color: '#777E90' }}>{formatTimeAgo(post.createdAt)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {isPending && (
            <span style={{
              background: '#FFF3CD',
              border: '1px solid #FFEBAA',
              color: '#856404',
              fontSize: '11px',
              fontWeight: '700',
              padding: '4px 10px',
              borderRadius: '16px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              ⏳ Pending Approval
            </span>
          )}

          {isOwnPost && isPending && onEditPost && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEditPost(post);
              }}
              style={{
                background: '#FFF0E6',
                border: '1px solid #FF4D00',
                color: '#FF4D00',
                fontSize: '11px',
                fontWeight: '700',
                padding: '4px 10px',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
              title="Edit question before approval"
            >
              <Edit3 size={12} />
              <span>Edit</span>
            </button>
          )}

          {hasAi ? (
            <div style={{
              background: '#EBF3FF',
              color: '#0066FF',
              fontSize: '12px',
              fontWeight: '600',
              padding: '6px 14px',
              borderRadius: '20px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <Sparkles size={14} color="#0066FF" />
              <span>AI Answered</span>
            </div>
          ) : !isSharePost && !isPending ? (
            <div style={{
              background: '#FFF0F0',
              color: '#FF3B30',
              fontSize: '12px',
              fontWeight: '600',
              padding: '6px 14px',
              borderRadius: '20px'
            }}>
              Needs Answers
            </div>
          ) : null}
        </div>
      </div>

      {/* Question populated by AI */}
      {displayQuestion && (
        <h4 style={{
          fontSize: '17px',
          fontWeight: '700',
          color: '#09122E',
          margin: '0 0 10px 0',
          lineHeight: '1.4',
          whiteSpace: 'pre-line',
          wordBreak: 'break-word',
          overflowWrap: 'break-word'
        }}>
          {stripMarkdownText(displayQuestion)}
        </h4>
      )}

      {/* Main post content shown after the question */}
      {showPostContent && (
        <div style={{
          fontSize: '15px',
          fontWeight: '400',
          color: '#545A69',
          margin: '0 0 14px 0',
          lineHeight: '1.6',
          whiteSpace: 'pre-line',
          wordBreak: 'break-word',
          overflowWrap: 'break-word'
        }}>
          {renderFormattedPostText(rawContent)}
        </div>
      )}
      {!displayQuestion && !showPostContent && (
        <div style={{
          fontSize: '15px',
          fontWeight: '400',
          color: '#545A69',
          margin: '0 0 14px 0',
          lineHeight: '1.6'
        }}>
          Untitled Question
        </div>
      )}

      {categoryTag && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <span style={{
            background: '#FFF0E6',
            color: '#FF4D00',
            fontSize: '12px',
            fontWeight: '600',
            padding: '4px 12px',
            borderRadius: '12px'
          }}>
            {categoryTag}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px', fontSize: '13px', color: '#777E90' }}>
        <div
          onClick={(e) => onLikePost(post._id, e)}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: isLiked ? '#0066FF' : '#777E90' }}
        >
          <ThumbsUp size={16} color={isLiked ? '#0066FF' : '#777E90'} />
          <span style={{ fontWeight: isLiked ? '700' : '500' }}>{likesCount}</span>
        </div>
        <div
          onClick={(e) => {
            e.stopPropagation();
            onQuestionClick(post, { scrollToComments: true });
          }}
          title="View comments"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
        >
          <MessageSquare size={16} color="#777E90" />
          <span>{answersCount}</span>
        </div>
        {!isGuest && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Eye size={16} color="#777E90" />
            <span>{viewsCount}</span>
          </div>
        )}
        {isSharePost && !isPending && onResharePost && (
          <button
            type="button"
            onClick={(e) => onResharePost(post, e)}
            title="Reshare to your connections"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              color: '#777E90',
              fontSize: '13px',
              fontWeight: '500'
            }}
          >
            <Repeat2 size={16} color="#777E90" />
            <span>Reshare{post.reshareCount > 0 ? ` (${post.reshareCount})` : ''}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default QuestionFeedCard;
