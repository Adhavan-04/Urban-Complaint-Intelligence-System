import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import toast from 'react-hot-toast';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  TrendingUp, 
  User,
  MessageSquare,
  ThumbsUp,
  Clock
} from 'lucide-react';
import { complaintAPI } from '../services/api';
import { format } from 'date-fns';
import useAuthStore from '../store/authStore';

export default function ComplaintDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [comment, setComment] = useState('');
  const [statusUpdate, setStatusUpdate] = useState({ status: '', note: '' });

  const { data, isLoading } = useQuery(
    ['complaint', id],
    () => complaintAPI.getById(id).then(res => res.data.data)
  );

  const upvoteMutation = useMutation(
    () => complaintAPI.upvote(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['complaint', id]);
        toast.success('Upvote updated!');
      },
    }
  );

  const commentMutation = useMutation(
    (text) => complaintAPI.addComment(id, { text }),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['complaint', id]);
        setComment('');
        toast.success('Comment added!');
      },
    }
  );

  const statusMutation = useMutation(
    (data) => complaintAPI.updateStatus(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(['complaint', id]);
        setStatusUpdate({ status: '', note: '' });
        toast.success('Status updated!');
      },
    }
  );

  const handleUpvote = () => {
    upvoteMutation.mutate();
  };

  const handleComment = (e) => {
    e.preventDefault();
    if (comment.trim()) {
      commentMutation.mutate(comment);
    }
  };

  const handleStatusUpdate = (e) => {
    e.preventDefault();
    if (statusUpdate.status) {
      statusMutation.mutate(statusUpdate);
    }
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'bg-red-100 text-red-800 border-red-300',
      high: 'bg-orange-100 text-orange-800 border-orange-300',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      low: 'bg-green-100 text-green-800 border-green-300',
    };
    return colors[severity] || colors.medium;
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-gray-100 text-gray-800',
      verified: 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-purple-100 text-purple-800',
      resolved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
    };
    return colors[status] || colors.pending;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const complaint = data;
  const isUpvoted = complaint?.upvotes?.some(u => u._id === user?._id || u === user?._id);
  const canUpdateStatus = user?.role === 'admin' || user?.role === 'department';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/complaints')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900">{complaint.title}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={`badge ${getSeverityColor(complaint.severity)} border`}>
              {complaint.severity}
            </span>
            <span className={`badge ${getStatusColor(complaint.status)}`}>
              {complaint.status}
            </span>
            <span className="text-sm text-gray-600">
              Priority: {complaint.priority?.score || 0}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4">Description</h2>
            <p className="text-gray-700 whitespace-pre-wrap">{complaint.description}</p>
            
            {/* AI Prediction */}
            {complaint.aiPrediction && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">🤖 AI Analysis</h3>
                <div className="space-y-2 text-sm">
                  <p>
                    <span className="text-blue-700">Predicted Severity:</span>{' '}
                    <span className="font-medium capitalize">{complaint.aiPrediction.severity}</span>
                  </p>
                  <p>
                    <span className="text-blue-700">Confidence:</span>{' '}
                    <span className="font-medium">{(complaint.aiPrediction.confidence * 100).toFixed(0)}%</span>
                  </p>
                  {complaint.aiPrediction.keywords?.length > 0 && (
                    <p>
                      <span className="text-blue-700">Keywords:</span>{' '}
                      <span className="font-medium">{complaint.aiPrediction.keywords.join(', ')}</span>
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Status Update (Admin/Department only) */}
          {canUpdateStatus && (
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Update Status</h2>
              <form onSubmit={handleStatusUpdate} className="space-y-4">
                <div>
                  <select
                    value={statusUpdate.status}
                    onChange={(e) => setStatusUpdate({ ...statusUpdate, status: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Select new status</option>
                    <option value="verified">Verified</option>
                    <option value="in-progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <textarea
                    value={statusUpdate.note}
                    onChange={(e) => setStatusUpdate({ ...statusUpdate, note: e.target.value })}
                    className="input"
                    rows={3}
                    placeholder="Add a note about this update..."
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Update Status
                </button>
              </form>
            </div>
          )}

          {/* Comments */}
          <div className="card">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Comments ({complaint.comments?.length || 0})
            </h2>

            {/* Add Comment */}
            <form onSubmit={handleComment} className="mb-6">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="input"
                rows={3}
                placeholder="Add a comment..."
              />
              <button
                type="submit"
                disabled={!comment.trim() || commentMutation.isLoading}
                className="btn btn-primary mt-2"
              >
                Post Comment
              </button>
            </form>

            {/* Comments List */}
            <div className="space-y-4">
              {complaint.comments?.map((c, idx) => (
                <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary-700">
                        {c.user?.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{c.user?.name}</p>
                      <p className="text-xs text-gray-500">
                        {format(new Date(c.createdAt), 'MMM dd, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  <p className="text-gray-700">{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Actions */}
          <div className="card">
            <button
              onClick={handleUpvote}
              disabled={upvoteMutation.isLoading}
              className={`w-full btn ${isUpvoted ? 'btn-primary' : 'btn-secondary'} flex items-center justify-center gap-2`}
            >
              <ThumbsUp className="w-5 h-5" />
              {isUpvoted ? 'Upvoted' : 'Upvote'} ({complaint.upvotes?.length || 0})
            </button>
          </div>

          {/* Details */}
          <div className="card space-y-4">
            <h3 className="font-semibold text-gray-900">Details</h3>
            
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-600">Location</p>
                  <p className="font-medium">{complaint.location?.address}</p>
                  <p className="text-gray-500">{complaint.location?.ward}, {complaint.location?.district}</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-600">Submitted</p>
                  <p className="font-medium">{format(new Date(complaint.createdAt), 'MMM dd, yyyy HH:mm')}</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-600">Submitted By</p>
                  <p className="font-medium">{complaint.submittedBy?.name}</p>
                </div>
              </div>

              {complaint.assignedTo && (
                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-gray-600">Assigned To</p>
                    <p className="font-medium">{complaint.assignedTo?.name}</p>
                    <p className="text-gray-500 capitalize">{complaint.assignedTo?.department}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2">
                <TrendingUp className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-600">Priority Score</p>
                  <p className="font-medium">{complaint.priority?.score || 0}/100</p>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Timeline
            </h3>
            <div className="space-y-3">
              {complaint.timeline?.map((event, idx) => (
                <div key={idx} className="flex gap-3">
                  <div className="w-2 h-2 bg-primary-600 rounded-full mt-2" />
                  <div className="flex-1">
                    <p className="font-medium text-sm capitalize">{event.status}</p>
                    <p className="text-xs text-gray-600">{event.note}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {format(new Date(event.timestamp), 'MMM dd, HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
