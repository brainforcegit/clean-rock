'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { MessageSquare, Send, User } from 'lucide-react';
import { BeforeAfter } from '@/app/(protected-views)/interior/components/BeforeAfter';

interface Comment {
  id: string;
  author: string;
  content: string;
  timestamp: string;
}

interface SharedDesign {
  id: string;
  originalImage: string;
  generatedImage: string;
  style: string;
  comments: Comment[];
}

export default async function SharePage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  
  return <SharePageClient shareId={shareId} />;
}

function SharePageClient({ shareId }: { shareId: string }) {
  const [design, setDesign] = useState<SharedDesign | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [showCommentForm, setShowCommentForm] = useState(false);

  useEffect(() => {
    // Try to get data from localStorage first (demo purposes)
    const shareData = localStorage.getItem(`share_${shareId}`);
    if (shareData) {
      try {
        const parsed = JSON.parse(shareData);
        
        // Validate the parsed data structure
        if (parsed && typeof parsed === 'object') {
          setDesign({
            id: shareId,
            originalImage: typeof parsed.originalImage === 'string' 
              ? parsed.originalImage 
              : 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc',
            generatedImage: typeof parsed.generatedImage === 'string' 
              ? parsed.generatedImage 
              : 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6',
            style: typeof parsed.style === 'string' 
              ? parsed.style 
              : 'Modern Minimalist',
            comments: []
          });
          return;
        }
      } catch (error) {
        console.error('Failed to parse share data:', error);
        // Fall through to fallback data
      }
    }
    
    // Fallback mock data
    setDesign({
      id: shareId,
      originalImage: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc',
      generatedImage: 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6',
      style: 'Modern Minimalist',
      comments: []
    });
  }, [shareId]);

  const handleAddComment = () => {
    if (!newComment.trim() || !authorName.trim()) return;

    const comment: Comment = {
      id: Date.now().toString(),
      author: authorName,
      content: newComment,
      timestamp: new Date().toLocaleString()
    };

    setComments([...comments, comment]);
    setNewComment('');
    setShowCommentForm(false);
  };

  if (!design) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Interior Design Concept</h1>
          <p className="text-gray-600">Review and provide feedback</p>
        </div>

        {/* Design Preview */}
        <Card className="p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Design Style: {design.style}</h2>
          <BeforeAfter
            beforeImage={design.originalImage}
            afterImage={design.generatedImage}
          />
        </Card>

        {/* Comments Section */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Feedback ({comments.length})
            </h2>
            {!showCommentForm && (
              <Button onClick={() => setShowCommentForm(true)}>
                Add Feedback
              </Button>
            )}
          </div>

          {/* Comment Form */}
          {showCommentForm && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Your Name</label>
                  <Input
                    placeholder="Enter your name"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="max-w-xs"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Your Feedback</label>
                  <Textarea
                    placeholder="Share your thoughts..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || !authorName.trim()}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Submit
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCommentForm(false);
                      setNewComment('');
                      setAuthorName('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Comments List */}
          <div className="space-y-4">
            {comments.length === 0 && !showCommentForm && (
              <p className="text-center text-gray-500 py-8">
                Share your thoughts first!
              </p>
            )}
            {comments.map((comment) => (
              <div key={comment.id} className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                    <User className="h-5 w-5 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{comment.author}</span>
                      <span className="text-sm text-gray-500">{comment.timestamp}</span>
                    </div>
                    <p className="text-gray-700">{comment.content}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}