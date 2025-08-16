import React, { useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../App';
import { User, Edit2, Save, X } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Profile = () => {
  const { user, fetchProfile } = useContext(AuthContext);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    age: user?.age || '',
    weight: user?.weight || '',
    height: user?.height || '',
    goals: user?.goals || ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');

    try {
      await axios.put(`${API_BASE}/api/user/profile`, formData);
      await fetchProfile();
      setEditing(false);
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Error updating profile. Please try again.');
      console.error('Error updating profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      age: user?.age || '',
      weight: user?.weight || '',
      height: user?.height || '',
      goals: user?.goals || ''
    });
    setEditing(false);
    setMessage('');
  };

  const calculateBMI = () => {
    if (user?.weight && user?.height) {
      const heightInMeters = user.height / 100;
      const bmi = user.weight / (heightInMeters * heightInMeters);
      return bmi.toFixed(1);
    }
    return null;
  };

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return { category: 'Underweight', color: 'text-blue-600' };
    if (bmi < 25) return { category: 'Normal', color: 'text-green-600' };
    if (bmi < 30) return { category: 'Overweight', color: 'text-orange-600' };
    return { category: 'Obese', color: 'text-red-600' };
  };

  const bmi = calculateBMI();
  const bmiInfo = bmi ? getBMICategory(parseFloat(bmi)) : null;

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mr-4">
              <User className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
              <p className="text-gray-600">Manage your personal information and fitness details</p>
            </div>
          </div>
          
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="btn-primary flex items-center"
            >
              <Edit2 className="h-4 w-4 mr-2" />
              Edit Profile
            </button>
          )}
        </div>

        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${
            message.includes('Error') 
              ? 'bg-red-50 text-red-600 border border-red-200' 
              : 'bg-green-50 text-green-600 border border-green-200'
          }`}>
            {message}
          </div>
        )}
      </div>

      {/* Profile Information */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Personal Information</h2>
        
        <div className="space-y-6">
          {/* Email (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <div className="form-input bg-gray-50 text-gray-600 cursor-not-allowed">
              {user?.email}
            </div>
            <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            {editing ? (
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="form-input"
                required
              />
            ) : (
              <div className="form-input bg-gray-50">
                {user?.name || 'Not specified'}
              </div>
            )}
          </div>

          {/* Physical Stats */}
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Age (years)
              </label>
              {editing ? (
                <input
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                  className="form-input"
                  min="1"
                  max="120"
                />
              ) : (
                <div className="form-input bg-gray-50">
                  {user?.age || 'Not specified'}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Weight (kg)
              </label>
              {editing ? (
                <input
                  type="number"
                  name="weight"
                  value={formData.weight}
                  onChange={handleInputChange}
                  className="form-input"
                  min="1"
                  step="0.1"
                />
              ) : (
                <div className="form-input bg-gray-50">
                  {user?.weight ? `${user.weight} kg` : 'Not specified'}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Height (cm)
              </label>
              {editing ? (
                <input
                  type="number"
                  name="height"
                  value={formData.height}
                  onChange={handleInputChange}
                  className="form-input"
                  min="1"
                  max="300"
                />
              ) : (
                <div className="form-input bg-gray-50">
                  {user?.height ? `${user.height} cm` : 'Not specified'}
                </div>
              )}
            </div>
          </div>

          {/* BMI Display */}
          {bmi && !editing && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4">
              <h3 className="font-semibold text-blue-900 mb-2">Body Mass Index (BMI)</h3>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-2xl font-bold text-blue-700">{bmi}</span>
                  <span className={`ml-2 font-medium ${bmiInfo.color}`}>
                    {bmiInfo.category}
                  </span>
                </div>
                <div className="text-sm text-blue-800">
                  BMI = Weight (kg) / Height² (m²)
                </div>
              </div>
            </div>
          )}

          {/* Goals */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fitness Goals
            </label>
            {editing ? (
              <textarea
                name="goals"
                value={formData.goals}
                onChange={handleInputChange}
                className="form-input resize-none h-24"
                placeholder="Describe your fitness goals, preferences, or any special requirements..."
              />
            ) : (
              <div className="form-input bg-gray-50 min-h-[60px]">
                {user?.goals || 'No goals specified'}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {editing && (
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={handleCancel}
                className="btn-secondary flex items-center"
                disabled={loading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="btn-primary flex items-center"
                disabled={loading || !formData.name}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Account Stats */}
      <div className="card bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
        <h3 className="font-semibold text-purple-900 mb-4">Account Information</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <span className="text-purple-700 font-medium">Member Since:</span>
            <div className="text-purple-800 mt-1">
              {user?.created_at 
                ? new Date(user.created_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })
                : 'Unknown'
              }
            </div>
          </div>
          <div>
            <span className="text-purple-700 font-medium">Account Type:</span>
            <div className="text-purple-800 mt-1">Training Client</div>
          </div>
        </div>
      </div>

      {/* Tips */}
      <div className="card bg-gradient-to-r from-green-50 to-teal-50 border-green-200">
        <h3 className="font-semibold text-green-900 mb-3">💡 Profile Tips</h3>
        <div className="space-y-2 text-sm text-green-800">
          <div className="flex items-start">
            <span className="mr-2">✨</span>
            <span>Keep your weight and height updated for accurate BMI calculations</span>
          </div>
          <div className="flex items-start">
            <span className="mr-2">🎯</span>
            <span>Clear fitness goals help your coach create better training plans</span>
          </div>
          <div className="flex items-start">
            <span className="mr-2">📊</span>
            <span>Your profile data helps track progress more effectively</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;