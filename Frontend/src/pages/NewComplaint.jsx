import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from 'react-query';
import toast from 'react-hot-toast';
import { ArrowLeft, Send, AlertCircle, MapPin } from 'lucide-react';
import { complaintAPI } from '../services/api';

export default function NewComplaint() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors } } = useForm();

  const createComplaintMutation = useMutation(
    (data) => complaintAPI.create(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('complaints');
        toast.success('Complaint submitted successfully!');
        navigate('/complaints');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to submit complaint');
      },
    }
  );

  const onSubmit = (data) => {
    const complaintData = {
      title: data.title,
      description: data.description,
      category: data.category,
      location: {
        address: data.address,
        ward: data.ward,
        district: data.district || 'Coimbatore',
        coordinates: {
          lat: 0,
          lng: 0
        }
      },
      images: []
    };

    createComplaintMutation.mutate(complaintData);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/complaints')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">New Complaint</h1>
          <p className="text-gray-600 mt-1">Submit a new complaint for your area</p>
        </div>
      </div>

      {/* Form */}
      <div className="card">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Complaint Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              {...register('title', {
                required: 'Title is required',
                minLength: {
                  value: 10,
                  message: 'Title must be at least 10 characters'
                }
              })}
              className="input"
              placeholder="Brief description of the issue"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Detailed Description <span className="text-red-500">*</span>
            </label>
            <textarea
              {...register('description', {
                required: 'Description is required',
                minLength: {
                  value: 20,
                  message: 'Description must be at least 20 characters'
                }
              })}
              rows={5}
              className="input"
              placeholder="Provide detailed information about the complaint..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              {...register('category', { required: 'Category is required' })}
              className="input"
            >
              <option value="">Select a category</option>
              <option value="infrastructure">Infrastructure (Roads, Buildings)</option>
              <option value="sanitation">Sanitation (Garbage, Drainage)</option>
              <option value="traffic">Traffic (Signals, Congestion)</option>
              <option value="pollution">Pollution (Air, Noise, Water)</option>
              <option value="utilities">Utilities (Water, Electricity)</option>
              <option value="safety">Safety (Crime, Hazards)</option>
              <option value="other">Other</option>
            </select>
            {errors.category && (
              <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                {errors.category.message}
              </p>
            )}
          </div>

          {/* Location Section */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Location Details
            </h3>

            <div className="space-y-4">
              {/* Address */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  {...register('address', { required: 'Address is required' })}
                  className="input"
                  placeholder="Street name, landmark, area"
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.address.message}
                  </p>
                )}
              </div>

              {/* Ward & District */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ward/Zone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    {...register('ward', { required: 'Ward is required' })}
                    className="input"
                    placeholder="e.g., Ward 42"
                  />
                  {errors.ward && (
                    <p className="mt-1 text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.ward.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    District
                  </label>
                  <input
                    type="text"
                    {...register('district')}
                    className="input"
                    placeholder="Coimbatore"
                    defaultValue="Coimbatore"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* AI Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              🤖 <strong>AI-Powered Analysis:</strong> Our system will automatically analyze 
              your complaint to predict severity level and assign priority score for faster resolution.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/complaints')}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createComplaintMutation.isLoading}
              className="btn btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {createComplaintMutation.isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Submit Complaint
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
