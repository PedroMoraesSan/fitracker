import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../App';
import { Calendar, TrendingUp, Target, Clock, Award, BarChart3 } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Analytics = () => {
  const { user } = useContext(AuthContext);
  const [analytics, setAnalytics] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [analyticsResponse, sessionsResponse] = await Promise.all([
        axios.get(`${API_BASE}/api/analytics/progress`),
        axios.get(`${API_BASE}/api/workout-sessions`)
      ]);

      setAnalytics(analyticsResponse.data);
      setSessions(sessionsResponse.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStreakEmoji = (streak) => {
    if (streak >= 30) return '🏆';
    if (streak >= 14) return '🔥';
    if (streak >= 7) return '⚡';
    if (streak >= 3) return '💪';
    return '🌱';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-32 rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton h-24 rounded-lg"></div>
          ))}
        </div>
        <div className="skeleton h-64 rounded-lg"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center">
              <BarChart3 className="h-8 w-8 mr-3 text-blue-600" />
              Your Progress Analytics
            </h1>
            <p className="text-gray-600">
              Track your fitness journey and celebrate your achievements
            </p>
          </div>
          <div className="text-6xl">
            {getStreakEmoji(analytics?.current_streak || 0)}
          </div>
        </div>
      </div>

      {/* Main Stats */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="stat-card bg-gradient-to-br from-orange-50 to-red-50">
            <div className="flex items-center justify-center mb-2">
              <Award className="h-6 w-6 text-orange-600" />
            </div>
            <div className="stat-value text-orange-600">{analytics.current_streak}</div>
            <div className="stat-label">Current Streak</div>
          </div>
          
          <div className="stat-card bg-gradient-to-br from-green-50 to-emerald-50">
            <div className="flex items-center justify-center mb-2">
              <Target className="h-6 w-6 text-green-600" />
            </div>
            <div className="stat-value text-green-600">{analytics.completed_workouts}</div>
            <div className="stat-label">Workouts Done</div>
          </div>
          
          <div className="stat-card bg-gradient-to-br from-blue-50 to-cyan-50">
            <div className="flex items-center justify-center mb-2">
              <TrendingUp className="h-6 w-6 text-blue-600" />
            </div>
            <div className="stat-value text-blue-600">{Math.round(analytics.completion_rate)}%</div>
            <div className="stat-label">Success Rate</div>
          </div>
          
          <div className="stat-card bg-gradient-to-br from-purple-50 to-indigo-50">
            <div className="flex items-center justify-center mb-2">
              <Calendar className="h-6 w-6 text-purple-600" />
            </div>
            <div className="stat-value text-purple-600">{analytics.last_30_days_sessions}</div>
            <div className="stat-label">This Month</div>
          </div>
        </div>
      )}

      {/* Progress Insights */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <TrendingUp className="h-5 w-5 mr-2 text-blue-600" />
          Progress Insights
        </h2>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-4">
              <h3 className="font-semibold text-green-900 mb-2">🎯 Consistency Level</h3>
              <div className="flex items-center mb-2">
                <div className="progress-bar flex-1 mr-3">
                  <div 
                    className="progress-fill bg-gradient-to-r from-green-500 to-emerald-500" 
                    style={{ width: `${analytics?.completion_rate || 0}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-green-700">
                  {Math.round(analytics?.completion_rate || 0)}%
                </span>
              </div>
              <p className="text-green-800 text-sm">
                {analytics?.completion_rate >= 80 
                  ? "Excellent consistency! Keep it up!" 
                  : analytics?.completion_rate >= 60 
                    ? "Good progress, aim for more consistency" 
                    : "Focus on building a routine"}
              </p>
            </div>

            <div className="bg-gradient-to-r from-orange-50 to-yellow-50 rounded-lg p-4">
              <h3 className="font-semibold text-orange-900 mb-2">🔥 Streak Performance</h3>
              <div className="text-2xl font-bold text-orange-700 mb-1">
                {analytics?.current_streak || 0} days
              </div>
              <p className="text-orange-800 text-sm">
                {analytics?.current_streak >= 7 
                  ? "Amazing streak! You're building strong habits" 
                  : "Start a streak by completing workouts daily"}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">📈 Monthly Overview</h3>
              <div className="text-2xl font-bold text-blue-700 mb-1">
                {analytics?.last_30_days_sessions || 0} sessions
              </div>
              <p className="text-blue-800 text-sm">
                {analytics?.last_30_days_sessions >= 20 
                  ? "Outstanding activity this month!" 
                  : analytics?.last_30_days_sessions >= 10 
                    ? "Great activity, keep pushing!" 
                    : "Let's increase activity this month"}
              </p>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4">
              <h3 className="font-semibold text-purple-900 mb-2">🎯 Next Goal</h3>
              <p className="text-purple-800 text-sm">
                {analytics?.current_streak < 7 
                  ? "Build a 7-day streak" 
                  : analytics?.current_streak < 14 
                    ? "Reach a 14-day streak" 
                    : analytics?.current_streak < 30 
                      ? "Aim for a 30-day streak" 
                      : "Maintain your amazing streak!"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Clock className="h-5 w-5 mr-2 text-blue-600" />
          Recent Activity
        </h2>

        {sessions.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No workout sessions yet. Start your first workout!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.slice(0, 10).map((session, index) => (
              <div
                key={session.id}
                className={`p-4 rounded-lg border transition-all hover:shadow-md ${
                  session.completion_percentage >= 100
                    ? 'bg-green-50 border-green-200'
                    : session.completion_percentage > 0
                      ? 'bg-yellow-50 border-yellow-200'
                      : 'bg-gray-50 border-gray-200'
                }`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className={`w-3 h-3 rounded-full mr-3 ${
                      session.completion_percentage >= 100
                        ? 'bg-green-500'
                        : session.completion_percentage > 0
                          ? 'bg-yellow-500'
                          : 'bg-gray-400'
                    }`}></div>
                    <div>
                      <div className="font-medium text-gray-900">
                        {formatDate(session.date)}
                      </div>
                      <div className="text-sm text-gray-600">
                        {session.duration_minutes ? `${session.duration_minutes} minutes` : 'Duration not recorded'}
                        {session.notes && ` • ${session.notes}`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-900">
                      {Math.round(session.completion_percentage)}%
                    </div>
                    <div className="text-sm text-gray-600">
                      {session.completion_percentage >= 100 
                        ? 'Completed' 
                        : session.completion_percentage > 0 
                          ? 'In Progress' 
                          : 'Not Started'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Motivational Section */}
      <div className="card bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            🌟 Keep Going, {user?.name}!
          </h3>
          <p className="text-blue-800 mb-4">
            Every workout brings you closer to your fitness goals. 
            {analytics?.current_streak > 0 
              ? ` You're on a ${analytics.current_streak}-day streak - that's incredible!`
              : " Start your streak today by completing a workout!"}
          </p>
          <div className="flex justify-center">
            <button
              onClick={() => window.location.href = '/'}
              className="btn-primary"
            >
              Start Today's Workout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;