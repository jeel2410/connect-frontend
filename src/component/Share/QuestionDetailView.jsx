import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, Sparkles, Info, ThumbsUp, ThumbsDown, MessageSquare, Share2, Repeat2, ChevronDown, ChevronUp, Send, Edit3 } from 'lucide-react';
import API_BASE_URL from '../../utils/config';
import { getCookie, saveLoginRedirect } from '../../utils/auth';
import { toast } from 'react-toastify';
import { renderFormattedPostText, stripMarkdownText } from '../../utils/formatPostText';

const isObjectIdStr = (str) => typeof str === 'string' && /^[0-9a-fA-F]{24}$/.test(str.trim());
const cleanStr = (val, fallback = '') => (!val || typeof val !== 'string' || isObjectIdStr(val)) ? fallback : val.trim();

const QuestionDetailView = ({
  selectedQuestionDetail,
  onLikePost,
  onResharePost,
  onUserClick,
  onEditPost,
  aiHelpful,
  setAiHelpful,
  currentUserId,
  isGuest = false,
  resolveImageUrl,
  getAvatar,
  formatTimeAgo,
  onCommentAdded,
  scrollToComments = false
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const commentsSectionRef = useRef(null);

  useEffect(() => {
    if (!scrollToComments || !selectedQuestionDetail?._id) return;
    const timer = setTimeout(() => {
      commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
    return () => clearTimeout(timer);
  }, [scrollToComments, selectedQuestionDetail?._id]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  // States for comment reply & expand
  const [activeReplyId, setActiveReplyId] = useState(null);
  const [replyTextMap, setReplyTextMap] = useState({});
  const [expandedRepliesMap, setExpandedRepliesMap] = useState({});
  const [loadingCommentAction, setLoadingCommentAction] = useState({});

  const redirectToLogin = (msg = 'Please log in to continue') => {
    toast.info(msg);
    const fullPath = `${location.pathname}${location.search}${location.hash}`;
    const saved = saveLoginRedirect(fullPath);
    navigate('/login', { state: { from: saved || fullPath } });
  };

  const handleShareQuestion = async () => {
    if (!selectedQuestionDetail?._id) return;
    const shareUrl = `${window.location.origin}/share/${selectedQuestionDetail._id}`;
    const questionText = selectedQuestionDetail.question || selectedQuestionDetail.title || 'Check out this question on Connect.in';

    if (navigator.share) {
      try {
        await navigator.share({
          title: questionText,
          text: questionText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Question link copied to clipboard!');
    } catch (err) {
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      toast.success('Question link copied to clipboard!');
    }
  };

  if (!selectedQuestionDetail) return null;

  const author = selectedQuestionDetail.userId || {};
  const authorDetail = author.userDetailId || {};
  const authorRawName = authorDetail.isBusinessProfile
    ? (authorDetail.businessName || 'Business User')
    : (authorDetail.fullName || 'User');
  const authorName = cleanStr(authorRawName, 'User');
  const authorAvatar = authorDetail.isBusinessProfile
    ? resolveImageUrl(authorDetail.businessLogo)
    : resolveImageUrl(authorDetail.profileImage);
  const defaultAvatar = getAvatar(authorDetail.gender, authorDetail.dateOfBirth);

  const authorUserId = author._id || author.id || (typeof selectedQuestionDetail.userId === 'object' ? selectedQuestionDetail.userId?._id : selectedQuestionDetail.userId);
  const isOwnPost = Boolean(currentUserId && authorUserId && String(authorUserId) === String(currentUserId));
  const isPending = selectedQuestionDetail.isApproved === false;

  const isLikedDetail = selectedQuestionDetail.reactions?.some(r => {
    const rId = typeof r.userId === 'object' ? r.userId?._id : r.userId;
    return String(rId) === String(currentUserId);
  });
  const likesCount = selectedQuestionDetail.reactions ? selectedQuestionDetail.reactions.length : (selectedQuestionDetail.likesCount || 0);
  const commentsList = selectedQuestionDetail.comments || [];
  const answersCount = commentsList.length || selectedQuestionDetail.commentsCount || 0;
  const viewsCount = selectedQuestionDetail.views || selectedQuestionDetail.viewsCount || 0;
  const hasAiDetail = selectedQuestionDetail.targetSegments?.getAiResponses !== false && Boolean(selectedQuestionDetail.aiAnswer?.content);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newCommentText.trim()) {
      toast.error('Please enter an answer before submitting');
      return;
    }
    try {
      setIsPostingComment(true);
      const token = getCookie('authToken');
      if (!token) {
        redirectToLogin('Please log in to submit an answer');
        return;
      }
      const response = await fetch(`${API_BASE_URL}/api/posts/${selectedQuestionDetail._id}/comment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: newCommentText })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Answer added successfully!');
        setNewCommentText('');
        setShowAddForm(false);
        const updatedComments = data.data || [];
        if (onCommentAdded) {
          onCommentAdded(selectedQuestionDetail._id, updatedComments);
        }
      } else {
        toast.error(data.message || 'Failed to submit answer');
      }
    } catch (err) {
      console.error('Error submitting comment:', err);
      toast.error('Failed to submit answer');
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleLikeComment = async (commentId) => {
    try {
      const token = getCookie('authToken');
      if (!token) {
        redirectToLogin('Please log in to react');
        return;
      }
      const response = await fetch(`${API_BASE_URL}/api/posts/${selectedQuestionDetail._id}/comment/${commentId}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        if (onCommentAdded) {
          onCommentAdded(selectedQuestionDetail._id, data.data || []);
        }
      } else {
        toast.error(data.message || 'Failed to update like');
      }
    } catch (err) {
      console.error('Error liking comment:', err);
    }
  };

  const handleReplySubmit = async (commentId, e) => {
    e.preventDefault();
    const replyText = replyTextMap[commentId] || '';
    if (!replyText.trim()) {
      toast.error('Please enter a reply text');
      return;
    }
    try {
      setLoadingCommentAction(prev => ({ ...prev, [commentId]: true }));
      const token = getCookie('authToken');
      if (!token) {
        redirectToLogin('Please log in to reply');
        return;
      }
      const response = await fetch(`${API_BASE_URL}/api/posts/${selectedQuestionDetail._id}/comment/${commentId}/reply`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: replyText })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast.success('Reply posted successfully!');
        setReplyTextMap(prev => ({ ...prev, [commentId]: '' }));
        setActiveReplyId(null);
        setExpandedRepliesMap(prev => ({ ...prev, [commentId]: true }));
        if (onCommentAdded) {
          onCommentAdded(selectedQuestionDetail._id, data.data || []);
        }
      } else {
        toast.error(data.message || 'Failed to post reply');
      }
    } catch (err) {
      console.error('Error posting reply:', err);
      toast.error('Failed to post reply');
    } finally {
      setLoadingCommentAction(prev => ({ ...prev, [commentId]: false }));
    }
  };

  const toggleRepliesExpand = (commentId) => {
    setExpandedRepliesMap(prev => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const handleRateAi = async (feedbackType) => {
    try {
      const token = getCookie('authToken');
      if (!token) {
        redirectToLogin('Please log in to rate responses');
        return;
      }
      setAiHelpful(prev => (prev === feedbackType ? null : feedbackType));
      const response = await fetch(`${API_BASE_URL}/api/posts/${selectedQuestionDetail._id}/ai-helpful`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ feedback: feedbackType })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        toast.success(feedbackType === 'up' ? 'Feedback saved: Helpful 👍' : 'Feedback saved: Unhelpful 👎');
      }
    } catch (err) {
      console.error('Error rating AI answer:', err);
    }
  };

  const displayQuestion = (selectedQuestionDetail.question || selectedQuestionDetail.title || '').trim();
  const rawContent = (selectedQuestionDetail.content || '').trim();
  const isSharePost = (selectedQuestionDetail?.postType === 'share') || (selectedQuestionDetail?.targetSegments?.postType === 'share');
  const isContentSameAsQuestion = Boolean(
    displayQuestion &&
    rawContent &&
    displayQuestion.toLowerCase().replace(/[^a-z0-9]/g, '') === rawContent.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  const showPostContent = rawContent && (!displayQuestion || !isContentSameAsQuestion);

  return (
    <div style={{ background: '#FFFFFF', borderRadius: '16px', border: '1px solid #E8EDF3', padding: '28px', textAlign: 'left' }}>
      {/* Pending Notice Banner */}
      {isPending && (
        <div style={{
          background: '#FFF8E6',
          borderLeft: '4px solid #F59E0B',
          padding: '12px 18px',
          borderRadius: '8px',
          marginBottom: '20px',
          color: '#8A5300',
          fontSize: '13px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap'
        }}>
          <div>
            <strong>⏳ Pending Admin Review:</strong> This question is waiting for administrator approval before being visible to everyone. You can edit your question details while it is pending.
          </div>
          {isOwnPost && onEditPost && (
            <button
              type="button"
              onClick={() => onEditPost(selectedQuestionDetail)}
              style={{
                background: '#FF4D00',
                border: 'none',
                color: '#FFFFFF',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                flexShrink: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Edit3 size={14} />
              <span>Edit Question</span>
            </button>
          )}
        </div>
      )}

      {/* Top Header Row: Question and AI Status Badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '16px' }}>
        <h2 style={{
          fontSize: '22px',
          fontWeight: '700',
          color: '#09122E',
          margin: 0,
          flex: 1,
          lineHeight: '1.35',
          whiteSpace: 'pre-line',
          wordBreak: 'break-word',
          overflowWrap: 'break-word'
        }}>
          {stripMarkdownText(displayQuestion) || stripMarkdownText(rawContent) || 'Untitled Question'}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
          {isPending && (
            <span style={{
              background: '#FFF3CD',
              border: '1px solid #FFEBAA',
              color: '#856404',
              fontSize: '12px',
              fontWeight: '700',
              padding: '6px 14px',
              borderRadius: '20px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              ⏳ Pending Approval
            </span>
          )}
          {isOwnPost && isPending && onEditPost && (
            <button
              type="button"
              onClick={() => onEditPost(selectedQuestionDetail)}
              style={{
                background: '#FFF0E6',
                border: '1px solid #FF4D00',
                color: '#FF4D00',
                fontSize: '12px',
                fontWeight: '700',
                padding: '6px 14px',
                borderRadius: '8px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Edit3 size={14} />
              <span>Edit</span>
            </button>
          )}
          {hasAiDetail ? (
            <div style={{
              background: '#EBF3FF',
              color: '#0066FF',
              fontSize: '12px',
              fontWeight: '600',
              padding: '6px 14px',
              borderRadius: '20px'
            }}>
              ✨ AI Answered
            </div>
          ) : !isSharePost && !isPending ? (
            <div style={{
              background: '#FFE8EC',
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

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#777E90', marginBottom: '16px' }}>
        <div
          onClick={(e) => {
            e.stopPropagation();
            const targetId = author._id || author.id || authorDetail.userId || (typeof selectedQuestionDetail.userId === 'string' ? selectedQuestionDetail.userId : null);
            if (onUserClick && targetId) {
              onUserClick(targetId);
            }
          }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
          title={`View ${authorName}'s profile`}
        >
          <img
            src={authorAvatar || defaultAvatar}
            alt={authorName}
            style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
            onError={(e) => { e.target.src = defaultAvatar; }}
          />
          <span>
            <strong
              style={{ color: '#09122E' }}
              onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
              onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
            >
              {authorName}
            </strong>
          </span>
        </div>
        <span>•</span>
        <span>{formatTimeAgo(selectedQuestionDetail.createdAt)}</span>
        {!isGuest && (
          <>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Eye size={14} color="#777E90" /> {viewsCount} views
            </span>
          </>
        )}
      </div>

      {/* Post Content - shown after the question */}
      {showPostContent && (
        <div style={{
          fontSize: '15px',
          fontWeight: '400',
          color: '#353945',
          lineHeight: '1.6',
          marginBottom: '20px',
          whiteSpace: 'pre-line',
          wordBreak: 'break-word',
          overflowWrap: 'break-word'
        }}>
          {renderFormattedPostText(rawContent)}
        </div>
      )}

      {(() => {
        const interests = selectedQuestionDetail.targetSegments?.interests || [];
        const industries = selectedQuestionDetail.targetSegments?.industries || [];
        const city = selectedQuestionDetail.targetSegments?.cityLocation || selectedQuestionDetail.authorCity?.name || '';
        const tags = [...interests, ...industries, city].filter(Boolean);
        if (tags.length === 0) return null;
        return (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
            {tags.map((tag, idx) => (
              <span key={idx} style={{
                background: idx === 0 ? '#FFF0E6' : '#FF4D00',
                color: idx === 0 ? '#FF4D00' : '#FFFFFF',
                fontSize: '12px',
                fontWeight: '600',
                padding: '4px 12px',
                borderRadius: '12px'
              }}>
                {tag}
              </span>
            ))}
          </div>
        );
      })()}

      <div style={{ display: 'flex', gap: '24px', borderTop: '1px solid #E8EDF3', paddingTop: '16px', fontSize: '14px', color: '#545A69' }}>
        <button
          type="button"
          onClick={(e) => {
            const token = getCookie('authToken');
            if (!token) {
              redirectToLogin('Please log in to react');
              return;
            }
            if (onLikePost) onLikePost(selectedQuestionDetail._id, e);
          }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: isLikedDetail ? '#0066FF' : '#545A69',
            fontWeight: '600'
          }}
        >
          <ThumbsUp size={18} color={isLikedDetail ? '#0066FF' : '#545A69'} /> {likesCount}
        </button>
        <button
          type="button"
          onClick={() => {
            const token = getCookie('authToken');
            if (!token) {
              redirectToLogin('Please log in to add an answer');
              return;
            }
            setShowAddForm(true);
          }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#545A69', fontWeight: '600' }}
        >
          <MessageSquare size={18} color="#545A69" /> {answersCount}
        </button>
        <button
          type="button"
          onClick={handleShareQuestion}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#545A69', fontWeight: '600' }}
        >
          <Share2 size={18} color="#545A69" /> Share
        </button>
        {(selectedQuestionDetail.postType === 'share' || selectedQuestionDetail.targetSegments?.postType === 'share') && selectedQuestionDetail.isApproved !== false && onResharePost && (
          <button
            type="button"
            onClick={(e) => onResharePost(selectedQuestionDetail, e)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#545A69', fontWeight: '600' }}
          >
            <Repeat2 size={18} color="#545A69" /> Reshare{selectedQuestionDetail.reshareCount > 0 ? ` (${selectedQuestionDetail.reshareCount})` : ''}
          </button>
        )}
      </div>

      {/* AI Answer Box */}
      {selectedQuestionDetail.targetSegments?.getAiResponses !== false && selectedQuestionDetail.aiAnswer?.content && (
        <div style={{
          background: '#F4F8FF',
          border: '1px solid #D6E4FF',
          borderRadius: '16px',
          padding: '24px',
          marginTop: '28px',
          marginBottom: '32px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={20} color="#0066FF" />
              <span style={{ fontSize: '18px', fontWeight: '800', color: '#0066FF' }}>AI Answer</span>
              <Info size={16} color="#777E90" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#545A69' }}>
              <span>Was this helpful?</span>
              <button
                type="button"
                onClick={() => handleRateAi('up')}
                style={{ background: aiHelpful === 'up' ? '#D6E4FF' : 'transparent', border: 'none', borderRadius: '4px', cursor: 'pointer', padding: '4px' }}
              >
                <ThumbsUp size={16} color={aiHelpful === 'up' ? '#0066FF' : '#545A69'} />
              </button>
              <button
                type="button"
                onClick={() => handleRateAi('down')}
                style={{ background: aiHelpful === 'down' ? '#D6E4FF' : 'transparent', border: 'none', borderRadius: '4px', cursor: 'pointer', padding: '4px' }}
              >
                <ThumbsDown size={16} color={aiHelpful === 'down' ? '#0066FF' : '#545A69'} />
              </button>
            </div>
          </div>
          <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#545A69' }}>
            Based on community knowledge and trusted sources
          </p>

          <div style={{ fontSize: '14px', color: '#09122E', lineHeight: '1.6', marginBottom: '16px' }}>
            {(() => {
              const aiText = selectedQuestionDetail.aiAnswer.content;
              const lines = aiText.split('\n').filter(l => l.trim().length > 0);
              const intro = lines[0] && !lines[0].match(/^\d+\./) ? lines[0] : '';
              const listItems = lines.filter(l => l.match(/^\d+\./));

              return (
                <>
                  {intro && <p style={{ marginTop: 0 }}>{renderFormattedPostText(intro)}</p>}
                  {listItems.length > 0 ? (
                    <ol style={{ paddingLeft: '20px', margin: '12px 0 0 0' }}>
                      {listItems.map((item, idx) => (
                        <li key={idx} style={{ marginBottom: '10px' }}>
                          {renderFormattedPostText(item.replace(/^\d+\.\s*/, ''))}
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p style={{ marginTop: 0, whiteSpace: 'pre-line' }}>{renderFormattedPostText(aiText)}</p>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Dynamic Community Answers Section */}
      <div ref={commentsSectionRef} id="community-answers-section" style={{ marginTop: '32px', scrollMarginTop: '90px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#09122E', margin: 0 }}>
            Community Answers ({answersCount})
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                const token = getCookie('authToken');
                if (!token) {
                  redirectToLogin('Please log in to add an answer');
                  return;
                }
                setShowAddForm(!showAddForm);
              }}
              style={{
                background: '#FF4D00',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>{showAddForm ? 'Cancel' : '+ Add Your Answer'}</span>
            </button>
          </div>
        </div>

        {/* Inline Answer Submission Form */}
        {showAddForm && (
          <form onSubmit={handleCommentSubmit} style={{ background: '#F8FAFC', padding: '20px', borderRadius: '12px', border: '1px solid #E8EDF3', marginBottom: '24px' }}>
            <textarea
              rows={4}
              value={newCommentText}
              onChange={(e) => setNewCommentText(e.target.value)}
              placeholder="Write your answer or recommendations here..."
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid #DDE2EE',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
                resize: 'vertical',
                marginBottom: '12px'
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                style={{ background: 'transparent', border: 'none', color: '#545A69', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPostingComment}
                style={{
                  background: '#FF4D00',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 20px',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: isPostingComment ? 'not-allowed' : 'pointer',
                  opacity: isPostingComment ? 0.7 : 1
                }}
              >
                {isPostingComment ? 'Submitting...' : 'Post Answer'}
              </button>
            </div>
          </form>
        )}

        {/* Dynamic Community Answer Items */}
        {commentsList.length === 0 ? (
          <div style={{
            padding: '36px 20px',
            textAlign: 'center',
            color: '#777E90',
            border: '1px dashed #E8EDF3',
            borderRadius: '12px',
            fontSize: '14px'
          }}>
            No community answers yet. Be the first to share an answer!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {commentsList.map((comment, idx) => {
              const commentUser = comment.userId || {};
              const commentUserDetail = commentUser.userDetailId || {};
              const cRawName = commentUserDetail.isBusinessProfile
                ? (commentUserDetail.businessName || 'Business User')
                : (commentUserDetail.fullName || 'Community Member');
              const cName = cleanStr(cRawName, 'Community Member');
              const cAvatar = commentUserDetail.isBusinessProfile
                ? resolveImageUrl(commentUserDetail.businessLogo)
                : resolveImageUrl(commentUserDetail.profileImage);
              const cDefaultAvatar = getAvatar(commentUserDetail.gender, commentUserDetail.dateOfBirth);

              const cleanPosition = cleanStr(commentUserDetail.position);
              const cleanCompany = cleanStr(commentUserDetail.company);
              const cleanIndustry = cleanStr(commentUserDetail.industry);
              const cSubtitle = cleanPosition || cleanCompany || cleanIndustry || 'Community Member';

              const userBadge = commentUserDetail.isBusinessProfile
                ? 'Business Owner'
                : (cleanPosition ? '🏆 Top Contributor' : 'Verified Member');

              const isCommentLiked = Array.isArray(comment.likes) && comment.likes.some(id => {
                const idStr = typeof id === 'object' ? id._id : id;
                return String(idStr) === String(currentUserId);
              });
              const commentLikesCount = Array.isArray(comment.likes) ? comment.likes.length : (comment.likesCount || 0);
              const repliesList = comment.replies || [];
              const repliesCount = repliesList.length;
              const isReplying = activeReplyId === (comment._id || idx);
              const isExpanded = expandedRepliesMap[comment._id || idx];

              return (
                <div key={comment._id || idx} style={{
                  background: '#FFFFFF',
                  border: '1px solid #E8EDF3',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'left'
                }}>
                  {/* Answer Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        const cUserId = comment.userId?._id || comment.userId?.id || (typeof comment.userId === 'string' ? comment.userId : null);
                        if (onUserClick && cUserId) {
                          onUserClick(cUserId);
                        }
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
                      title={`View ${cName}'s profile`}
                    >
                      <img
                        src={cAvatar || cDefaultAvatar}
                        alt={cName}
                        style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }}
                        onError={(e) => { e.target.src = cDefaultAvatar; }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{ fontSize: '15px', fontWeight: '700', color: '#09122E' }}
                            onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                            onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                          >
                            {cName}
                          </span>
                          <span style={{
                            background: '#FFF0E6',
                            color: '#FF4D00',
                            fontSize: '11px',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: '10px'
                          }}>
                            {userBadge}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#777E90', marginTop: '2px' }}>
                          {cSubtitle}
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: '12px', color: '#777E90' }}>
                      {formatTimeAgo(comment.createdAt)}
                    </div>
                  </div>

                  {/* Answer Text */}
                  <div style={{ fontSize: '14px', color: '#353945', lineHeight: '1.6', whiteSpace: 'pre-line', marginBottom: '16px' }}>
                    {comment.text || comment.content}
                  </div>

                  {/* Answer Footer Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #F0F4FA', paddingTop: '12px', fontSize: '13px', color: '#545A69' }}>
                    <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => handleLikeComment(comment._id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: isCommentLiked ? '#0066FF' : '#545A69',
                          fontWeight: '600'
                        }}
                      >
                        <ThumbsUp size={16} color={isCommentLiked ? '#0066FF' : '#545A69'} /> {commentLikesCount}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const token = getCookie('authToken');
                          if (!token) {
                            redirectToLogin('Please log in to reply');
                            return;
                          }
                          setActiveReplyId(isReplying ? null : (comment._id || idx));
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: '#545A69',
                          fontWeight: '600'
                        }}
                      >
                        <MessageSquare size={16} color="#545A69" /> Reply
                      </button>

                    </div>

                    {repliesCount > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleRepliesExpand(comment._id || idx)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: '#0066FF',
                          fontWeight: '700',
                          fontSize: '13px'
                        }}
                      >
                        <span>{isExpanded ? 'Hide replies' : `View ${repliesCount} ${repliesCount === 1 ? 'reply' : 'replies'}`}</span>
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>

                  {/* Inline Reply Input Box */}
                  {isReplying && (
                    <form
                      onSubmit={(e) => handleReplySubmit(comment._id, e)}
                      style={{ marginTop: '16px', background: '#F8FAFC', padding: '14px', borderRadius: '10px', border: '1px solid #E8EDF3' }}
                    >
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input
                          type="text"
                          value={replyTextMap[comment._id] || ''}
                          onChange={(e) => setReplyTextMap({ ...replyTextMap, [comment._id]: e.target.value })}
                          placeholder="Write a reply..."
                          style={{
                            flex: 1,
                            padding: '10px 14px',
                            borderRadius: '8px',
                            border: '1px solid #DDE2EE',
                            fontSize: '13px',
                            outline: 'none'
                          }}
                        />
                        <button
                          type="submit"
                          disabled={loadingCommentAction[comment._id]}
                          style={{
                            background: '#FF4D00',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '10px 16px',
                            fontSize: '13px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <Send size={14} /> Send
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Nested Replies Drawer */}
                  {isExpanded && repliesCount > 0 && (
                    <div style={{
                      marginTop: '16px',
                      paddingLeft: '20px',
                      borderLeft: '2px solid #E8EDF3',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px'
                    }}>
                      {repliesList.map((reply, rIdx) => {
                        const rUser = reply.userId || {};
                        const rUserDetail = rUser.userDetailId || {};
                        const rName = rUserDetail.isBusinessProfile
                          ? (rUserDetail.businessName || 'Business User')
                          : (rUserDetail.fullName || 'Community Member');
                        const rAvatar = rUserDetail.isBusinessProfile
                          ? resolveImageUrl(rUserDetail.businessLogo)
                          : resolveImageUrl(rUserDetail.profileImage);
                        const rDefaultAvatar = getAvatar(rUserDetail.gender, rUserDetail.dateOfBirth);

                        return (
                          <div key={reply._id || rIdx} style={{
                            background: '#F8FAFC',
                            borderRadius: '10px',
                            padding: '12px 16px'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <img
                                  src={rAvatar || rDefaultAvatar}
                                  alt={rName}
                                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
                                  onError={(e) => { e.target.src = rDefaultAvatar; }}
                                />
                                <span style={{ fontSize: '13px', fontWeight: '700', color: '#09122E' }}>
                                  {rName}
                                </span>
                              </div>
                              <span style={{ fontSize: '11px', color: '#777E90' }}>
                                {formatTimeAgo(reply.createdAt)}
                              </span>
                            </div>
                            <div style={{ fontSize: '13px', color: '#353945', lineHeight: '1.5' }}>
                              {reply.text}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionDetailView;
