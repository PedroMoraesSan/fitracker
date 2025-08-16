import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Clock, Target, Check, X, Info, Zap } from 'lucide-react';

const API_BASE = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const TrainingPlan = () => {
  const { planId } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [exercises, setExercises] = useState({});
  const [session, setSession] = useState(null);
  const [completedExercises, setCompletedExercises] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    fetchTrainingPlan();
    const interval = setInterval(() => {
      if (startTime) {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [planId, startTime]);

  const fetchTrainingPlan = async () => {
    try {
      const planResponse = await axios.get(`${API_BASE}/api/training-plans/${planId}`);
      setPlan(planResponse.data);

      // Fetch exercise details
      const exercisePromises = planResponse.data.exercises.map(async (planExercise) => {
        const exerciseResponse = await axios.get(`${API_BASE}/api/exercises/${planExercise.exercise_id}`);
        return [planExercise.exercise_id, exerciseResponse.data];
      });

      const exerciseResults = await Promise.all(exercisePromises);
      const exerciseMap = Object.fromEntries(exerciseResults);
      setExercises(exerciseMap);

      // Create or fetch today's session
      const today = new Date().toISOString().split('T')[0];
      const sessionResponse = await axios.post(`${API_BASE}/api/workout-sessions?training_plan_id=${planId}&workout_date=${today}`);
      setSession(sessionResponse.data);
      setCompletedExercises(new Set(sessionResponse.data.completed_exercises));
      
    } catch (error) {
      console.error('Error fetching training plan:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExerciseCompletion = async (exerciseId) => {
    if (!startTime) {
      setStartTime(Date.now());
    }

    const newCompleted = new Set(completedExercises);
    if (completedExercises.has(exerciseId)) {
      newCompleted.delete(exerciseId);
    } else {
      newCompleted.add(exerciseId);
    }
    setCompletedExercises(newCompleted);

    // Save immediately
    await saveProgress(Array.from(newCompleted));
  };

  const saveProgress = async (completedList = Array.from(completedExercises)) => {
    if (!session) return;

    setSaving(true);
    try {
      const exerciseCompletions = plan.exercises.map(planExercise => ({
        exercise_id: planExercise.exercise_id,
        completed: completedList.includes(planExercise.exercise_id)
      }));

      await axios.put(`${API_BASE}/api/workout-sessions/${session.id}`, {
        completed_exercises: exerciseCompletions,
        duration_minutes: Math.floor(duration / 60),
        notes: ''
      });
    } catch (error) {
      console.error('Error saving progress:', error);
    } finally {
      setSaving(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const completionPercentage = plan ? (completedExercises.size / plan.exercises.length) * 100 : 0;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-16 rounded-lg"></div>
        <div className="skeleton h-32 rounded-lg"></div>
        <div className="space-y-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton h-24 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="card text-center">
        <X className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Training Plan Not Found</h2>
        <p className="text-gray-600 mb-4">The requested training plan could not be found.</p>
        <button onClick={() => navigate('/')} className="btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate('/')}
            className="btn-secondary flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
          
          {startTime && (
            <div className="flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full">
              <Clock className="h-4 w-4 mr-2" />
              {formatTime(duration)}
            </div>
          )}
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h1>
        <p className="text-gray-600 mb-4">{plan.description}</p>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6 text-sm text-gray-600">
            <div className="flex items-center">
              <Target className="h-4 w-4 mr-1" />
              {plan.exercises.length} exercises
            </div>
            <div className="flex items-center">
              <Check className="h-4 w-4 mr-1" />
              {completedExercises.size} completed
            </div>
          </div>

          <div className="flex items-center">
            <div className="progress-bar w-32 mr-3">
              <div 
                className="progress-fill" 
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
            <span className="text-sm font-medium text-gray-700">
              {Math.round(completionPercentage)}%
            </span>
          </div>
        </div>

        {saving && (
          <div className="mt-3 text-sm text-blue-600 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            Saving progress...
          </div>
        )}
      </div>

      {/* Exercise List */}
      <div className="space-y-4">
        {plan.exercises.map((planExercise, index) => {
          const exercise = exercises[planExercise.exercise_id];
          const isCompleted = completedExercises.has(planExercise.exercise_id);
          
          if (!exercise) return null;

          return (
            <div
              key={planExercise.exercise_id}
              className={`exercise-item ${isCompleted ? 'completed' : ''} slide-up`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <button
                      onClick={() => toggleExerciseCompletion(planExercise.exercise_id)}
                      className={`custom-checkbox mr-3 ${isCompleted ? 'checked' : ''}`}
                    >
                      {isCompleted && <Check className="h-3 w-3 text-white" />}
                    </button>
                    
                    <h3 className={`font-semibold ${isCompleted ? 'text-green-700' : 'text-gray-900'}`}>
                      {exercise.name}
                    </h3>
                    
                    <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                      {exercise.category}
                    </span>
                  </div>

                  <div className="ml-8">
                    <div className="flex items-center space-x-6 mb-2 text-sm text-gray-600">
                      {planExercise.sets && (
                        <div className="flex items-center">
                          <Zap className="h-4 w-4 mr-1" />
                          {planExercise.sets} sets
                        </div>
                      )}
                      {planExercise.reps && (
                        <div>
                          <strong>Reps:</strong> {planExercise.reps}
                        </div>
                      )}
                      {planExercise.weight && (
                        <div>
                          <strong>Weight:</strong> {planExercise.weight}
                        </div>
                      )}
                      {planExercise.rest_time && (
                        <div>
                          <strong>Rest:</strong> {planExercise.rest_time}
                        </div>
                      )}
                    </div>

                    <p className="text-gray-600 text-sm mb-2">{exercise.description}</p>

                    {planExercise.notes && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
                        <div className="flex items-start">
                          <Info className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                          <div>
                            <strong>Coach Notes:</strong> {planExercise.notes}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Exercise Instructions */}
                    <details className="mt-2">
                      <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-700">
                        View Instructions
                      </summary>
                      <div className="mt-2 pl-4 border-l-2 border-blue-200">
                        <ol className="text-sm text-gray-600 space-y-1">
                          {exercise.instructions.map((instruction, idx) => (
                            <li key={idx} className="flex items-start">
                              <span className="text-blue-600 font-medium mr-2">{idx + 1}.</span>
                              {instruction}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion Message */}
      {completionPercentage === 100 && (
        <div className="card bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <div className="text-center">
            <div className="text-4xl mb-3">🎉</div>
            <h3 className="text-xl font-semibold text-green-900 mb-2">
              Workout Complete!
            </h3>
            <p className="text-green-800 mb-4">
              Great job! You've completed all exercises in this training plan.
            </p>
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="btn-primary"
              >
                Back to Dashboard
              </button>
              <button
                onClick={() => navigate('/analytics')}
                className="btn-secondary"
              >
                View Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainingPlan;