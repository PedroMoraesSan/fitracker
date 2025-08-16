import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../App';
import { Calendar, Clock, Target, TrendingUp, Plus } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [trainingPlans, setTrainingPlans] = useState([]);
  const [todaySession, setTodaySession] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [plansResponse, analyticsResponse] = await Promise.all([
        axios.get(`${API_BASE}/api/training-plans`),
        axios.get(`${API_BASE}/api/analytics/progress`)
      ]);

      setTrainingPlans(plansResponse.data);
      setAnalytics(analyticsResponse.data);

      // Create today's workout session for the first plan if exists
      if (plansResponse.data.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        try {
          const sessionResponse = await axios.post(`${API_BASE}/api/workout-sessions?training_plan_id=${plansResponse.data[0].id}&workout_date=${today}`);
          setTodaySession(sessionResponse.data);
        } catch (error) {
          console.error('Error creating today\'s session:', error);
        }
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-32 rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="skeleton h-24 rounded-lg"></div>
          <div className="skeleton h-24 rounded-lg"></div>
          <div className="skeleton h-24 rounded-lg"></div>
        </div>
        <div className="skeleton h-64 rounded-lg"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Welcome Section */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome back, {user?.name}! 💪
            </h1>
            <p className="text-gray-600">
              Ready to crush your fitness goals today?
            </p>
          </div>
          <div className="hidden md:block">
            <div className="streak-indicator">
              🔥 {analytics?.current_streak || 0} day streak
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="stat-card">
            <div className="stat-value">{analytics.current_streak}</div>
            <div className="stat-label">Day Streak</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{analytics.completed_workouts}</div>
            <div className="stat-label">Completed Workouts</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{Math.round(analytics.completion_rate)}%</div>
            <div className="stat-label">Completion Rate</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{analytics.last_30_days_sessions}</div>
            <div className="stat-label">This Month</div>
          </div>
        </div>
      )}

      {/* Today's Workout */}
      {todaySession && trainingPlans.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-blue-600" />
              Today's Workout
            </h2>
            <div className="text-sm text-gray-600">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 mb-4">
            <h3 className="font-semibold text-gray-900 mb-2">
              {trainingPlans[0]?.name || 'Training Plan'}
            </h3>
            <p className="text-gray-600 text-sm mb-3">
              {trainingPlans[0]?.description || 'No description available'}
            </p>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center text-sm text-gray-600">
                <Clock className="h-4 w-4 mr-1" />
                {trainingPlans[0]?.exercises?.length || 0} exercises
              </div>
              
              <div className="flex items-center">
                <div className="progress-bar w-32 mr-3">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${todaySession.completion_percentage}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {Math.round(todaySession.completion_percentage)}%
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <Link
              to={`/training/${trainingPlans[0]?.id}`}
              className="btn-primary flex items-center"
            >
              <Target className="h-4 w-4 mr-2" />
              Start Workout
            </Link>
            
            <Link
              to="/analytics"
              className="btn-secondary flex items-center"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              View Progress
            </Link>
          </div>
        </div>
      )}

      {/* Training Plans */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Your Training Plans</h2>
        </div>

        {trainingPlans.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Training Plans Yet</h3>
            <p className="text-gray-600 mb-4">
              Your coach hasn't assigned any training plans yet. Contact your coach to get started!
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-800 text-sm">
                📧 Once your coach creates a training plan for you, it will appear here automatically.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            {trainingPlans.map((plan) => (
              <div key={plan.id} className="card-compact hover:shadow-lg transition-all">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {plan.name}
                    </h3>
                    <p className="text-gray-600 text-sm mb-2">
                      {plan.description}
                    </p>
                    <div className="flex items-center text-sm text-gray-500">
                      <Target className="h-4 w-4 mr-1" />
                      {plan.exercises?.length || 0} exercises
                      <span className="mx-2">•</span>
                      <Calendar className="h-4 w-4 mr-1" />
                      {plan.scheduled_days?.join(', ') || 'No schedule'}
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Link
                      to={`/training/${plan.id}`}
                      className="btn-primary"
                    >
                      View Plan
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Tips */}
      <div className="card bg-gradient-to-r from-green-50 to-teal-50 border-green-200">
        <h3 className="font-semibold text-green-900 mb-3">💡 Quick Tips</h3>
        <div className="grid md:grid-cols-2 gap-4 text-sm text-green-800">
          <div className="flex items-start">
            <span className="mr-2">✨</span>
            <span>Complete workouts consistently to build a strong streak</span>
          </div>
          <div className="flex items-start">
            <span className="mr-2">🎯</span>
            <span>Focus on proper form over speed</span>
          </div>
          <div className="flex items-start">
            <span className="mr-2">💧</span>
            <span>Stay hydrated throughout your workout</span>
          </div>
          <div className="flex items-start">
            <span className="mr-2">😴</span>
            <span>Get adequate rest between workout sessions</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;