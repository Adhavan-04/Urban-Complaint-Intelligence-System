import { useQuery } from 'react-query';
import { User, Mail, Phone, MapPin, Shield, Award } from 'lucide-react';
import { authAPI } from '../services/api';
import useAuthStore from '../store/authStore';

export default function Profile() {
  const { user } = useAuthStore();

  const { data: profile, isLoading } = useQuery(
    'userProfile',
    () => authAPI.getProfile().then(res => res.data)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const getRoleBadge = (role) => {
    const badges = {
      admin: { color: 'bg-purple-100 text-purple-800', label: 'Administrator' },
      department: { color: 'bg-blue-100 text-blue-800', label: 'Department Official' },
      citizen: { color: 'bg-green-100 text-green-800', label: 'Citizen' },
    };
    return badges[role] || badges.citizen;
  };

  const roleBadge = getRoleBadge(user?.role);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="card text-center">
            <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl font-bold text-primary-700">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">{profile?.name}</h2>
            <p className="text-gray-600 mt-1">{profile?.email}</p>
            
            <div className="mt-4">
              <span className={`badge ${roleBadge.color}`}>
                {roleBadge.label}
              </span>
            </div>

            {user?.role === 'department' && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800 font-medium capitalize">
                  {user.department?.replace('-', ' ')} Department
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Contact Information</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <Mail className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-medium">{profile?.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                  <Phone className="w-5 h-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Phone</p>
                  <p className="font-medium">{profile?.phone || 'Not provided'}</p>
                </div>
              </div>

              {profile?.address?.street && (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Address</p>
                    <p className="font-medium">
                      {profile.address.street}, {profile.address.city}
                    </p>
                    <p className="text-sm text-gray-500">
                      {profile.address.state} - {profile.address.pincode}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Statistics */}
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Statistics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-primary-50 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-5 h-5 text-primary-600" />
                  <p className="text-sm text-primary-700">Complaints Submitted</p>
                </div>
                <p className="text-3xl font-bold text-primary-700">
                  {profile?.complaintsSubmitted?.length || 0}
                </p>
              </div>

              {user?.role === 'department' && (
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-5 h-5 text-green-600" />
                    <p className="text-sm text-green-700">Resolved</p>
                  </div>
                  <p className="text-3xl font-bold text-green-700">
                    {profile?.complaintsResolved || 0}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Account Information */}
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Account Information</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Account Status</span>
                <span className="font-medium text-green-600">
                  {profile?.isVerified ? '✓ Verified' : 'Pending Verification'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Member Since</span>
                <span className="font-medium">
                  {new Date(profile?.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Role</span>
                <span className="font-medium capitalize">{profile?.role}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
