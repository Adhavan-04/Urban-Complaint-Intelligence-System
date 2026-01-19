import { useQuery } from 'react-query';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  Users,
  FileText
} from 'lucide-react';
import { adminAPI } from '../services/api';
import useAuthStore from '../store/authStore';

export default function Dashboard() {
  const { user } = useAuthStore();
  
  const { data: stats, isLoading } = useQuery('dashboardStats', () => 
    adminAPI.getStats().then(res => res.data.data)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Complaints',
      value: stats?.overview?.totalComplaints || 0,
      icon: FileText,
      color: 'bg-blue-500',
      change: '+12%'
    },
    {
      title: 'Pending',
      value: stats?.overview?.pendingComplaints || 0,
      icon: Clock,
      color: 'bg-yellow-500',
      change: '+5%'
    },
    {
      title: 'Resolved',
      value: stats?.overview?.resolvedComplaints || 0,
      icon: CheckCircle,
      color: 'bg-green-500',
      change: '+23%'
    },
    {
      title: 'Critical',
      value: stats?.topPriority?.filter(c => c.severity === 'critical').length || 0,
      icon: AlertTriangle,
      color: 'bg-red-500',
      change: '-8%'
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-gray-600 mt-1">
          Here's what's happening with your complaints today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">
                  {stat.value}
                </p>
                <p className={`text-sm mt-2 ${
                  stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stat.change} from last week
                </p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Priority Complaints */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Top Priority Complaints
          </h2>
          <div className="space-y-3">
            {stats?.topPriority?.slice(0, 5).map((complaint) => (
              <div
                key={complaint._id}
                className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{complaint.title}</h3>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                      {complaint.description}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={`badge badge-${complaint.severity}`}>
                        {complaint.severity}
                      </span>
                      <span className="text-xs text-gray-500">
                        Priority: {complaint.priority?.score}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Distribution */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Complaints by Category</h2>
          <div className="space-y-3">
            {stats?.distribution?.byCategory?.map((cat) => (
              <div key={cat._id} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium capitalize">{cat._id}</span>
                  <span className="text-sm text-gray-600">{cat.count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary-600 h-2 rounded-full"
                    style={{
                      width: `${(cat.count / stats?.overview?.totalComplaints) * 100}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Department Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">Department</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Assigned</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Resolved</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">Success Rate</th>
              </tr>
            </thead>
            <tbody>
              {stats?.departmentPerformance?.map((dept) => (
                <tr key={dept._id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <span className="font-medium capitalize">{dept.department}</span>
                  </td>
                  <td className="py-3 px-4">{dept.totalAssigned}</td>
                  <td className="py-3 px-4">{dept.complaintsResolved}</td>
                  <td className="py-3 px-4">
                    <span className="text-green-600 font-medium">
                      {dept.totalAssigned > 0
                        ? Math.round((dept.complaintsResolved / dept.totalAssigned) * 100)
                        : 0}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
